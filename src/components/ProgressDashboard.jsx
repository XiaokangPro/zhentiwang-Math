import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts'
import useStore from '../store/useStore'
import { EXAM_YEARS, getQuestionsCount, MAX_QUESTIONS } from '../data/questions'

export default function ProgressDashboard() {
  const questionStatus = useStore((s) => s.questionStatus)
  const questions = useStore((s) => s.questions)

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
    const emptySlots = getQuestionsCount(year) - yearQuestions.length
    undone += emptySlots
    return { year: `${year}`, green, yellow, red, undone }
  })

  const totalDone = Object.keys(questionStatus).length
  const total = EXAM_YEARS.reduce((s, y) => s + getQuestionsCount(y), 0)

  return (
    <div className="h-full flex flex-col">
      <div className="px-4 py-2 border-b border-gray-200 flex items-center justify-between flex-shrink-0">
        <h2 className="text-sm font-semibold text-gray-800">历年刷题进度</h2>
        <span className="text-xs text-gray-500">
          已完成 <span className="text-gray-800 font-medium">{totalDone}</span> / {total} 题
        </span>
      </div>
      <div className="flex-1 min-h-0 px-2 py-1">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 12, right: 24, left: 4, bottom: 4 }}
            barCategoryGap="20%"
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="year"
              tick={{ fill: '#64748b', fontSize: 12 }}
              axisLine={{ stroke: '#cbd5e1' }}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: '#64748b', fontSize: 12 }}
              axisLine={{ stroke: '#cbd5e1' }}
              tickLine={false}
              domain={[0, MAX_QUESTIONS]}
              label={{ value: '题数', angle: -90, position: 'insideLeft', fill: '#94a3b8', fontSize: 11 }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                fontSize: '12px',
              }}
              labelStyle={{ color: '#1e293b', fontWeight: 600 }}
              formatter={(value, name) => {
                const labels = { green: '熟练', yellow: '不熟', red: '不会', undone: '未做' }
                return [value + ' 题', labels[name]]
              }}
              labelFormatter={(label) => `${label}年`}
            />
            <Legend
              formatter={(value) => {
                const labels = { green: '熟练', yellow: '不熟', red: '不会', undone: '未做' }
                return <span style={{ color: '#475569', fontSize: '12px' }}>{labels[value]}</span>
              }}
              iconSize={10}
              wrapperStyle={{ paddingTop: '2px' }}
            />
            <Bar dataKey="green" stackId="status" fill="#34d399" name="green" />
            <Bar dataKey="yellow" stackId="status" fill="#fbbf24" name="yellow" />
            <Bar dataKey="red" stackId="status" fill="#f87171" name="red" />
            <Bar dataKey="undone" stackId="status" fill="#cbd5e1" name="undone" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
