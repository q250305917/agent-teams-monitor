import { useState, useEffect } from 'react'
import { ClipboardDocumentListIcon } from '@heroicons/react/24/outline'
import useStore from '../store/useStore'
import TaskCard from '../components/TaskCard'

/**
 * 任务看板页面
 * 按状态分列展示任务
 */
const TasksPage = () => {
  const { teams, tasks, taskFilter, setTaskFilter, getFilteredTasks, setTasks } = useStore()
  const [viewMode, setViewMode] = useState('board') // board 或 list
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // 仅在 WebSocket 未提供数据时，从 REST API 加载作为兜底
  useEffect(() => {
    // 如果 WebSocket 已经提供了任务数据，无需再请求 REST API
    if (tasks.length > 0) {
      setLoading(false)
      return
    }
    const loadTasks = async () => {
      try {
        const res = await fetch('/api/tasks')
        if (!res.ok) {
          throw new Error(`请求失败: ${res.status}`)
        }
        const data = await res.json()
        if (data.success && Array.isArray(data.data)) {
          setTasks(data.data)
        }
      } catch (err) {
        console.error('[TasksPage] 加载任务失败:', err)
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    loadTasks()
  }, [setTasks, tasks.length])

  const filteredTasks = getFilteredTasks()

  // 统计各状态任务数
  const stats = {
    total: filteredTasks.length,
    pending: filteredTasks.filter(t => t.status === 'pending').length,
    in_progress: filteredTasks.filter(t => t.status === 'in_progress').length,
    completed: filteredTasks.filter(t => t.status === 'completed').length,
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-slate-400">加载中...</div>
      </div>
    )
  }

  // 按状态分组任务
  const tasksByStatus = {
    pending: filteredTasks.filter(t => t.status === 'pending'),
    in_progress: filteredTasks.filter(t => t.status === 'in_progress'),
    completed: filteredTasks.filter(t => t.status === 'completed'),
  }

  // 列配置
  const columns = [
    {
      key: 'pending',
      title: '待处理',
      bgClass: 'bg-yellow-500/10',
      borderClass: 'border-yellow-500/30',
      textClass: 'text-yellow-400',
      badgeClass: 'bg-yellow-500/20',
      tasks: tasksByStatus.pending
    },
    {
      key: 'in_progress',
      title: '进行中',
      bgClass: 'bg-blue-500/10',
      borderClass: 'border-blue-500/30',
      textClass: 'text-blue-400',
      badgeClass: 'bg-blue-500/20',
      tasks: tasksByStatus.in_progress
    },
    {
      key: 'completed',
      title: '已完成',
      bgClass: 'bg-green-500/10',
      borderClass: 'border-green-500/30',
      textClass: 'text-green-400',
      badgeClass: 'bg-green-500/20',
      tasks: tasksByStatus.completed
    },
  ]

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">任务看板</h1>
          <p className="text-slate-400 mt-1">跟踪所有 Agent 团队的任务进度</p>
        </div>

        {/* 统计卡片 */}
        <div className="flex items-center space-x-4">
          <div className="bg-slate-800/50 border border-slate-700 rounded-lg px-4 py-2">
            <span className="text-slate-400 text-sm">总计:</span>
            <span className="text-white font-bold ml-2">{stats.total}</span>
          </div>
          <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg px-4 py-2">
            <span className="text-yellow-400 text-sm">待处理:</span>
            <span className="text-yellow-400 font-bold ml-2">{stats.pending}</span>
          </div>
          <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg px-4 py-2">
            <span className="text-blue-400 text-sm">进行中:</span>
            <span className="text-blue-400 font-bold ml-2">{stats.in_progress}</span>
          </div>
          <div className="bg-green-500/10 border border-green-500/30 rounded-lg px-4 py-2">
            <span className="text-green-400 text-sm">已完成:</span>
            <span className="text-green-400 font-bold ml-2">{stats.completed}</span>
          </div>
        </div>
      </div>

      {/* 视图切换 */}
      <div className="flex items-center space-x-2">
        <button
          onClick={() => setViewMode('board')}
          className={`px-3 py-1.5 rounded text-sm transition-colors ${
            viewMode === 'board'
              ? 'bg-blue-500 text-white'
              : 'bg-slate-800 text-slate-400 hover:text-white'
          }`}
        >
          看板
        </button>
        <button
          onClick={() => setViewMode('list')}
          className={`px-3 py-1.5 rounded text-sm transition-colors ${
            viewMode === 'list'
              ? 'bg-blue-500 text-white'
              : 'bg-slate-800 text-slate-400 hover:text-white'
          }`}
        >
          列表
        </button>
      </div>

      {/* 筛选栏 */}
      <div className="flex items-center gap-4">
        <select
          value={taskFilter.teamId}
          onChange={(e) => setTaskFilter({ teamId: e.target.value })}
          className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500"
        >
          <option value="">全部团队</option>
          {teams
            .filter((team) => team.agent_count > 0 || team.status === 'active')
            .map((team) => (
              <option key={team.id} value={team.id}>
                {team.name || team.id}
              </option>
            ))}
        </select>

        <div className="text-sm text-slate-400">
          共 {filteredTasks.length} 个任务
        </div>
      </div>

      {/* 看板视图 */}
      {viewMode === 'board' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {columns.map((column) => (
            <div key={column.key} className="space-y-4">
              {/* 列标题 */}
              <div className={`flex items-center justify-between p-3 ${column.bgClass} border ${column.borderClass} rounded-lg`}>
                <h3 className={`font-semibold ${column.textClass}`}>
                  {column.title}
                </h3>
                <span className={`${column.badgeClass} ${column.textClass} px-2 py-0.5 rounded text-sm`}>
                  {column.tasks.length}
                </span>
              </div>

              {/* 任务列表 */}
              <div className="space-y-3 min-h-[200px]">
                {column.tasks.length > 0 ? (
                  column.tasks.map((task) => (
                    <div key={task.id} className="relative">
                      <TaskCard task={task} />
                    </div>
                  ))
                ) : (
                  <div className="bg-slate-800/30 border border-slate-700/50 rounded-lg p-6 text-center">
                    <p className="text-slate-500 text-sm">暂无任务</p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* 列表视图 */
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl overflow-hidden">
          {/* 表头 */}
          <div className="grid grid-cols-12 gap-4 p-4 bg-slate-900/50 border-b border-slate-700 text-sm font-medium text-slate-400">
            <div className="col-span-4">任务名称</div>
            <div className="col-span-2">状态</div>
            <div className="col-span-2">负责人</div>
            <div className="col-span-2">团队</div>
            <div className="col-span-2">创建时间</div>
          </div>

          {/* 表格内容 */}
          {filteredTasks.length > 0 ? (
            <div className="divide-y divide-slate-700/50">
              {filteredTasks.map((task) => (
                <div 
                  key={task.id} 
                  className="grid grid-cols-12 gap-4 p-4 text-sm hover:bg-slate-800/50 transition-colors"
                >
                  <div className="col-span-4">
                    <div className="text-white font-medium">{task.subject}</div>
                    {task.description && (
                      <div className="text-slate-500 text-xs mt-0.5 truncate">
                        {task.description}
                      </div>
                    )}
                  </div>
                  <div className="col-span-2">
                    <StatusBadge status={task.status} />
                  </div>
                  <div className="col-span-2 text-slate-300">
                    {task.owner || '-'}
                  </div>
                  <div className="col-span-2 text-slate-300">
                    {task.team_name || task.team_id || '-'}
                  </div>
                  <div className="col-span-2 text-slate-400">
                    {task.created_at ? new Date(task.created_at).toLocaleDateString('zh-CN') : '-'}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-12 text-center">
              <ClipboardDocumentListIcon className="w-12 h-12 text-slate-600 mx-auto mb-4" />
              <p className="text-slate-400">暂无任务数据</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/**
 * 状态徽章组件
 */
const StatusBadge = ({ status }) => {
  const config = {
    pending: { bg: 'bg-yellow-500/20', text: 'text-yellow-400', label: '待处理' },
    in_progress: { bg: 'bg-blue-500/20', text: 'text-blue-400', label: '进行中' },
    completed: { bg: 'bg-green-500/20', text: 'text-green-400', label: '已完成' },
  }
  
  const { bg, text, label } = config[status] || config.pending

  return (
    <span className={`${bg} ${text} px-2 py-0.5 rounded text-xs font-medium`}>
      {label}
    </span>
  )
}

export default TasksPage
