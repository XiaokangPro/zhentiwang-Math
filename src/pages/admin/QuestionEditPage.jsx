import { useState, useEffect } from 'react'
import { apiFetch } from '../../api'
import { EXAM_YEARS, QUESTIONS_PER_YEAR, outlineData } from '../../data/questions'
import 'katex/dist/katex.min.css'
import { InlineMath, BlockMath } from 'react-katex'
import BatchImportModal from './BatchImportModal'

function getAllTopics(nodes, prefix = '') {
  const topics = []
  for (const node of nodes) {
    if (node.children) {
      topics.push(...getAllTopics(node.children, prefix + node.label + ' > '))
    } else {
      topics.push({ id: node.id, label: prefix + node.label })
    }
  }
  return topics
}

const ALL_TOPICS = getAllTopics(outlineData)

function LatexPreview({ text }) {
  if (!text) return null
  const parts = text.split(/(\$\$[\s\S]*?\$\$|\$[^$]*?\$)/)
  return (
    <div className="text-sm text-slate-200 leading-relaxed">
      {parts.map((part, i) => {
        if (part.startsWith('$$') && part.endsWith('$$')) {
          try {
            return <BlockMath key={i} math={part.slice(2, -2)} />
          } catch { return <span key={i} className="text-red-400">{part}</span> }
        }
        if (part.startsWith('$') && part.endsWith('$')) {
          try {
            return <InlineMath key={i} math={part.slice(1, -1)} />
          } catch { return <span key={i} className="text-red-400">{part}</span> }
        }
        return <span key={i}>{part}</span>
      })}
    </div>
  )
}

