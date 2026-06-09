import { useState, useEffect, useCallback, useRef } from 'react'
import { createPortal } from 'react-dom'
import useStore from '../store/useStore'
import LatexContent from './LatexContent'
import VideoPlayer from './VideoPlayer'

function QuizQuestionItem({ question }) {
  const [showSolution, setShowSolution] = useState(false)
  const rateQuestion = useStore((s) => s.rateQuestion)
  const saveComment = useStore((s) => s.saveComment)
  const status = useStore((s) => s.questionStatus[question.id])
  const storedComment = useStore((s) => s.questionComments[question.id] || '')
  const [comment, setComment] = useState(storedComment)

  const handleCommentBlur = () => {
    if (comment !== storedComment) {
      saveComment(question.id, comment)
    }
  }

  const ratingButtons = [
    { value: 'green', label: '熟练', color: 'bg-emerald-500 hover:bg-emerald-600', ring: 'ring-emerald-400' },
    { value: 'yellow', label: '不熟', color: 'bg-amber-500 hover:bg-amber-600', ring: 'ring-amber-400' },
    { value: 'red', label: '不会', color: 'bg-red-500 hover:bg-red-600', ring: 'ring-red-400' },
  ]

  return (
    <div className="border border-gray-200 rounded-xl p-5 bg-white shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <span className="text-xs font-mono text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
            {question.year}年 第{question.number}题
          </span>
          <span className="text-xs text-amber-600">
            {'★'.repeat(question.difficulty)}{'☆'.repeat(5 - question.difficulty)}
          </span>
        </div>
        {status && (
          <span className={`text-xs px-2 py-0.5 rounded-full text-white ${
            status === 'green' ? 'bg-emerald-500' : status === 'yellow' ? 'bg-amber-500' : 'bg-red-500'
          }`}>
            {status === 'green' ? '熟练' : status === 'yellow' ? '不熟' : '不会'}
          </span>
        )}
      </div>

      <div className="bg-gray-50 rounded-lg p-4 border border-gray-100 mb-4">
        {question.images && question.images.length > 0 && (
          <div className="space-y-2 mb-2">
            {question.images.map((url, i) => (
              <img key={i} src={url} alt="" className="max-w-full rounded" />
            ))}
          </div>
        )}
        {question.content && (
          <LatexContent text={question.content} className="text-gray-800" />
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-3">
        <button
          onClick={() => setShowSolution(!showSolution)}
          className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${
            showSolution
              ? 'bg-blue-50 border-blue-200 text-blue-700'
              : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
          }`}
        >
          {showSolution ? '收起解析' : '查看解析'}
        </button>
        {question.videos && question.videos.length > 0 && (
          <span className="text-xs text-gray-400">
            {question.videos.length} 个视频讲解
          </span>
        )}
      </div>

      {showSolution && (
        <div className="mb-4 space-y-3">
          <div className="bg-blue-50 rounded-lg p-4 border border-blue-100">
            <h5 className="text-xs font-medium text-blue-600 mb-2">解析</h5>
            <LatexContent text={question.solution} className="text-gray-800" />
          </div>
          <VideoPlayer videos={question.videos} />
        </div>
      )}

      <div className="flex items-center gap-2 mb-3">
        <span className="text-xs text-gray-500 mr-1">打分：</span>
        {ratingButtons.map(({ value, label, color, ring }) => (
          <button
            key={value}
            onClick={() => rateQuestion(question.id, value)}
            className={`px-3 py-1 text-xs rounded-lg font-medium text-white transition-all ${color} ${
              status === value ? `ring-2 ${ring} ring-offset-1` : ''
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          onBlur={handleCommentBlur}
          placeholder="添加笔记或评论..."
          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-gray-50 text-gray-700 placeholder-gray-400 focus:outline-none focus:border-blue-300 focus:bg-white resize-none"
          rows={2}
        />
      </div>
    </div>
  )
}

export default function QuizModal() {
  const quizFilter = useStore((s) => s.quizFilter)
  const originRect = useStore((s) => s.quizOriginRect)
  const closeQuiz = useStore((s) => s.closeQuiz)
  const getQuizQuestions = useStore((s) => s.getQuizQuestions)

  // stage: idle -> highlight -> converge -> modal -> closing
  const [stage, setStage] = useState('idle')
  const dataRef = useRef(null) // { mode: 'column'|'blocks', rect?, rects? }
  const closingRef = useRef(false)

  const questions = quizFilter ? getQuizQuestions() : []

  useEffect(() => {
    if (quizFilter && stage === 'idle') {
      if (Array.isArray(originRect)) {
        dataRef.current = { mode: 'blocks', rects: originRect }
      } else if (originRect) {
        dataRef.current = { mode: 'column', rect: originRect }
      } else {
        dataRef.current = { mode: 'none' }
      }
      setStage('highlight')
    }
  }, [quizFilter])

  useEffect(() => {
    if (stage === 'highlight') {
      const t = setTimeout(() => setStage('converge'), 400)
      return () => clearTimeout(t)
    }
    if (stage === 'converge') {
      const t = setTimeout(() => setStage('appear'), 700)
      return () => clearTimeout(t)
    }
    if (stage === 'appear') {
      const frame = requestAnimationFrame(() => {
        requestAnimationFrame(() => setStage('modal'))
      })
      return () => cancelAnimationFrame(frame)
    }
  }, [stage])

  const handleClose = useCallback(() => {
    if (closingRef.current) return
    closingRef.current = true
    setStage('closing')
    setTimeout(() => {
      closeQuiz()
      setStage('idle')
      closingRef.current = false
    }, 380)
  }, [closeQuiz])

  useEffect(() => {
    if (stage !== 'idle' && stage !== 'closing') {
      const onKey = (e) => { if (e.key === 'Escape') handleClose() }
      document.addEventListener('keydown', onKey)
      document.body.style.overflow = 'hidden'
      return () => {
        document.removeEventListener('keydown', onKey)
        document.body.style.overflow = ''
      }
    }
  }, [stage, handleClose])

  useEffect(() => {
    if (!quizFilter && stage !== 'idle') {
      setStage('idle')
      closingRef.current = false
    }
  }, [quizFilter])

  if (stage === 'idle') return null

  const vw = window.innerWidth
  const vh = window.innerHeight
  const data = dataRef.current
  const showBlocks = stage === 'highlight' || stage === 'converge'
  const isConverging = stage === 'converge'

  // Modal appearance
  const showModal = stage === 'appear' || stage === 'modal' || stage === 'closing'
  const modalReady = stage === 'modal'
  const modalClosing = stage === 'closing'

  // Converge target: center column layout
  const centerX = vw / 2
  const blockW = 120
  const blockH = 28
  const gap = 4

  return createPortal(
    <>
      {/* Backdrop */}
      {stage !== 'idle' && (
        <div
          className="fixed inset-0 z-[49] bg-black/40 backdrop-blur-sm transition-opacity"
          style={{
            opacity: stage === 'highlight' ? 0.15 : modalClosing ? 0 : 1,
            transitionDuration: stage === 'highlight' ? '0.3s' : '0.35s',
            pointerEvents: showModal ? 'auto' : 'none',
          }}
          onClick={showModal ? handleClose : undefined}
        />
      )}

      {/* Animated blocks */}
      {showBlocks && data && (
        <div className="fixed inset-0 z-[60] pointer-events-none">
          {data.mode === 'column' && data.rect && (() => {
            const rect = data.rect
            const targetX = centerX - rect.width / 2
            const targetY = vh / 2 - rect.height / 2
            return (
              <div
                className="absolute bg-emerald-500/30 border-2 border-emerald-400/70 rounded-lg"
                style={{
                  left: isConverging ? targetX : rect.x,
                  top: isConverging ? targetY : rect.y,
                  width: rect.width,
                  height: rect.height,
                  opacity: isConverging ? 0 : 1,
                  transition: 'left 0.55s cubic-bezier(0.4, 0, 0.15, 1), top 0.55s cubic-bezier(0.4, 0, 0.15, 1), opacity 0.4s ease 0.3s',
                }}
              />
            )
          })()}

          {data.mode === 'blocks' && data.rects && data.rects.map((rect, i) => {
            const total = data.rects.length
            const colStartY = vh / 2 - (total * (blockH + gap)) / 2
            const targetX = centerX - blockW / 2
            const targetY = colStartY + i * (blockH + gap)
            return (
              <div
                key={i}
                className="absolute bg-emerald-500/35 border border-emerald-400/70 rounded"
                style={{
                  left: isConverging ? targetX : rect.x,
                  top: isConverging ? targetY : rect.y,
                  width: isConverging ? blockW : rect.width,
                  height: isConverging ? blockH : rect.height,
                  opacity: isConverging ? 0 : 1,
                  transition: `left 0.6s cubic-bezier(0.4, 0, 0.15, 1) ${i * 15}ms, top 0.6s cubic-bezier(0.4, 0, 0.15, 1) ${i * 15}ms, width 0.5s ease ${i * 15}ms, height 0.5s ease ${i * 15}ms, opacity 0.3s ease 0.45s`,
                }}
              />
            )
          })}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-[55] flex items-center justify-center pointer-events-none">
          <div
            className="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col mx-4 pointer-events-auto"
            style={{
              opacity: modalClosing ? 0 : modalReady ? 1 : 0,
              transform: modalClosing
                ? 'scale(0.92)'
                : modalReady
                  ? 'scale(1)'
                  : 'scale(0.1)',
              transition: 'transform 0.55s cubic-bezier(0.34, 1.3, 0.64, 1), opacity 0.5s ease',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gray-50 flex-shrink-0">
              <div>
                <h2 className="text-lg font-bold text-gray-900">{quizFilter?.label}</h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  共 {questions.length} 道题目
                </p>
              </div>
              <button
                onClick={handleClose}
                className="p-2 rounded-lg hover:bg-gray-200 text-gray-500 hover:text-gray-700 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
              {questions.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                  <p className="text-lg">暂无匹配题目</p>
                  <p className="text-sm mt-1">该筛选条件下尚无录入的题目</p>
                </div>
              ) : (
                questions.map((q) => (
                  <QuizQuestionItem key={q.id} question={q} />
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>,
    document.body
  )
}
