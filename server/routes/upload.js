import { Router } from 'express'
import multer from 'multer'
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs'
import { authRequired } from '../middleware/auth.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const uploadsDir = path.join(__dirname, '..', 'uploads')

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true })
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname)
    const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`
    cb(null, name)
  },
})

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /\.(jpg|jpeg|png|gif|webp|svg)$/i
    if (allowed.test(path.extname(file.originalname))) {
      cb(null, true)
    } else {
      cb(new Error('仅支持图片文件'))
    }
  },
})

const router = Router()

router.post('/', authRequired, upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: '未接收到文件' })
  }
  const url = `/uploads/${req.file.filename}`
  res.json({ url })
})

router.post('/batch', authRequired, upload.array('images', 50), (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ message: '未接收到文件' })
  }
  const urls = req.files.map((f) => `/uploads/${f.filename}`)
  res.json({ urls })
})

router.delete('/:filename', authRequired, (req, res) => {
  const filepath = path.join(uploadsDir, req.params.filename)
  if (fs.existsSync(filepath)) {
    fs.unlinkSync(filepath)
  }
  res.json({ message: '已删除' })
})

export default router
