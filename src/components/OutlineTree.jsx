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

function TreeNode({ node, level = 0 }) {
  const [expanded, setExpanded] = useState(level < 1)
  const selectedTopic = useStore((s) => s.selectedTopic)
  const selectTopic = useStore((s) => s.selectTopic)

  const hasChildren = node.children && node.children.length > 0
  const isSelected = selectedTopic === node.id
  const isAncestorSelected = selectedTopic && hasChildren &&
    containsId(node.children, selectedTopic)

  const handleClick = () => {
    selectTopic(node.id)
  }

  const handleToggle = (e) => {
    e.stopPropagation()
    setExpanded(!expanded)
  }

  return (
    <div className="select-none">
      <div
        className={`flex items-center gap-1 px-2 py-1.5 rounded cursor-pointer transition-colors text-sm
          ${isSelected ? 'bg-blue-600/30 text-blue-300 font-medium' : 'hover:bg-slate-700/50 text-slate-300'}
          ${isAncestorSelected ? 'text-blue-400' : ''}
        `}
        style={{ paddingLeft: `${level * 16 + 8}px` }}
        onClick={handleClick}
      >
        {hasChildren && (
          <button
            onClick={handleToggle}
            className="w-4 h-4 flex items-center justify-center text-slate-500 hover:text-slate-300"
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
        <span className="truncate">{node.label}</span>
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
      <div className="px-4 py-3 border-b border-slate-700/50">
        <h2 className="text-sm font-semibold text-slate-200">大纲考点</h2>
      </div>
      <div className="flex-1 overflow-y-auto py-2">
        {outlineData.map((node) => (
          <TreeNode key={node.id} node={node} />
        ))}
      </div>
      {selectedTopic && (
        <div className="px-4 py-2 border-t border-slate-700/50">
          <button
            onClick={() => selectTopic(selectedTopic)}
            className="text-xs text-slate-400 hover:text-slate-200 transition-colors"
          >
            清除筛选
          </button>
        </div>
      )}
    </div>
  )
}
