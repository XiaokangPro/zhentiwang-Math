import { useState, useRef } from 'react'
import { apiFetch } from '../../api'

const CHUNK_SIZE = 200

function parseFileName(name) {
  const match = name.match(/(\d{4})年?[_\-]?第?(\d+)题/)
  if (match) {
    return { year: parseInt(match[1], 10), number: parseInt(match[2], 10) }
  }
  return null
}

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
    headers.forEach((h, idx) => { obj[h] = values[idx] })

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
      if (inQuotes && line[i + 1] === '"') { current += '"'; i++ }
      else { inQuotes = !inQuotes }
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
  } catch { return fallback }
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

function FolderImport({ onDone }) {
  const [files, setFiles] = useState([])
  const [parsed, setParsed] = useState([])
  const [unrecognized, setUnrecognized] = useState([])
  const [step, setStep] = useState('select') // select | preview | importing | done
  const [progress, setProgress] = useState({ current: 0, total: 0 })
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [overwrite, setOverwrite] = useState(true)
  const folderRef = useRef(null)

  const handleFolderSelect = (e) => {
    const fileList = Array.from(e.target.files)
    const imageFiles = fileList.filter((f) => /\.(jpg|jpeg|png|gif|webp)$/i.test(f.name))
    setFiles(imageFiles)
    setError('')

    const good = []
    const bad = []
    for (const file of imageFiles) {
      const info = parseFileName(file.name)
      if (info) {
        good.push({ ...info, file, name: file.name })
      } else {
        bad.push(file.name)
      }
    }
    good.sort((a, b) => a.year - b.year || a.number - b.number)
    setParsed(good)
    setUnrecognized(bad)
    if (good.length > 0) setStep('preview')
    else setError('未识别到有效的题目图片文件')
  }

  const startImport = async () => {
    setStep('importing')
    setError('')
    const total = parsed.length
    setProgress({ current: 0, total })

    const batchSize = 10
    const allItems = []

    for (let i = 0; i < parsed.length; i += batchSize) {
      const batch = parsed.slice(i, i + batchSize)
      const formData = new FormData()
      for (const item of batch) {
        formData.append('images', item.file)
      }

      try {
        const res = await apiFetch('/api/upload/batch', { method: 'POST', body: formData })
        for (let j = 0; j < batch.length; j++) {
          allItems.push({
            year: batch[j].year,
            number: batch[j].number,
            imageUrl: res.urls[j],
          })
        }
      } catch (err) {
        setError(`上传第 ${i + 1}-${i + batch.length} 张失败: ${err.message}`)
        setStep('preview')
        return
      }
      setProgress({ current: Math.min(i + batchSize, total), total })
    }

    try {
      const res = await apiFetch('/api/questions/batch-images', {
        method: 'POST',
        body: JSON.stringify({ items: allItems, overwrite }),
      })
      setResult(res)
      setStep('done')
    } catch (err) {
      setError('导入失败: ' + err.message)
      setStep('preview')
    }
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="px-3 py-2 bg-red-900/50 text-red-300 rounded text-sm">{error}</div>
      )}

      {step === 'select' && (
        <div className="space-y-4">
          <p className="text-sm text-slate-300">
            选择包含题目图片的文件夹，自动识别文件名中的年份和题号。
          </p>
          <div className="text-xs text-slate-400 space-y-1">
            <p>支持的命名格式：</p>
            <ul className="list-disc pl-4 space-y-0.5">
              <li><code className="text-blue-300">2016年_第1题.png</code></li>
              <li><code className="text-blue-300">2024-第15题.jpg</code></li>
              <li><code className="text-blue-300">2020_3题.png</code></li>
            </ul>
          </div>
          <div>
            <input
              ref={folderRef}
              type="file"
              webkitdirectory=""
              directory=""
              multiple
              onChange={handleFolderSelect}
              className="hidden"
            />
            <button
              onClick={() => folderRef.current?.click()}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm transition-colors"
            >
              选择文件夹
            </button>
          </div>
        </div>
      )}

      {step === 'preview' && (
        <div className="space-y-4">
          <h4 className="text-sm font-semibold text-slate-200">识别结果</h4>
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-slate-700/50 rounded p-3">
              <p className="text-xs text-slate-400">识别成功</p>
              <p className="text-lg font-bold text-emerald-400">{parsed.length}</p>
            </div>
            <div className="bg-slate-700/50 rounded p-3">
              <p className="text-xs text-slate-400">无法识别</p>
              <p className="text-lg font-bold text-amber-400">{unrecognized.length}</p>
            </div>
            <div className="bg-slate-700/50 rounded p-3">
              <p className="text-xs text-slate-400">总文件数</p>
              <p className="text-lg font-bold text-slate-100">{files.length}</p>
            </div>
          </div>

          <div className="bg-slate-700/30 rounded p-3 max-h-48 overflow-y-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-slate-400 border-b border-slate-600">
                  <th className="text-left py-1 pr-3">年份</th>
                  <th className="text-left py-1 pr-3">题号</th>
                  <th className="text-left py-1">文件名</th>
                </tr>
              </thead>
              <tbody>
                {parsed.map((item, i) => (
                  <tr key={i} className="text-slate-300 border-b border-slate-700/50">
                    <td className="py-1 pr-3">{item.year}</td>
                    <td className="py-1 pr-3">第{item.number}题</td>
                    <td className="py-1 text-slate-400 truncate max-w-[200px]">{item.name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {unrecognized.length > 0 && (
            <div className="bg-amber-900/20 border border-amber-800 rounded p-3 max-h-24 overflow-y-auto">
              <p className="text-xs font-semibold text-amber-300 mb-1">未识别的文件（将跳过）：</p>
              {unrecognized.map((name, i) => (
                <p key={i} className="text-xs text-amber-400">{name}</p>
              ))}
            </div>
          )}

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={overwrite}
                onChange={(e) => setOverwrite(e.target.checked)}
                className="rounded border-slate-500"
              />
              <span className="text-xs text-slate-300">覆盖已有图片（不勾选则追加）</span>
            </label>
          </div>

          <div className="flex gap-3">
            <button
              onClick={startImport}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm transition-colors"
            >
              开始导入（{parsed.length} 道题）
            </button>
            <button
              onClick={() => { setStep('select'); setParsed([]); setUnrecognized([]); setFiles([]) }}
              className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-lg text-sm"
            >
              重新选择
            </button>
          </div>
        </div>
      )}

      {step === 'importing' && (
        <div className="space-y-4">
          <h4 className="text-sm font-semibold text-slate-200">正在导入...</h4>
          <div className="w-full bg-slate-700 rounded-full h-3 overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${progress.total ? (progress.current / progress.total) * 100 : 0}%` }}
            />
          </div>
          <p className="text-xs text-slate-400">
            已上传 {progress.current} / {progress.total} 张图片
          </p>
        </div>
      )}

      {step === 'done' && result && (
        <div className="space-y-4">
          <h4 className="text-sm font-semibold text-emerald-300">导入完成</h4>
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-slate-700/50 rounded p-3">
              <p className="text-xs text-slate-400">新建题目</p>
              <p className="text-lg font-bold text-emerald-400">{result.imported}</p>
            </div>
            <div className="bg-slate-700/50 rounded p-3">
              <p className="text-xs text-slate-400">更新图片</p>
              <p className="text-lg font-bold text-blue-400">{result.updated}</p>
            </div>
            <div className="bg-slate-700/50 rounded p-3">
              <p className="text-xs text-slate-400">错误</p>
              <p className="text-lg font-bold text-red-400">{result.errors.length}</p>
            </div>
          </div>
          <button
            onClick={onDone}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm"
          >
            完成
          </button>
        </div>
      )}
    </div>
  )
}

function TextImport({ onClose, onDone }) {
  const [step, setStep] = useState('select')
  const [items, setItems] = useState([])
  const [fileName, setFileName] = useState('')
  const [preview, setPreview] = useState(null)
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
      let allValid = 0, allConflicts = [], allErrors = []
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
      if (allConflicts.length > 0) setStep('conflict')
    } catch (err) {
      setError('预览失败: ' + err.message)
    }
  }

  const startImport = async (doOverwrite) => {
    setStep('importing')
    setError('')
    const chunks = []
    for (let i = 0; i < items.length; i += CHUNK_SIZE) {
      chunks.push(items.slice(i, i + CHUNK_SIZE))
    }
    setProgress({ current: 0, total: chunks.length })

    let totalImported = 0, totalSkipped = 0, totalErrors = []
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
    <div className="space-y-4">
      {error && <div className="px-3 py-2 bg-red-900/50 text-red-300 rounded text-sm">{error}</div>}

      {step === 'select' && (
        <div className="space-y-4">
          <p className="text-sm text-slate-300">
            支持 JSON 和 CSV 格式。每条数据需包含 <code className="text-blue-300">year</code> 和 <code className="text-blue-300">number</code> 字段。
          </p>
          <div>
            <input ref={fileRef} type="file" accept=".json,.csv" onChange={handleFileSelect} className="hidden" />
            <button onClick={() => fileRef.current?.click()} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm transition-colors">
              选择文件
            </button>
            {fileName && <span className="ml-3 text-sm text-slate-400">{fileName}</span>}
          </div>
        </div>
      )}

      {step === 'preview' && preview && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-slate-700/50 rounded p-3"><p className="text-xs text-slate-400">总行数</p><p className="text-lg font-bold text-slate-100">{preview.total}</p></div>
            <div className="bg-slate-700/50 rounded p-3"><p className="text-xs text-slate-400">有效</p><p className="text-lg font-bold text-emerald-400">{preview.valid}</p></div>
            <div className="bg-slate-700/50 rounded p-3"><p className="text-xs text-slate-400">错误</p><p className="text-lg font-bold text-red-400">{preview.errors.length}</p></div>
          </div>
          {preview.conflicts.length === 0 && (
            <button onClick={() => startImport(false)} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm">
              确认导入 ({preview.valid} 条)
            </button>
          )}
        </div>
      )}

      {step === 'conflict' && preview && (
        <div className="space-y-4">
          <h4 className="text-sm font-semibold text-amber-300">发现 {preview.conflicts.length} 条冲突</h4>
          <div className="flex gap-3">
            <button onClick={() => startImport(true)} className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-sm">覆盖全部</button>
            <button onClick={() => startImport(false)} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm">跳过冲突</button>
            <button onClick={onClose} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-lg text-sm">取消</button>
          </div>
        </div>
      )}

      {step === 'importing' && (
        <div className="space-y-4">
          <h4 className="text-sm font-semibold text-slate-200">正在导入...</h4>
          <div className="w-full bg-slate-700 rounded-full h-3 overflow-hidden">
            <div className="h-full bg-blue-500 transition-all duration-300" style={{ width: `${progress.total ? (progress.current / progress.total) * 100 : 0}%` }} />
          </div>
        </div>
      )}

      {step === 'done' && result && (
        <div className="space-y-4">
          <h4 className="text-sm font-semibold text-emerald-300">导入完成</h4>
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-slate-700/50 rounded p-3"><p className="text-xs text-slate-400">成功</p><p className="text-lg font-bold text-emerald-400">{result.imported}</p></div>
            <div className="bg-slate-700/50 rounded p-3"><p className="text-xs text-slate-400">跳过</p><p className="text-lg font-bold text-amber-400">{result.skipped}</p></div>
            <div className="bg-slate-700/50 rounded p-3"><p className="text-xs text-slate-400">错误</p><p className="text-lg font-bold text-red-400">{result.errors.length}</p></div>
          </div>
          <button onClick={onDone} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm">完成</button>
        </div>
      )}
    </div>
  )
}

export default function BatchImportModal({ onClose, onDone }) {
  const [tab, setTab] = useState('folder') // folder | text

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="bg-slate-800 rounded-xl border border-slate-700 w-full max-w-2xl max-h-[80vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-700 flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-100">批量导入题目</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-200 text-lg">&times;</button>
        </div>

        {/* Tabs */}
        <div className="px-6 pt-3 flex gap-1">
          <button
            onClick={() => setTab('folder')}
            className={`px-4 py-1.5 text-sm rounded-t-lg transition-colors ${
              tab === 'folder' ? 'bg-slate-700 text-emerald-300 font-medium' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            文件夹导入
          </button>
          <button
            onClick={() => setTab('text')}
            className={`px-4 py-1.5 text-sm rounded-t-lg transition-colors ${
              tab === 'text' ? 'bg-slate-700 text-blue-300 font-medium' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            文本导入
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {tab === 'folder' && <FolderImport onDone={onDone} />}
          {tab === 'text' && <TextImport onClose={onClose} onDone={onDone} />}
        </div>
      </div>
    </div>
  )
}
