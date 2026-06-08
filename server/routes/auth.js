import { Router } from 'express'
import crypto from 'crypto'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import db from '../db/connection.js'
import { authRequired } from '../middleware/auth.js'

const router = Router()

const ACCESS_TOKEN_EXPIRY = '15m'
const REFRESH_TOKEN_DAYS = 7

function generateAccessToken(admin) {
  return jwt.sign(
    { id: admin.id, username: admin.username },
    process.env.JWT_SECRET,
    { expiresIn: ACCESS_TOKEN_EXPIRY }
  )
}

function generateRefreshToken(adminId) {
  const token = crypto.randomUUID()
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000).toISOString()
  db.prepare('INSERT INTO refresh_tokens (admin_id, token, expires_at) VALUES (?, ?, ?)').run(adminId, token, expiresAt)
  return token
}

function cleanExpiredTokens() {
  db.prepare("DELETE FROM refresh_tokens WHERE expires_at < datetime('now')").run()
}

router.post('/login', (req, res) => {
  const { username, password } = req.body
  if (!username || !password) {
    return res.status(400).json({ message: '请输入用户名和密码' })
  }

  const admin = db.prepare('SELECT * FROM admins WHERE username = ?').get(username)
  if (!admin || !bcrypt.compareSync(password, admin.password_hash)) {
    return res.status(401).json({ message: '用户名或密码错误' })
  }

  cleanExpiredTokens()

  const accessToken = generateAccessToken(admin)
  const refreshToken = generateRefreshToken(admin.id)

  res.json({
    accessToken,
    refreshToken,
    user: { id: admin.id, username: admin.username },
  })
})

router.post('/refresh', (req, res) => {
  const { refreshToken } = req.body
  if (!refreshToken) {
    return res.status(400).json({ message: '缺少 refreshToken' })
  }

  const stored = db.prepare('SELECT * FROM refresh_tokens WHERE token = ?').get(refreshToken)
  if (!stored) {
    return res.status(401).json({ message: 'refreshToken 无效' })
  }

  if (new Date(stored.expires_at) < new Date()) {
    db.prepare('DELETE FROM refresh_tokens WHERE id = ?').run(stored.id)
    return res.status(401).json({ message: 'refreshToken 已过期' })
  }

  const admin = db.prepare('SELECT * FROM admins WHERE id = ?').get(stored.admin_id)
  if (!admin) {
    db.prepare('DELETE FROM refresh_tokens WHERE id = ?').run(stored.id)
    return res.status(401).json({ message: '用户不存在' })
  }

  // Rotate: delete old, issue new
  db.prepare('DELETE FROM refresh_tokens WHERE id = ?').run(stored.id)
  const newAccessToken = generateAccessToken(admin)
  const newRefreshToken = generateRefreshToken(admin.id)

  res.json({
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
  })
})

router.post('/logout', (req, res) => {
  const { refreshToken } = req.body
  if (refreshToken) {
    db.prepare('DELETE FROM refresh_tokens WHERE token = ?').run(refreshToken)
  }
  res.json({ message: '已退出' })
})

router.get('/me', authRequired, (req, res) => {
  res.json({ id: req.user.id, username: req.user.username })
})

export default router
