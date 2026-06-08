import { Router } from 'express'
import db from '../db/connection.js'

const router = Router()

router.get('/:deviceId', (req, res) => {
  const rows = db.prepare(
    'SELECT question_id, status, comment FROM user_progress WHERE device_id = ?'
  ).all(req.params.deviceId)
  res.json(rows)
})

router.put('/:deviceId/:questionId', (req, res) => {
  const { deviceId, questionId } = req.params
  const { status, comment } = req.body

  db.prepare(`
    INSERT INTO user_progress (device_id, question_id, status, comment, updated_at)
    VALUES (?, ?, ?, ?, datetime('now'))
    ON CONFLICT(device_id, question_id) DO UPDATE SET
      status = COALESCE(excluded.status, user_progress.status),
      comment = COALESCE(excluded.comment, user_progress.comment),
      updated_at = datetime('now')
  `).run(deviceId, questionId, status ?? null, comment ?? '')

  res.json({ ok: true })
})

export default router
