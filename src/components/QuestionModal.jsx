import { useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import useStore from '../store/useStore'
import VideoPlayer from './VideoPlayer'
import katex from 'katex'

function renderLatex(text) {
  if (!text) return ''
  return text.replace(/\$\$(.*?)\$\$/g, (_, math) => {
    try {
      return katex.renderToString(math, { displayMode: true, throwOnError: false })
    } catch { return math }
  }).replace(/\$(.*?)\$/g, (_, math) => {
    try {
      return katex.renderToString(math, { displayMode: false, throwOnError: false })
    } catch { return math }
  })
}

function LatexContent({ text }) {
  return (
    <div
      className="leading-relaxed text-slate-200"
      dangerouslySetInnerHTML={{ __html: renderLatex(text) }}
    />
  )
}

export default function QuestionModal() {
  const activeQuestion = useStore((s) => s.activeQuestion)
  const closeQuestion = useStore((s) => s.closeQuestion)
  const setQuestionStatus = useStore((s) => s.setQuestionStatus)
  const currentStatus = useStore((s) =>
    s.activeQuestion ? s.questionStatus[s.activeQuestion.id] : null
  )

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Escape') closeQuestion()
  }, [closeQuestion])

  useEffect(() => {
    if (activeQuestion) {
      document.addEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'hidden'
      return () => {
        document.removeEventListener('keydown', handleKeyDown)
        document.body.style.overflow = ''
      }
    }
  }, [activeQuestion, handleKeyDown])

  if (!activeQuestion) return null

  const ratingButtons = [
    { status: 'green', label: '熟练', color: 'bg-emerald-600 hover:bg-emerald-500', ring: 'ring-emerald-400' },
    { status: 'yellow', label: '不熟', color: 'bg-amber-600 hover:bg-amber-500', ring: 'ring-amber-400' },
    { status: 'red', label: '不会', color: 'bg-red-600 hover:bg-red-500', ring: 'ring-red-400' },
  ]

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={closeQuestion}
    >
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div
        className="relative bg-slate-800 border border-slate-700 rounded-xl shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700/50">
          <div>
            <h2 className="text-lg font-semibold text-slate-100">
              {activeQuestion.title}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {activeQuestion.year}年 · 第{activeQuestion.number}题 · 难度 {'★'.repeat(activeQuestion.difficulty)}
            </p>
          </div>
          <button
            onClick={closeQuestion}
            className="p-1 rounded hover:bg-slate-700 text-slate-400 hover:text-slate-200 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
          {/* Question content */}
          <div>
            <h4 className="text-sm font-medium text-slate-400 mb-2">题目</h4>
            <div className="bg-slate-900/50 rounded-lg p-4 border border-slate-700/30">
              <LatexContent text={activeQuestion.content} />
            </div>
          </div>

          {/* Solution */}
          <div>
            <h4 className="text-sm font-medium text-slate-400 mb-2">解析</h4>
            <div className="bg-slate-900/50 rounded-lg p-4 border border-slate-700/30">
              <LatexContent text={activeQuestion.solution} />
            </div>
          </div>

          {/* Videos */}
          <VideoPlayer videos={activeQuestion.videos} />
        </div>

        {/* Footer - Rating */}
        <div className="px-6 py-4 border-t border-slate-700/50 bg-slate-800/80">
          <p className="text-xs text-slate-400 mb-3">标记掌握程度：</p>
          <div className="flex gap-3">
            {ratingButtons.map(({ status, label, color, ring }) => (
              <button
                key={status}
                onClick={() => setQuestionStatus(activeQuestion.id, status)}
                className={`
                  flex-1 py-2.5 rounded-lg font-medium text-sm text-white transition-all
                  ${color}
                  ${currentStatus === status ? `ring-2 ${ring} ring-offset-2 ring-offset-slate-800` : ''}
                `}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
