import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import TeamsPage from './pages/TeamsPage'
import MessagesPage from './pages/MessagesPage'
import TasksPage from './pages/TasksPage'
import TeamDetailPage from './pages/TeamDetailPage'
import useWebSocket from './hooks/useWebSocket'

/**
 * 主应用组件
 * 配置路由和 WebSocket 连接
 */
function App() {
  // 初始化 WebSocket 连接
  useWebSocket()

  return (
    <BrowserRouter>
      <Routes>
        {/* 根路径重定向到团队页面 */}
        <Route path="/" element={<Navigate to="/teams" replace />} />
        
        {/* 主布局路由 */}
        <Route element={<Layout />}>
          <Route path="/teams" element={<TeamsPage />} />
          <Route path="/teams/:teamId" element={<TeamDetailPage />} />
          <Route path="/messages" element={<MessagesPage />} />
          <Route path="/tasks" element={<TasksPage />} />
        </Route>
        
        {/* 404 处理 */}
        <Route path="*" element={<Navigate to="/teams" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
