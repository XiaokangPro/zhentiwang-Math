import { useState } from 'react'
import useStore from '../store/useStore'
import { outlineData } from '../data/questions'

function containsId(nodes, targetId) {
  for (const node of nodes) {
    if (node.id === targetId) return true
    if (node.children && containsId(node.children, targetId)) return true
  }
  return false
}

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

function collectQuestionRects(topicId, questions) {
  const topicIds = getAllDescendantIds(topicId)
  const matched = questions.filter(
    (q) => (q.content || (q.images && q.images.length > 0)) && q.topics && q.topics.some((t) => topicIds.includes(t))
  )
  const rects = []
  for (const q of matched) {
    const el = document.querySelector(`[data-question-id="${q.id}"]`)
    if (el) {
      const r = el.getBoundingClientRect()
      rects.push({ x: r.left, y: r.top, width: r.width, height: r.height })
    }
  }
  return rects
}

function TreeNode({ node, level = 0 }) {
  const [expanded, setExpanded] = useState(level < 1)
  const selectedTopic = useStore((s) => s.selectedTopic)
  const selectTopic = useStore((s) => s.selectTopic)
  const openQuiz = useStore((s) => s.openQuiz)
  const questions = useStore((s) => s.questions)

  const hasChildren = node.children && node.children.length > 0
  const isSelected = selectedTopic === node.id
  const isAncestorSelected = selectedTopic && hasChildren &&
    containsId(node.children, selectedTopic)

  const handleSelect = () => {
    selectTopic(node.id)
  }

  const handleQuiz = (e) => {
    e.stopPropagation()
    selectTopic(node.id)
    const rects = collectQuestionRects(node.id, questions)
    openQuiz({ type: 'topic', value: node.id, label: node.label }, rects.length > 0 ? rects : null)
  }

  const handleToggle = (e) => {
    e.stopPropagation()
    setExpanded(!expanded)
  }

  return (
    <div className="select-none">
      <div
        className={`flex items-center gap-1 px-2 py-1.5 rounded cursor-pointer transition-colors text-sm group
          ${isSelected ? 'bg-blue-50 text-blue-700 font-medium' : 'hover:bg-gray-100 text-gray-700'}
          ${isAncestorSelected ? 'text-blue-600' : ''}
        `}
        style={{ paddingLeft: `${level * 16 + 8}px` }}
        onClick={handleSelect}
      >
        {hasChildren && (
          <button
            onClick={handleToggle}
            className="w-4 h-4 flex items-center justify-center text-gray-400 hover:text-gray-600"
          >
            <svg
              className={`w-3 h-3 transition-transform ${expanded ? 'rotate-90' : ''}`}
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path d="M6 6L14 10L6 14V6Z" />
            </svg>
          </button>
        )}
        {!hasChildren && <span className="w-4" />}
        <span className="truncate flex-1">{node.label}</span>
        <button
          onClick={handleQuiz}
          className="hidden group-hover:flex items-center px-1.5 py-0.5 text-[10px] bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors flex-shrink-0"
        >
          刷题
        </button>
      </div>
      {hasChildren && expanded && (
        <div>
          {node.children.map((child) => (
            <TreeNode key={child.id} node={child} level={level + 1} />
          ))}
        </div>
      )}
    </div>
  )
}

export default function OutlineTree() {
  const selectedTopic = useStore((s) => s.selectedTopic)
  const selectTopic = useStore((s) => s.selectTopic)

  return (
    <div className="h-full flex flex-col">
      <div className="px-4 py-3 border-b border-gray-200">
        <h2 className="text-sm font-semibold text-gray-800">大纲考点</h2>
      </div>
      <div className="flex-1 overflow-y-auto py-2">
        {outlineData.map((node) => (
          <TreeNode key={node.id} node={node} />
        ))}
      </div>
      {selectedTopic && (
        <div className="px-4 py-2 border-t border-gray-200">
          <button
            onClick={() => selectTopic(selectedTopic)}
            className="text-xs text-gray-500 hover:text-gray-800 transition-colors"
          >
            清除筛选
          </button>
        </div>
      )}
    </div>
  )
}
