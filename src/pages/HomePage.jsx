import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import OutlineTree from '../components/OutlineTree'
import QuestionMatrix from '../components/QuestionMatrix'
import QuestionModal from '../components/QuestionModal'
import QuizModal from '../components/QuizModal'
import ProgressDashboard from '../components/ProgressDashboard'
import useStore from '../store/useStore'

export default function HomePage() {
  const fetchQuestions = useStore((s) => s.fetchQuestions)
  const loadProgress = useStore((s) => s.loadProgress)

  useEffect(() => {
    fetchQuestions()
    loadProgress()
  }, [fetchQuestions, loadProgress])

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-white">
      <header className="flex-shrink-0 px-6 py-2 border-b border-gray-200 bg-white/80 backdrop-blur flex items-center justify-between">
        <h1 className="text-lg font-bold text-gray-900">小康带你砍真题</h1>
        <Link
          to="/login"
          className="text-sm text-gray-500 hover:text-gray-800 transition-colors"
        >
          管理后台
        </Link>
      </header>

      <div className="flex-1 flex min-h-0">
        <aside className="w-56 flex-shrink-0 border-r border-gray-200 bg-gray-50/60 overflow-hidden">
          <OutlineTree />
        </aside>

        <main className="flex-1 min-w-0 overflow-hidden">
          <QuestionMatrix />
        </main>
      </div>

      <footer className="flex-shrink-0 border-t border-gray-200 bg-white" style={{ minHeight: '30vh', height: '30vh' }}>
        <ProgressDashboard />
      </footer>

      <QuestionModal />
      <QuizModal />
    </div>
  )
}
