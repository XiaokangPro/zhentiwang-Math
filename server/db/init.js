import db from './connection.js'
import bcrypt from 'bcryptjs'

const EXAM_YEARS = [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]
function getQuestionsCount(year) { return year >= 2021 ? 22 : 23 }

db.exec(`
  CREATE TABLE IF NOT EXISTS admins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS refresh_tokens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    admin_id INTEGER NOT NULL,
    token TEXT NOT NULL UNIQUE,
    expires_at TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (admin_id) REFERENCES admins(id)
  );

  CREATE TABLE IF NOT EXISTS questions (
    id TEXT PRIMARY KEY,
    year INTEGER NOT NULL,
    number INTEGER NOT NULL,
    title TEXT NOT NULL DEFAULT '',
    content TEXT NOT NULL DEFAULT '',
    solution TEXT NOT NULL DEFAULT '',
    topics TEXT NOT NULL DEFAULT '[]',
    difficulty INTEGER NOT NULL DEFAULT 1,
    videos TEXT NOT NULL DEFAULT '[]',
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    UNIQUE(year, number)
  );

  CREATE INDEX IF NOT EXISTS idx_questions_year ON questions(year);
`)

const existingAdmin = db.prepare('SELECT id FROM admins WHERE username = ?').get('root')
if (!existingAdmin) {
  const hash = bcrypt.hashSync('123456', 10)
  db.prepare('INSERT INTO admins (username, password_hash) VALUES (?, ?)').run('root', hash)
  console.log('Admin account created: root')
}

const questionCount = db.prepare('SELECT COUNT(*) as count FROM questions').get().count
if (questionCount === 0) {
  const insert = db.prepare('INSERT INTO questions (id, year, number) VALUES (?, ?, ?)')
  const insertMany = db.transaction(() => {
    for (const year of EXAM_YEARS) {
      const count = getQuestionsCount(year)
      for (let num = 1; num <= count; num++) {
        const id = `${year}-${String(num).padStart(2, '0')}`
        insert.run(id, year, num)
      }
    }
  })
  insertMany()
  const total = EXAM_YEARS.reduce((s, y) => s + getQuestionsCount(y), 0)
  console.log(`Seeded ${total} empty question slots`)
}

console.log('Database initialized successfully')

const tableInfo = db.prepare("PRAGMA table_info(questions)").all()
if (!tableInfo.find(col => col.name === 'images')) {
  db.exec("ALTER TABLE questions ADD COLUMN images TEXT NOT NULL DEFAULT '[]'")
  console.log('Added images column to questions table')
}

db.exec(`
  CREATE TABLE IF NOT EXISTS user_progress (
    device_id TEXT NOT NULL,
    question_id TEXT NOT NULL,
    status TEXT,
    comment TEXT NOT NULL DEFAULT '',
    updated_at TEXT DEFAULT (datetime('now')),
    PRIMARY KEY (device_id, question_id)
  );

  CREATE INDEX IF NOT EXISTS idx_progress_device ON user_progress(device_id);
`)

process.exit(0)