export default function QuestionEditPage() {
  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(true)
  const [filterYear, setFilterYear] = useState('')
  const [editing, setEditing] = useState(null)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({})
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [showImport, setShowImport] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState(null)

  const fetchData = () => {
    setLoading(true)
    const url = filterYear ? `/api/questions?year=${filterYear}` : '/api/questions'
    apiFetch(url).then((data) => {
      setQuestions(data)
      setLoading(false)
    }).catch(() => setLoading(false))
  }

  useEffect(() => { fetchData() }, [filterYear])

  const handleEdit = (q) => {
    setCreating(false)
    setEditing(q.id)
    setForm({
      year: q.year,
      number: q.number,
      title: q.title || '',
      content: q.content || '',
      solution: q.solution || '',
      topics: q.topics || [],
      difficulty: q.difficulty || 1,
      videos: q.videos || [],
      images: q.images || [],
    })
    setMessage('')
  }

  const handleCreate = () => {
    setEditing(null)
    setCreating(true)
    setForm({
      year: EXAM_YEARS[EXAM_YEARS.length - 1],
      number: 1,
      title: '',
      content: '',
      solution: '',
      topics: [],
      difficulty: 1,
      videos: [],
      images: [],
    })
    setMessage('')
  }

  const handleSave = async () => {
    setSaving(true)
    setMessage('')
    try {
      if (creating) {
        const id = `${form.year}-${String(form.number).padStart(2, '0')}`
        await apiFetch('/api/questions', {
          method: 'POST',
          body: JSON.stringify({ id, ...form }),
        })
        setMessage('创建成功')
      } else {
        await apiFetch(`/api/questions/${editing}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        })
        setMessage('保存成功')
      }
      setEditing(null)
      setCreating(false)
      fetchData()
    } catch (err) {
      setMessage('操作失败: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    try {
      await apiFetch(`/api/questions/${id}`, { method: 'DELETE' })
      setDeleteConfirm(null)
      fetchData()
    } catch (err) {
      alert('删除失败: ' + err.message)
    }
  }

  const handleCancel = () => {
    setEditing(null)
    setCreating(false)
    setForm({})
    setMessage('')
  }

  const toggleTopic = (topicId) => {
    setForm((f) => ({
      ...f,
      topics: f.topics.includes(topicId)
        ? f.topics.filter((t) => t !== topicId)
        : [...f.topics, topicId],
    }))
  }

  const addVideo = () => {
    setForm((f) => ({ ...f, videos: [...f.videos, { title: '', bvid: '' }] }))
  }

  const updateVideo = (index, field, value) => {
    setForm((f) => {
      const videos = [...f.videos]
      videos[index] = { ...videos[index], [field]: value }
      return { ...f, videos }
    })
  }

  const removeVideo = (index) => {
    setForm((f) => ({ ...f, videos: f.videos.filter((_, i) => i !== index) }))
  }

  if (editing || creating) {
    const currentQ = editing ? questions.find((q) => q.id === editing) : null
    return (
      <div className="max-w-4xl">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-slate-100">
            {creating ? '新增题目' : `编辑题目：${currentQ?.year}年 第${currentQ?.number}题`}
          </h2>
          <button onClick={handleCancel} className="text-sm text-slate-400 hover:text-slate-200">
            ← 返回列表
          </button>
        </div>

        {message && (
          <div className={`mb-4 px-3 py-2 rounded text-sm ${message.includes('成功') ? 'bg-emerald-900/50 text-emerald-300' : 'bg-red-900/50 text-red-300'}`}>
            {message}
          </div>
        )}

        <div className="space-y-5">
          {creating && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-slate-300 mb-1">年份</label>
                <select
                  value={form.year}
                  onChange={(e) => setForm({ ...form, year: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg text-slate-100 focus:outline-none focus:border-blue-500"
                >
                  {EXAM_YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm text-slate-300 mb-1">题号</label>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={form.number}
                  onChange={(e) => setForm({ ...form, number: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg text-slate-100 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm text-slate-300 mb-1">标题</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg text-slate-100 focus:outline-none focus:border-blue-500"
              placeholder="如：函数极限计算"
            />
          </div>

          <div>
            <label className="block text-sm text-slate-300 mb-1">题干图片（原题扫描件）</label>
            {form.images && form.images.length > 0 && (
              <div className="flex flex-wrap gap-3 mb-3">
                {form.images.map((url, i) => (
                  <div key={i} className="relative group">
                    <img src={url} alt="" className="h-24 rounded border border-slate-600" />
                    <button
                      onClick={() => setForm(f => ({ ...f, images: f.images.filter((_, idx) => idx !== i) }))}
                      className="absolute -top-2 -right-2 w-5 h-5 bg-red-600 text-white rounded-full text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => {
                const file = e.target.files[0]
                if (!file) return
                const formData = new FormData()
                formData.append('image', file)
                try {
                  const result = await apiFetch('/api/upload', { method: 'POST', body: formData })
                  setForm(f => ({ ...f, images: [...(f.images || []), result.url] }))
                } catch (err) {
                  setMessage('图片上传失败: ' + err.message)
                }
                e.target.value = ''
              }}
              className="text-xs text-slate-300 file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:bg-slate-700 file:text-slate-200 file:text-xs file:cursor-pointer hover:file:bg-slate-600"
            />
            <p className="text-xs text-slate-500 mt-1">上传原题扫描件，支持 JPG/PNG/GIF/WebP，最大 5MB</p>
          </div>

          <div>
            <label className="block text-sm text-slate-300 mb-1">解答（支持 LaTeX）</label>
            <textarea
              value={form.solution}
              onChange={(e) => setForm({ ...form, solution: e.target.value })}
              className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg text-slate-100 focus:outline-none focus:border-blue-500 h-32 resize-y font-mono text-sm"
              placeholder="解题过程..."
            />
            {form.solution && (
              <div className="mt-2 p-3 bg-slate-800/50 rounded border border-slate-700">
                <p className="text-xs text-slate-500 mb-1">预览：</p>
                <LatexPreview text={form.solution} />
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm text-slate-300 mb-1">难度（1-5）</label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((d) => (
                <button
                  key={d}
                  onClick={() => setForm({ ...form, difficulty: d })}
                  className={`w-8 h-8 rounded text-sm font-medium ${
                    form.difficulty === d
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm text-slate-300 mb-1">考点（可多选）</label>
            <div className="max-h-48 overflow-y-auto bg-slate-800 border border-slate-600 rounded-lg p-2 space-y-1">
              {ALL_TOPICS.map((topic) => (
                <label key={topic.id} className="flex items-center gap-2 cursor-pointer hover:bg-slate-700/50 px-2 py-1 rounded">
                  <input
                    type="checkbox"
                    checked={form.topics.includes(topic.id)}
                    onChange={() => toggleTopic(topic.id)}
                    className="rounded border-slate-500"
                  />
                  <span className="text-xs text-slate-300">{topic.label}</span>
                </label>
              ))}
            </div>
            {form.topics.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {form.topics.map((t) => (
                  <span key={t} className="px-2 py-0.5 bg-blue-900/50 text-blue-300 text-xs rounded">
                    {ALL_TOPICS.find((at) => at.id === t)?.label?.split(' > ').pop() || t}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm text-slate-300 mb-1">视频链接</label>
            {form.videos.map((v, i) => (
              <div key={i} className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={v.title}
                  onChange={(e) => updateVideo(i, 'title', e.target.value)}
                  className="flex-1 px-2 py-1.5 bg-slate-800 border border-slate-600 rounded text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                  placeholder="视频标题"
                />
                <input
                  type="text"
                  value={v.bvid}
                  onChange={(e) => updateVideo(i, 'bvid', e.target.value)}
                  className="w-40 px-2 py-1.5 bg-slate-800 border border-slate-600 rounded text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                  placeholder="BV号"
                />
                <button
                  onClick={() => removeVideo(i)}
                  className="px-2 text-red-400 hover:text-red-300 text-sm"
                >
                  删除
                </button>
              </div>
            ))}
            <button
              onClick={addVideo}
              className="text-xs text-blue-400 hover:text-blue-300"
            >
              + 添加视频
            </button>
          </div>

          <div className="flex gap-3 pt-4 border-t border-slate-700">
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white rounded-lg text-sm font-medium transition-colors"
            >
              {saving ? '保存中...' : creating ? '创建' : '保存'}
            </button>
            <button
              onClick={handleCancel}
              className="px-6 py-2 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-lg text-sm transition-colors"
            >
              取消
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-slate-100">题目管理</h2>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowImport(true)}
            className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded-lg transition-colors"
          >
            批量导入
          </button>
          <button
            onClick={handleCreate}
            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm rounded-lg transition-colors"
          >
            新增题目
          </button>
          <select
            value={filterYear}
            onChange={(e) => setFilterYear(e.target.value)}
            className="px-3 py-1.5 bg-slate-800 border border-slate-600 rounded-lg text-sm text-slate-100 focus:outline-none focus:border-blue-500"
          >
            <option value="">全部年份</option>
            {EXAM_YEARS.map((y) => (
              <option key={y} value={y}>{y}年</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="text-slate-400">加载中...</div>
      ) : (
        <div className="bg-slate-800 rounded-lg border border-slate-700 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-700 text-slate-400">
                <th className="px-4 py-3 text-left font-medium">ID</th>
                <th className="px-4 py-3 text-left font-medium">年份</th>
                <th className="px-4 py-3 text-left font-medium">题号</th>
                <th className="px-4 py-3 text-left font-medium">标题</th>
                <th className="px-4 py-3 text-left font-medium">状态</th>
                <th className="px-4 py-3 text-left font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              {questions.map((q) => (
                <tr key={q.id} className="border-b border-slate-700/50 hover:bg-slate-700/30">
                  <td className="px-4 py-2 text-slate-300 font-mono text-xs">{q.id}</td>
                  <td className="px-4 py-2 text-slate-300">{q.year}</td>
                  <td className="px-4 py-2 text-slate-300">{q.number}</td>
                  <td className="px-4 py-2 text-slate-200">{q.title || <span className="text-slate-600">未填写</span>}</td>
                  <td className="px-4 py-2">
                    {q.images && q.images.length > 0 ? (
                      <span className="px-2 py-0.5 bg-emerald-900/50 text-emerald-300 text-xs rounded">已录入</span>
                    ) : (
                      <span className="px-2 py-0.5 bg-slate-700 text-slate-400 text-xs rounded">待录入</span>
                    )}
                  </td>
                  <td className="px-4 py-2 flex gap-2">
                    <button
                      onClick={() => handleEdit(q)}
                      className="text-blue-400 hover:text-blue-300 text-xs"
                    >
                      编辑
                    </button>
                    <button
                      onClick={() => setDeleteConfirm(q.id)}
                      className="text-red-400 hover:text-red-300 text-xs"
                    >
                      删除
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 max-w-sm">
            <h3 className="text-base font-semibold text-slate-100 mb-2">确认删除</h3>
            <p className="text-sm text-slate-300 mb-4">确定要删除题目 <span className="font-mono text-slate-100">{deleteConfirm}</span> 吗？此操作不可撤销。</p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="px-4 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-lg text-sm"
              >
                取消
              </button>
              <button
                onClick={() => handleDelete(deleteConfirm)}
                className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm"
              >
                删除
              </button>
            </div>
          </div>
        </div>
      )}

      {showImport && (
        <BatchImportModal
          onClose={() => setShowImport(false)}
          onDone={() => { setShowImport(false); fetchData() }}
        />
      )}
    </div>
  )
}
