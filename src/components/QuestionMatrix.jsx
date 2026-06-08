import { useMemo } from 'react'
import { EXAM_YEARS, QUESTIONS_PER_YEAR, outlineData } from '../data/questions'
import useStore from '../store/useStore'

const COLUMN_WIDTH = 160

function getAllDescendantIds(topicId, nodes = outlineData) {
  const ids = [topicId]
  function collect(nodeList) {
    for (const node of nodeList) {
      if (ids.includes(node.id)) {
        if (node.children) {
          for (const child of node.children) {
            ids.push(child.id)
            if (child.children) collect(child.children)
          }
        }
      } else if (node.children) {
        collect(node.children)
      }
    }
  }
  collect(nodes)
  return ids
}

const statusDots = {
  green: 'bg-emerald-500',
  yellow: 'bg-amber-500',
  red: 'bg-red-500',
}

function Cell({ year, number }) {
  const questions = useStore((s) => s.questions)
  const question = useMemo(() => {
    return questions.find((q) => q.year === year && q.number === number) || null
  }, [questions, year, number])

  const selectedTopic = useStore((s) => s.selectedTopic)
  const openQuestion = useStore((s) => s.openQuestion)
  const status = useStore((s) => question ? s.questionStatus[question.id] : null)

  let isHighlighted = true
  if (selectedTopic) {
    const topicIds = getAllDescendantIds(selectedTopic)
    isHighlighted = question && question.topics ? question.topics.some((t) => topicIds.includes(t)) : false
  }

  const hasImage = question && question.images && question.images.length > 0

  if (!hasImage) {
    return (
      <div
        data-question-id={question?.id}
        className={`relative flex items-center justify-center bg-gray-50 rounded border border-gray-100 h-[60px] ${selectedTopic && !isHighlighted ? 'opacity-20' : ''}`}
      >
        <span className="text-[10px] text-gray-300">暂无图片</span>
        {selectedTopic && isHighlighted && (
          <div className="absolute inset-0 bg-emerald-500/20 border-2 border-emerald-400/60 rounded animate-[pulseGreen_1.5s_ease-in-out_infinite]" />
        )}
      </div>
    )
  }

  return (
    <div
      data-question-id={question.id}
      onClick={() => openQuestion(question)}
      className={`relative rounded overflow-hidden cursor-pointer hover:ring-2 hover:ring-emerald-400 transition-all ${isHighlighted ? '' : 'opacity-20 pointer-events-none'}`}
    >
      <img
        src={question.images[0]}
        alt=""
        className="w-full h-auto block"
      />
      {status && (
        <span className={`absolute top-1 right-1 w-2 h-2 rounded-full ${statusDots[status]}`} />
      )}
      {selectedTopic && isHighlighted && (
        <div className="absolute inset-0 bg-emerald-500/20 border-2 border-emerald-400/60 rounded animate-[pulseGreen_1.5s_ease-in-out_infinite]" />
      )}
    </div>
  )
}

function Column({ year }) {
  const openQuiz = useStore((s) => s.openQuiz)

  const handleClick = (e) => {
    const col = e.currentTarget.closest('[data-column]')
    const colRect = col.getBoundingClientRect()
    // Clip to the visible scroll container
    const container = col.closest('[data-matrix-scroll]')
    const containerRect = container.getBoundingClientRect()
    const visibleTop = Math.max(colRect.top, containerRect.top)
    const visibleBottom = Math.min(colRect.bottom, containerRect.bottom)
    const visibleHeight = Math.max(0, visibleBottom - visibleTop)
    openQuiz({ type: 'year', value: year, label: `${year}年真题` }, {
      x: colRect.left,
      y: visibleTop,
      width: colRect.width,
      height: visibleHeight,
    })
  }

  return (
    <div className="flex-shrink-0" style={{ width: COLUMN_WIDTH }} data-column>
      <div
        onClick={handleClick}
        className="sticky top-0 z-10 bg-gray-50 text-center text-xs font-semibold text-gray-600 cursor-pointer hover:text-blue-600 hover:bg-blue-50 transition-colors border-b border-gray-200 py-2"
      >
        {year}
      </div>
      <div className="flex flex-col gap-1 p-1">
        {Array.from({ length: QUESTIONS_PER_YEAR }, (_, i) => (
          <Cell key={i} year={year} number={i + 1} />
        ))}
      </div>
    </div>
  )
}

export default function QuestionMatrix() {
  const columnCount = EXAM_YEARS.length
  const rowCount = QUESTIONS_PER_YEAR

  return (
    <div className="h-full flex flex-col">
      <div className="px-4 py-2 border-b border-gray-200 flex items-center justify-between flex-shrink-0">
        <h2 className="text-sm font-semibold text-gray-800">历年真题矩阵</h2>
        <span className="text-xs text-gray-500">
          {EXAM_YEARS[0]}-{EXAM_YEARS[EXAM_YEARS.length - 1]} · 每年{QUESTIONS_PER_YEAR}题 · 共{columnCount * rowCount}道
        </span>
      </div>

      <div className="flex-1 min-h-0 overflow-auto" data-matrix-scroll>
        <div className="flex">
          {EXAM_YEARS.map((year) => (
            <Column key={year} year={year} />
          ))}
        </div>
      </div>
    </div>
  )
}
