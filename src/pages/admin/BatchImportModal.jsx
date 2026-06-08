import { useState, useRef } from 'react'
import { apiFetch } from '../../api'

const CHUNK_SIZE = 200

function parseCSV(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim())
  if (lines.length < 2) throw new Error('CSV 至少需要表头和一行数据')

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase())
  const required = ['year', 'number']
  for (const r of required) {
    if (!headers.includes(r)) throw new Error(`CSV 缺少必需列: ${r}`)
  }

  const items = []
  for (let i = 1; i < lines.length; i++) {
    const values = parseCSVLine(lines[i])
    if (values.length !== headers.length) continue

    const obj = {}
    headers.forEach((h, idx) => {
      obj[h] = values[idx]
    })

    items.push({
      year: parseInt(obj.year, 10),
      number: parseInt(obj.number, 10),
      title: obj.title || '',
      content: obj.content || '',
      solution: obj.solution || '',
      topics: obj.topics ? parseSafe(obj.topics, []) : [],
      difficulty: obj.difficulty ? parseInt(obj.difficulty, 10) : 1,
      videos: obj.videos ? parseSafe(obj.videos, []) : [],
    })
  }
  return items
}

function parseCSVLine(line) {
  const result = []
  let current = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim())
      current = ''
    } else {
      current += ch
    }
  }
  result.push(current.trim())
  return result
}

function parseSafe(str, fallback) {
  try {
    const val = JSON.parse(str)
    return Array.isArray(val) ? val : fallback
  } catch {
    return fallback
  }
}

function parseJSON(text) {
  const data = JSON.parse(text)
  if (!Array.isArray(data)) throw new Error('JSON 文件根节点必须为数组')
  return data.map((item) => ({
    year: parseInt(item.year, 10),
    number: parseInt(item.number, 10),
    title: item.title || '',
    content: item.content || '',
    solution: item.solution || '',
    topics: Array.isArray(item.topics) ? item.topics : [],
    difficulty: item.difficulty ? parseInt(item.difficulty, 10) : 1,
    videos: Array.isArray(item.videos) ? item.videos : [],
  }))
}

