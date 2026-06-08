import { useEffect } from 'react'
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom'
import useAuthStore from '../../store/useAuthStore'

export default function AdminLayout() {
  const logout = useAuthStore((s) => s.logout)
  const user = useAuthStore((s) => s.user)
  const checkAuth = useAuthStore((s) => s.checkAuth)
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    checkAuth()
  }, [checkAuth])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const navItems = [
    { path: '/admin', label: '仪表盘', exact: true },
    { path: '/admin/questions', label: '题目管理' },
  ]

  return (
    <div className="h-screen flex bg-slate-900">
      <aside className="w-52 flex-shrink-0 bg-slate-800 border-r border-slate-700 flex flex-col">
        <div className="px-4 py-4 border-b border-slate-700">
          <h1 className="text-base font-bold text-slate-100">管理后台</h1>
          <p className="text-xs text-slate-400 mt-1">{user?.username || 'admin'}</p>
        </div>
        <nav className="flex-1 py-2">
          {navItems.map((item) => {
            const isActive = item.exact
              ? location.pathname === item.path
              : location.pathname.startsWith(item.path)
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`block px-4 py-2 text-sm transition-colors ${
                  isActive
                    ? 'text-blue-400 bg-slate-700/50'
                    : 'text-slate-300 hover:text-slate-100 hover:bg-slate-700/30'
                }`}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>
        <div className="px-4 py-3 border-t border-slate-700">
          <Link to="/" className="block text-xs text-slate-500 hover:text-slate-300 mb-2">
            ← 返回前台
          </Link>
          <button
            onClick={handleLogout}
            className="w-full text-left text-xs text-red-400 hover:text-red-300"
          >
            退出登录
          </button>
        </div>
      </aside>
      <main className="flex-1 overflow-auto p-6">
        <Outlet />
      </main>
    </div>
  )
}
