import { Router } from 'express'
import db from '../db/connection.js'
import { authRequired } from '../middleware/auth.js'

const router = Router()

function parseQuestion(row) {
  return {
    ...row,
    topics: JSON.parse(row.topics),
    videos: JSON.parse(row.videos),
    images: row.images ? JSON.parse(row.images) : [],
  }
}

router.get('/', (req, res) => {
  const { year } = req.query
  let rows
  if (year) {
    rows = db.prepare('SELECT * FROM questions WHERE year = ? ORDER BY number').all(Number(year))
  } else {
    rows = db.prepare('SELECT * FROM questions ORDER BY year, number').all()
  }
  res.json(rows.map(parseQuestion))
})

router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM questions WHERE id = ?').get(req.params.id)
  if (!row) return res.status(404).json({ message: '题目不存在' })
  res.json(parseQuestion(row))
})

router.put('/:id', authRequired, (req, res) => {
  const existing = db.prepare('SELECT * FROM questions WHERE id = ?').get(req.params.id)
  if (!existing) return res.status(404).json({ message: '题目不存在' })

  const { title, content, solution, topics, difficulty, videos, year, number, images } = req.body

  db.prepare(`
    UPDATE questions SET
      title = ?, content = ?, solution = ?,
      topics = ?, difficulty = ?, videos = ?,
      year = ?, number = ?, images = ?,
      updated_at = datetime('now')
    WHERE id = ?
  `).run(
    title ?? existing.title,
    content ?? existing.content,
    solution ?? existing.solution,
    JSON.stringify(topics ?? JSON.parse(existing.topics)),
    difficulty ?? existing.difficulty,
    JSON.stringify(videos ?? JSON.parse(existing.videos)),
    year ?? existing.year,
    number ?? existing.number,
    JSON.stringify(images ?? (existing.images ? JSON.parse(existing.images) : [])),
    req.params.id
  )

  const updated = db.prepare('SELECT * FROM questions WHERE id = ?').get(req.params.id)
  res.json(parseQuestion(updated))
})

