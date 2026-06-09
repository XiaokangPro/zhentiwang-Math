import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { apiFetch } from '../../api'
import { EXAM_YEARS, getQuestionsCount } from '../../data/questions'

export default function DashboardPage() {
  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiFetch('/api/questions').then((data) => {
      setQuestions(data)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  if (loading) {
    return <div className="text-slate-400">加载中...</div>
  }

  const total = EXAM_YEARS.reduce((s, y) => s + getQuestionsCount(y), 0)
  const filled = questions.filter((q) => q.content && q.content.trim() !== '').length

  const yearStats = EXAM_YEARS.map((year) => {
    const yearQ = questions.filter((q) => q.year === year)
    const yearFilled = yearQ.filter((q) => q.content && q.content.trim() !== '').length
    return { year, total: getQuestionsCount(year), filled: yearFilled }
  })

  return (
    <div>
      <h2 className="text-xl font-bold text-slate-100 mb-6">仪表盘</h2>

      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="bg-slate-800 rounded-lg p-4 border border-slate-700">
          <p className="text-sm text-slate-400">题目总数</p>
          <p className="text-2xl font-bold text-slate-100 mt-1">{total}</p>
        </div>
        <div className="bg-slate-800 rounded-lg p-4 border border-slate-700">
          <p className="text-sm text-slate-400">已录入</p>
          <p className="text-2xl font-bold text-emerald-400 mt-1">{filled}</p>
        </div>
        <div className="bg-slate-800 rounded-lg p-4 border border-slate-700">
          <p className="text-sm text-slate-400">待录入</p>
          <p className="text-2xl font-bold text-amber-400 mt-1">{total - filled}</p>
        </div>
      </div>

      <h3 className="text-sm font-semibold text-slate-200 mb-3">各年份录入进度</h3>
      <div className="space-y-2">
        {yearStats.map(({ year, total: t, filled: f }) => (
          <div key={year} className="flex items-center gap-3">
            <span className="text-sm text-slate-300 w-12">{year}</span>
            <div className="flex-1 h-4 bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-500 rounded-full transition-all"
                style={{ width: `${(f / t) * 100}%` }}
              />
            </div>
            <span className="text-xs text-slate-400 w-16 text-right">{f}/{t}</span>
          </div>
        ))}
      </div>

      <div className="mt-6">
        <Link
          to="/admin/questions"
          className="inline-block px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-colors"
        >
          开始录入题目
        </Link>
      </div>
    </div>
  )
}
