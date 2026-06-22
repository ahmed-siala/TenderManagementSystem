import { Outlet } from 'react-router-dom'
import { Sidebar } from '../components/Sidebar'
import { Topbar } from '../components/Topbar'

export function AppLayout() {
  return (
    <div className="min-h-screen bg-[#f5f7fb] text-slate-900">
      <div className="flex min-h-screen bg-[#f5f7fb]">
        <Sidebar />

        <div className="flex min-h-screen flex-1 flex-col bg-[#f5f7fb]">
          <Topbar />

          <main className="flex-1 p-5 md:p-8">
            <div className="min-h-full rounded-[28px] border border-[#e7ebf3] bg-white p-5 shadow-[0_18px_45px_rgba(15,23,42,0.06)] md:p-6">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}