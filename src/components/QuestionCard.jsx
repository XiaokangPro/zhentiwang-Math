import useStore from '../store/useStore'

const statusColors = {
  green: 'border-l-emerald-400 bg-emerald-900/20',
  yellow: 'border-l-amber-400 bg-amber-900/20',
  red: 'border-l-red-400 bg-red-900/20',
}

const statusDots = {
  green: 'bg-emerald-400',
  yellow: 'bg-amber-400',
  red: 'bg-red-400',
}

export default function QuestionCard({ question }) {
  const openQuestion = useStore((s) => s.openQuestion)
  const isHighlighted = useStore((s) => s.isQuestionHighlighted(question))
  const status = useStore((s) => s.questionStatus[question.id])

  const colorClass = status ? statusColors[status] : 'border-l-slate-600 bg-slate-800/60'

  return (
    <div
      onClick={() => openQuestion(question)}
      className={`
        border-l-4 rounded-lg p-3 cursor-pointer transition-all duration-300
        hover:scale-[1.02] hover:shadow-lg hover:shadow-black/20
        ${colorClass}
        ${isHighlighted ? 'card-highlight' : 'card-dim'}
      `}
    >
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs font-mono text-slate-500">{question.year}</span>
        {status && (
          <span className={`w-2 h-2 rounded-full ${statusDots[status]}`} />
        )}
      </div>
      <h3 className="text-sm font-medium text-slate-200 mb-1 line-clamp-2">
        {question.title}
      </h3>
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-slate-500">第{question.number}题</span>
        <span className="text-xs text-slate-600">·</span>
        <span className="text-xs text-slate-500">
          {'★'.repeat(question.difficulty)}{'☆'.repeat(5 - question.difficulty)}
        </span>
      </div>
    </div>
  )
}
