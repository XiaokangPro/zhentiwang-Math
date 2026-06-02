import OutlineTree from './components/OutlineTree'
import QuestionMatrix from './components/QuestionMatrix'
import QuestionModal from './components/QuestionModal'
import ProgressDashboard from './components/ProgressDashboard'

export default function App() {
  return (
    <div className="h-screen flex flex-col overflow-hidden">
      {/* Header */}
      <header className="flex-shrink-0 px-6 py-2 border-b border-slate-700/50 bg-slate-900/80 backdrop-blur">
        <h1 className="text-lg font-bold text-slate-100">考研数学刷题平台</h1>
      </header>

      {/* Main content area: tree + matrix */}
      <div className="flex-1 flex min-h-0">
        {/* Left: Outline Tree */}
        <aside className="w-56 flex-shrink-0 border-r border-slate-700/50 bg-slate-900/40 overflow-hidden">
          <OutlineTree />
        </aside>

        {/* Right: Question Matrix (virtual scroll) */}
        <main className="flex-1 min-w-0 overflow-hidden">
          <QuestionMatrix />
        </main>
      </div>

      {/* Bottom: Progress Dashboard - minimum 30vh */}
      <footer className="flex-shrink-0 border-t border-slate-700/50 bg-slate-900/60" style={{ minHeight: '30vh', height: '30vh' }}>
        <ProgressDashboard />
      </footer>

      {/* Modal */}
      <QuestionModal />
    </div>
  )
}