export default function BatchImportModal({ onClose, onDone }) {
  const [step, setStep] = useState('select') // select | preview | conflict | importing | done
  const [items, setItems] = useState([])
  const [fileName, setFileName] = useState('')
  const [preview, setPreview] = useState(null)
  const [overwrite, setOverwrite] = useState(false)
  const [progress, setProgress] = useState({ current: 0, total: 0 })
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const fileRef = useRef(null)

  const handleFileSelect = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    setError('')
    setFileName(file.name)

    try {
      const text = await file.text()
      let parsed
      if (file.name.endsWith('.csv')) {
        parsed = parseCSV(text)
      } else {
        parsed = parseJSON(text)
      }
      if (parsed.length === 0) throw new Error('文件中无有效数据')
      setItems(parsed)
      setStep('preview')
      await runPreview(parsed)
    } catch (err) {
      setError('解析失败: ' + err.message)
    }
  }

  const runPreview = async (data) => {
    try {
      const chunks = []
      for (let i = 0; i < data.length; i += CHUNK_SIZE) {
        chunks.push(data.slice(i, i + CHUNK_SIZE))
      }

      let allValid = 0
      let allConflicts = []
      let allErrors = []

      for (const chunk of chunks) {
        const res = await apiFetch('/api/questions/batch/preview', {
          method: 'POST',
          body: JSON.stringify({ items: chunk }),
        })
        allValid += res.valid
        allConflicts.push(...res.conflicts)
        allErrors.push(...res.errors)
      }

      setPreview({ valid: allValid, conflicts: allConflicts, errors: allErrors, total: data.length })

      if (allConflicts.length > 0) {
        setStep('conflict')
      }
    } catch (err) {
      setError('预览失败: ' + err.message)
    }
  }

  const startImport = async (doOverwrite) => {
    setOverwrite(doOverwrite)
    setStep('importing')
    setError('')

    const chunks = []
    for (let i = 0; i < items.length; i += CHUNK_SIZE) {
      chunks.push(items.slice(i, i + CHUNK_SIZE))
    }

    setProgress({ current: 0, total: chunks.length })

    let totalImported = 0
    let totalSkipped = 0
    let totalErrors = []

    for (let i = 0; i < chunks.length; i++) {
      try {
        const res = await apiFetch('/api/questions/batch', {
          method: 'POST',
          body: JSON.stringify({ items: chunks[i], overwrite: doOverwrite }),
        })
        totalImported += res.imported
        totalSkipped += res.skipped
        totalErrors.push(...res.errors)
      } catch (err) {
        totalErrors.push(`分片 ${i + 1} 失败: ${err.message}`)
      }
      setProgress({ current: i + 1, total: chunks.length })
    }

    setResult({ imported: totalImported, skipped: totalSkipped, errors: totalErrors })
    setStep('done')
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="bg-slate-800 rounded-xl border border-slate-700 w-full max-w-2xl max-h-[80vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-700 flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-100">批量导入题目</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-200 text-lg">&times;</button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {error && (
            <div className="mb-4 px-3 py-2 bg-red-900/50 text-red-300 rounded text-sm">{error}</div>
          )}

          {step === 'select' && (
            <div className="space-y-4">
              <p className="text-sm text-slate-300">
                支持 JSON 和 CSV 格式。每条数据需包含 <code className="text-blue-300">year</code> 和 <code className="text-blue-300">number</code> 字段。
              </p>
              <div className="text-xs text-slate-400 space-y-2">
                <p><strong className="text-slate-300">JSON 格式：</strong></p>
                <pre className="bg-slate-900 p-2 rounded overflow-x-auto">
{`[
  { "year": 2024, "number": 1, "title": "...", "content": "...", "solution": "...", "topics": [...], "difficulty": 3 }
]`}
                </pre>
                <p><strong className="text-slate-300">CSV 格式：</strong></p>
                <pre className="bg-slate-900 p-2 rounded overflow-x-auto">
{`year,number,title,content,solution,topics,difficulty
2024,1,函数极限,求极限...,答案...,"[""limit-calc""]",3`}
                </pre>
              </div>
              <div>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".json,.csv"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <button
                  onClick={() => fileRef.current?.click()}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm transition-colors"
                >
                  选择文件
                </button>
                {fileName && <span className="ml-3 text-sm text-slate-400">{fileName}</span>}
              </div>
            </div>
          )}

          {step === 'preview' && preview && (
            <div className="space-y-4">
              <h4 className="text-sm font-semibold text-slate-200">预览结果</h4>
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-slate-700/50 rounded p-3">
                  <p className="text-xs text-slate-400">总行数</p>
                  <p className="text-lg font-bold text-slate-100">{preview.total}</p>
                </div>
                <div className="bg-slate-700/50 rounded p-3">
                  <p className="text-xs text-slate-400">有效</p>
                  <p className="text-lg font-bold text-emerald-400">{preview.valid}</p>
                </div>
                <div className="bg-slate-700/50 rounded p-3">
                  <p className="text-xs text-slate-400">校验错误</p>
                  <p className="text-lg font-bold text-red-400">{preview.errors.length}</p>
                </div>
              </div>
              {preview.errors.length > 0 && (
                <div className="bg-red-900/20 border border-red-800 rounded p-3 max-h-32 overflow-y-auto">
                  <p className="text-xs font-semibold text-red-300 mb-1">校验错误：</p>
                  {preview.errors.slice(0, 20).map((e, i) => (
                    <p key={i} className="text-xs text-red-400">{e}</p>
                  ))}
                  {preview.errors.length > 20 && (
                    <p className="text-xs text-red-500">...共 {preview.errors.length} 条错误</p>
                  )}
                </div>
              )}
              {preview.conflicts.length === 0 && (
                <button
                  onClick={() => startImport(false)}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm"
                >
                  确认导入 ({preview.valid} 条)
                </button>
              )}
            </div>
          )}

          {step === 'conflict' && preview && (
            <div className="space-y-4">
              <h4 className="text-sm font-semibold text-amber-300">
                发现 {preview.conflicts.length} 条冲突（已存在数据的题目）
              </h4>
              <div className="bg-amber-900/20 border border-amber-800 rounded p-3 max-h-40 overflow-y-auto">
                {preview.conflicts.slice(0, 30).map((c, i) => (
                  <p key={i} className="text-xs text-amber-300">
                    {c.id} — {c.existingTitle || '(无标题)'}
                  </p>
                ))}
                {preview.conflicts.length > 30 && (
                  <p className="text-xs text-amber-500">...共 {preview.conflicts.length} 条冲突</p>
                )}
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => startImport(true)}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-sm"
                >
                  覆盖全部
                </button>
                <button
                  onClick={() => startImport(false)}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm"
                >
                  跳过冲突
                </button>
                <button
                  onClick={onClose}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-lg text-sm"
                >
                  取消
                </button>
              </div>
            </div>
          )}

          {step === 'importing' && (
            <div className="space-y-4">
              <h4 className="text-sm font-semibold text-slate-200">正在导入...</h4>
              <div className="w-full bg-slate-700 rounded-full h-3 overflow-hidden">
                <div
                  className="h-full bg-blue-500 transition-all duration-300"
                  style={{ width: `${progress.total ? (progress.current / progress.total) * 100 : 0}%` }}
                />
              </div>
              <p className="text-xs text-slate-400">
                分片 {progress.current} / {progress.total} （每片 {CHUNK_SIZE} 条）
              </p>
            </div>
          )}

          {step === 'done' && result && (
            <div className="space-y-4">
              <h4 className="text-sm font-semibold text-emerald-300">导入完成</h4>
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-slate-700/50 rounded p-3">
                  <p className="text-xs text-slate-400">成功导入</p>
                  <p className="text-lg font-bold text-emerald-400">{result.imported}</p>
                </div>
                <div className="bg-slate-700/50 rounded p-3">
                  <p className="text-xs text-slate-400">跳过</p>
                  <p className="text-lg font-bold text-amber-400">{result.skipped}</p>
                </div>
                <div className="bg-slate-700/50 rounded p-3">
                  <p className="text-xs text-slate-400">错误</p>
                  <p className="text-lg font-bold text-red-400">{result.errors.length}</p>
                </div>
              </div>
              {result.errors.length > 0 && (
                <div className="bg-red-900/20 border border-red-800 rounded p-3 max-h-32 overflow-y-auto">
                  {result.errors.slice(0, 20).map((e, i) => (
                    <p key={i} className="text-xs text-red-400">{e}</p>
                  ))}
                </div>
              )}
              <button
                onClick={onDone}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm"
              >
                完成
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
