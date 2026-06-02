import { useRef, useState, useEffect, useCallback } from 'react'
import { FixedSizeGrid } from 'react-window'
import { questions, EXAM_YEARS, QUESTIONS_PER_YEAR, outlineData } from '../data/questions'
import useStore from '../store/useStore'

const COLUMN_WIDTH = 180
const ROW_HEIGHT = 72
const HEADER_HEIGHT = 36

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

const questionMap = new Map()
for (const q of questions) {
  questionMap.set(`${q.year}-${q.number}`, q)
}

function getQuestion(year, number) {
  return questionMap.get(`${year}-${number}`) || null
}

const statusBorders = {
  green: 'border-l-emerald-400',
  yellow: 'border-l-amber-400',
  red: 'border-l-red-400',
}
const statusBgs = {
  green: 'bg-emerald-900/30',
  yellow: 'bg-amber-900/30',
  red: 'bg-red-900/30',
}

function Cell({ columnIndex, rowIndex, style }) {
  const year = EXAM_YEARS[columnIndex]
  const number = rowIndex + 1
  const question = getQuestion(year, number)

  const selectedTopic = useStore((s) => s.selectedTopic)
  const openQuestion = useStore((s) => s.openQuestion)
  const status = useStore((s) => question ? s.questionStatus[question.id] : null)
  const slotImages = useStore((s) => s.slotImages)
  const setSlotImage = useStore((s) => s.setSlotImage)

  const slotKey = `${year}-${number}`
  const slotImage = slotImages[slotKey] || null

  let isHighlighted = true
  if (selectedTopic) {
    const topicIds = getAllDescendantIds(selectedTopic)
    isHighlighted = question ? question.topics.some((t) => topicIds.includes(t)) : false
  }

  const handleImageSelect = (e) => {
    const file = e.target.files[0]
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader()
      reader.onload = (ev) => setSlotImage(slotKey, ev.target.result)
      reader.readAsDataURL(file)
    }
  }

  if (!question && !slotImage) {
    return (
      <div style={style} className="p-1">
        <label
          className={`h-full w-full flex flex-col items-center justify-center rounded border border-dashed border-slate-700/60 cursor-pointer hover:border-slate-500 hover:bg-slate-800/40 transition-colors ${selectedTopic && !isHighlighted ? 'opacity-20 pointer-events-none' : ''}`}
        >
          <svg className="w-4 h-4 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" />
          </svg>
          <span className="text-[10px] text-slate-600 mt-0.5">第{number}题</span>
          <input type="file" accept="image/*" className="hidden" onChange={handleImageSelect} />
        </label>
      </div>
    )
  }

  if (!question && slotImage) {
    return (
      <div style={style} className="p-1">
        <div
          className={`h-full w-full rounded border border-slate-700/40 bg-slate-800/50 overflow-hidden relative group ${selectedTopic && !isHighlighted ? 'opacity-20 pointer-events-none' : ''}`}
        >
          <img src={slotImage} alt={`第${number}题`} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1">
            <label className="px-1.5 py-0.5 bg-slate-700 rounded text-[10px] text-slate-300 cursor-pointer">
              替换
              <input type="file" accept="image/*" className="hidden" onChange={handleImageSelect} />
            </label>
            <button
              onClick={() => setSlotImage(slotKey, null)}
              className="px-1.5 py-0.5 bg-red-800 rounded text-[10px] text-red-200"
            >
              删除
            </button>
          </div>
          <span className="absolute bottom-0.5 left-1 text-[9px] text-slate-400 bg-black/50 px-1 rounded">
            第{number}题
          </span>
        </div>
      </div>
    )
  }

  const borderColor = status ? statusBorders[status] : 'border-l-slate-600'
  const bgColor = status ? statusBgs[status] : 'bg-slate-800/60'

  return (
    <div style={style} className="p-1">
      <div
        onClick={() => openQuestion(question)}
        className={`h-full w-full border-l-[3px] rounded px-2 py-1.5 cursor-pointer transition-all duration-200 hover:brightness-125 ${borderColor} ${bgColor} ${isHighlighted ? '' : 'opacity-20 pointer-events-none'}`}
      >
        <div className="flex items-center justify-between">
          <span className="text-[10px] text-slate-500 font-mono">#{number}</span>
          {status && (
            <span className={`w-1.5 h-1.5 rounded-full ${status === 'green' ? 'bg-emerald-400' : status === 'yellow' ? 'bg-amber-400' : 'bg-red-400'}`} />
          )}
        </div>
        <p className="text-xs text-slate-200 mt-0.5 leading-tight line-clamp-2">{question.title}</p>
        <span className="text-[10px] text-slate-500">
          {'★'.repeat(question.difficulty)}{'☆'.repeat(5 - question.difficulty)}
        </span>
      </div>
    </div>
  )
}

export default function QuestionMatrix() {
  const containerRef = useRef(null)
  const [dimensions, setDimensions] = useState({ width: 800, height: 500 })
  const selectedTopic = useStore((s) => s.selectedTopic)

  const updateDimensions = useCallback(() => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect()
      setDimensions({ width: rect.width, height: rect.height })
    }
  }, [])

  useEffect(() => {
    updateDimensions()
    const observer = new ResizeObserver(updateDimensions)
    if (containerRef.current) observer.observe(containerRef.current)
    return () => observer.disconnect()
  }, [updateDimensions])

  const columnCount = EXAM_YEARS.length
  const rowCount = QUESTIONS_PER_YEAR

  return (
    <div className="h-full flex flex-col">
      {/* Header bar */}
      <div className="px-4 py-2 border-b border-slate-700/50 flex items-center justify-between flex-shrink-0">
        <h2 className="text-sm font-semibold text-slate-200">历年真题矩阵</h2>
        <span className="text-xs text-slate-500">
          {EXAM_YEARS[0]}-{EXAM_YEARS[EXAM_YEARS.length - 1]} · 每年{QUESTIONS_PER_YEAR}题 · 共{columnCount * rowCount}道
        </span>
      </div>

      {/* Year column headers */}
      <div className="flex-shrink-0 flex border-b border-slate-700/30 bg-slate-900/60" style={{ paddingLeft: 0 }}>
        {EXAM_YEARS.map((year) => (
          <div
            key={year}
            className="text-center text-xs font-semibold text-slate-400 flex-shrink-0"
            style={{ width: COLUMN_WIDTH, height: HEADER_HEIGHT, lineHeight: `${HEADER_HEIGHT}px` }}
          >
            {year}
          </div>
        ))}
      </div>

      {/* Virtual grid */}
      <div ref={containerRef} className="flex-1 min-h-0">
        {dimensions.height > 0 && (
          <FixedSizeGrid
            columnCount={columnCount}
            columnWidth={COLUMN_WIDTH}
            rowCount={rowCount}
            rowHeight={ROW_HEIGHT}
            width={dimensions.width}
            height={dimensions.height}
            overscanRowCount={5}
            overscanColumnCount={2}
          >
            {Cell}
          </FixedSizeGrid>
        )}
      </div>
    </div>
  )
}
