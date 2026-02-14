import { useState, useEffect } from 'react'
import { SignalIcon, SignalSlashIcon } from '@heroicons/react/24/outline'
import useStore from '../store/useStore'

/**
 * 顶部栏组件
 * 显示连接状态和当前时间
 */
const Header = () => {
  const { wsConnected, wsError, stats } = useStore()
  const [currentTime, setCurrentTime] = useState(new Date())

  // 更新当前时间
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  // 格式化时间
  const formatTime = (date) => {
    return date.toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
  }

  const formatDate = (date) => {
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
  }

  return (
    <header className="h-16 bg-slate-950 border-b border-slate-800 flex items-center justify-between px-6">
      {/* 左侧：页面标题 */}
      <div>
        <h2 className="text-lg font-semibold text-white">实时监控面板</h2>
      </div>

      {/* 中间：统计信息 */}
      <div className="flex items-center space-x-6 text-sm">
        <div className="flex items-center space-x-2">
          <span className="text-slate-400">活跃团队:</span>
          <span className="text-white font-semibold">{stats.activeTeams || 0}</span>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-slate-400">待处理任务:</span>
          <span className="text-yellow-400 font-semibold">{stats.pendingTasks || 0}</span>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-slate-400">今日消息:</span>
          <span className="text-blue-400 font-semibold">{stats.totalMessages || 0}</span>
        </div>
      </div>

      {/* 右侧：连接状态和时间 */}
      <div className="flex items-center space-x-4">
        {/* 连接状态 */}
        <div className={`flex items-center space-x-2 px-3 py-1.5 rounded-full ${
          wsConnected 
            ? 'bg-green-500/10 border border-green-500/30' 
            : 'bg-red-500/10 border border-red-500/30'
        }`}>
          {wsConnected ? (
            <>
              <SignalIcon className="w-4 h-4 text-green-400" />
              <span className="text-green-400 text-sm font-medium">已连接</span>
            </>
          ) : (
            <>
              <SignalSlashIcon className="w-4 h-4 text-red-400" />
              <span className="text-red-400 text-sm font-medium">
                {wsError || '未连接'}
              </span>
            </>
          )}
        </div>

        {/* 当前时间 */}
        <div className="text-right">
          <div className="text-white font-mono text-sm">
            {formatTime(currentTime)}
          </div>
          <div className="text-slate-500 text-xs">
            {formatDate(currentTime)}
          </div>
        </div>
      </div>
    </header>
  )
}

export default Header
