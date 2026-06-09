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
    <div className="h-screen flex flex-col overflow-hidden" style={{ backgroundColor: '#448670' }}>
      <header className="flex-shrink-0 px-6 py-2 bg-white flex items-center justify-between">
        <h1 className="text-lg font-bold text-gray-900">小康带你砍真题</h1>
        <Link
          to="/login"
          className="text-sm text-gray-500 hover:text-gray-800 transition-colors"
        >
          管理后台
        </Link>
      </header>

      <div className="flex-1 flex min-h-0 gap-[4px] p-[4px] pt-[4px]">
        <aside className="w-56 flex-shrink-0 bg-white rounded overflow-hidden">
          <OutlineTree />
        </aside>

        <div className="flex-1 min-w-0 flex flex-col gap-[4px] overflow-hidden">
          <main className="flex-1 min-h-0 overflow-hidden bg-white rounded">
            <QuestionMatrix />
          </main>
          <footer className="flex-shrink-0 bg-white rounded" style={{ height: '30vh' }}>
            <ProgressDashboard />
          </footer>
        </div>
      </div>

      <QuestionModal />
      <QuizModal />
    </div>
  )
}
