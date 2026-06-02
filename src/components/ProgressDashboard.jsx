import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts'
import useStore from '../store/useStore'
import { questions, EXAM_YEARS, QUESTIONS_PER_YEAR } from '../data/questions'

export default function ProgressDashboard() {
  const questionStatus = useStore((s) => s.questionStatus)

  const chartData = EXAM_YEARS.map((year) => {
    const yearQuestions = questions.filter((q) => q.year === year)
    let green = 0, yellow = 0, red = 0, undone = 0
    for (const q of yearQuestions) {
      const status = questionStatus[q.id]
      if (status === 'green') green++
      else if (status === 'yellow') yellow++
      else if (status === 'red') red++
      else undone++
    }
    const emptySlots = QUESTIONS_PER_YEAR - yearQuestions.length
    undone += emptySlots
    return { year: `${year}`, green, yellow, red, undone }
  })

  const totalDone = Object.keys(questionStatus).length
  const total = EXAM_YEARS.length * QUESTIONS_PER_YEAR

  return (
    <div className="h-full flex flex-col">
      <div className="px-4 py-2 border-b border-slate-700/50 flex items-center justify-between flex-shrink-0">
        <h2 className="text-sm font-semibold text-slate-200">历年刷题进度</h2>
        <span className="text-xs text-slate-400">
          已完成 <span className="text-slate-200 font-medium">{totalDone}</span> / {total} 题
        </span>
      </div>
      <div className="flex-1 min-h-0 px-2 py-1">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 12, right: 24, left: 4, bottom: 4 }}
            barCategoryGap="20%"
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
            <XAxis
              dataKey="year"
              tick={{ fill: '#94a3b8', fontSize: 12 }}
              axisLine={{ stroke: '#475569' }}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: '#94a3b8', fontSize: 12 }}
              axisLine={{ stroke: '#475569' }}
              tickLine={false}
              domain={[0, QUESTIONS_PER_YEAR]}
              label={{ value: '题数', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 11 }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1e293b',
                border: '1px solid #334155',
                borderRadius: '8px',
                fontSize: '12px',
              }}
              labelStyle={{ color: '#e2e8f0', fontWeight: 600 }}
              formatter={(value, name) => {
                const labels = { green: '熟练', yellow: '不熟', red: '不会', undone: '未做' }
                return [value + ' 题', labels[name]]
              }}
              labelFormatter={(label) => `${label}年`}
            />
            <Legend
              formatter={(value) => {
                const labels = { green: '熟练', yellow: '不熟', red: '不会', undone: '未做' }
                return <span style={{ color: '#cbd5e1', fontSize: '12px' }}>{labels[value]}</span>
              }}
              iconSize={10}
              wrapperStyle={{ paddingTop: '2px' }}
            />
            <Bar dataKey="green" stackId="status" fill="#34d399" name="green" />
            <Bar dataKey="yellow" stackId="status" fill="#fbbf24" name="yellow" />
            <Bar dataKey="red" stackId="status" fill="#f87171" name="red" />
            <Bar dataKey="undone" stackId="status" fill="#475569" name="undone" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
