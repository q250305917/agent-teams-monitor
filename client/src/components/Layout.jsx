import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import Header from './Header'

/**
 * 主布局组件
 * 包含侧边栏、顶部栏和内容区域
 */
const Layout = () => {
  return (
    <div className="flex h-screen bg-slate-950 text-slate-100">
      {/* 左侧导航栏 */}
      <Sidebar />
      
      {/* 右侧主内容区 */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* 顶部栏 */}
        <Header />
        
        {/* 内容区域 */}
        <main className="flex-1 overflow-auto bg-slate-900 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default Layout