router.post('/', authRequired, (req, res) => {
  const { id, year, number, title, content, solution, topics, difficulty, videos, images } = req.body
  if (!id || !year || !number) {
    return res.status(400).json({ message: '缺少必填字段: id, year, number' })
  }

  const existing = db.prepare('SELECT id FROM questions WHERE id = ?').get(id)
  if (existing) {
    return res.status(409).json({ message: '该题目ID已存在' })
  }

  db.prepare(`
    INSERT INTO questions (id, year, number, title, content, solution, topics, difficulty, videos, images)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id, year, number,
    title || '', content || '', solution || '',
    JSON.stringify(topics || []),
    difficulty || 1,
    JSON.stringify(videos || []),
    JSON.stringify(images || [])
  )

  const created = db.prepare('SELECT * FROM questions WHERE id = ?').get(id)
  res.status(201).json(parseQuestion(created))
})

router.delete('/:id', authRequired, (req, res) => {
  const existing = db.prepare('SELECT id FROM questions WHERE id = ?').get(req.params.id)
  if (!existing) return res.status(404).json({ message: '题目不存在' })

  db.prepare('DELETE FROM questions WHERE id = ?').run(req.params.id)
  res.json({ message: '已删除' })
})

function validateItem(item, index) {
  const errors = []
  if (!item.year || !Number.isInteger(item.year) || item.year < 2000 || item.year > 2100) {
    errors.push(`第${index + 1}行: year 无效`)
  }
  if (!item.number || !Number.isInteger(item.number) || item.number < 1 || item.number > 99) {
    errors.push(`第${index + 1}行: number 无效`)
  }
  if (item.difficulty !== undefined && (!Number.isInteger(item.difficulty) || item.difficulty < 1 || item.difficulty > 5)) {
    errors.push(`第${index + 1}行: difficulty 必须为 1-5`)
  }
  if (item.topics !== undefined && !Array.isArray(item.topics)) {
    errors.push(`第${index + 1}行: topics 必须为数组`)
  }
  if (item.videos !== undefined && !Array.isArray(item.videos)) {
    errors.push(`第${index + 1}行: videos 必须为数组`)
  }
  return errors
}

router.post('/batch/preview', authRequired, (req, res) => {
  const { items } = req.body
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: '缺少 items 数组' })
  }

  const errors = []
  const conflicts = []
  let valid = 0

  for (let i = 0; i < items.length; i++) {
    const item = items[i]
    const itemErrors = validateItem(item, i)
    if (itemErrors.length > 0) {
      errors.push(...itemErrors)
      continue
    }

    const id = `${item.year}-${String(item.number).padStart(2, '0')}`
    const existing = db.prepare('SELECT id, title, content FROM questions WHERE id = ?').get(id)
    if (existing && (existing.title || existing.content)) {
      conflicts.push({ id, year: item.year, number: item.number, existingTitle: existing.title })
    }
    valid++
  }

  res.json({ valid, conflicts, errors, total: items.length })
})

router.post('/batch', authRequired, (req, res) => {
  const { items, overwrite } = req.body
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: '缺少 items 数组' })
  }

  const errors = []
  const toProcess = []

  for (let i = 0; i < items.length; i++) {
    const item = items[i]
    const itemErrors = validateItem(item, i)
    if (itemErrors.length > 0) {
      errors.push(...itemErrors)
      continue
    }
    toProcess.push(item)
  }

  let imported = 0
  let skipped = 0

  const upsert = db.prepare(`
    INSERT INTO questions (id, year, number, title, content, solution, topics, difficulty, videos, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      content = excluded.content,
      solution = excluded.solution,
      topics = excluded.topics,
      difficulty = excluded.difficulty,
      videos = excluded.videos,
      updated_at = datetime('now')
  `)

  const insertOnly = db.prepare(`
    INSERT INTO questions (id, year, number, title, content, solution, topics, difficulty, videos)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO NOTHING
  `)

  const batchTransaction = db.transaction((processItems, doOverwrite) => {
    for (const item of processItems) {
      const id = `${item.year}-${String(item.number).padStart(2, '0')}`
      const title = item.title || ''
      const content = item.content || ''
      const solution = item.solution || ''
      const topics = JSON.stringify(item.topics || [])
      const difficulty = item.difficulty || 1
      const videos = JSON.stringify(item.videos || [])

      if (doOverwrite) {
        upsert.run(id, item.year, item.number, title, content, solution, topics, difficulty, videos)
        imported++
      } else {
        const result = insertOnly.run(id, item.year, item.number, title, content, solution, topics, difficulty, videos)
        if (result.changes > 0) {
          imported++
        } else {
          skipped++
        }
      }
    }
  })

  try {
    batchTransaction(toProcess, !!overwrite)
  } catch (err) {
    return res.status(500).json({ message: '批量导入事务失败: ' + err.message, errors })
  }

  res.json({ imported, skipped, errors, total: items.length })
})

router.post('/batch-images', authRequired, (req, res) => {
  const { items, overwrite } = req.body
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: '缺少 items 数组' })
  }

  let imported = 0
  let updated = 0
  const errors = []

  const transaction = db.transaction((processItems) => {
    for (const item of processItems) {
      const { year, number, imageUrl } = item
      if (!year || !number || !imageUrl) {
        errors.push(`year=${year} number=${number}: 缺少必要字段`)
        continue
      }

      const id = `${year}-${String(number).padStart(2, '0')}`
      const existing = db.prepare('SELECT * FROM questions WHERE id = ?').get(id)

      if (existing) {
        let images = existing.images ? JSON.parse(existing.images) : []
        if (overwrite) {
          images = [imageUrl]
        } else {
          images.push(imageUrl)
        }
        db.prepare('UPDATE questions SET images = ?, updated_at = datetime(\'now\') WHERE id = ?')
          .run(JSON.stringify(images), id)
        updated++
      } else {
        db.prepare(`
          INSERT INTO questions (id, year, number, title, content, solution, topics, difficulty, videos, images)
          VALUES (?, ?, ?, '', '', '', '[]', 1, '[]', ?)
        `).run(id, year, number, JSON.stringify([imageUrl]))
        imported++
      }
    }
  })

  try {
    transaction(items)
  } catch (err) {
    return res.status(500).json({ message: '批量导入失败: ' + err.message, errors })
  }

  res.json({ imported, updated, errors, total: items.length })
})

export default router
