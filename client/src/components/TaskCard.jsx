import { ClockIcon, UserIcon } from '@heroicons/react/24/outline'
import { formatDistanceToNow } from 'date-fns'
import { zhCN } from 'date-fns/locale'

/**
 * 任务卡片组件
 * 显示任务信息和状态
 */
const TaskCard = ({ task }) => {
  // 状态颜色和文本映射
  const statusConfig = {
    pending: {
      bg: 'bg-yellow-500/10 border-yellow-500/30',
      badge: 'bg-yellow-500/20 text-yellow-400',
      text: '待处理',
      dot: 'bg-yellow-500',
    },
    in_progress: {
      bg: 'bg-blue-500/10 border-blue-500/30',
      badge: 'bg-blue-500/20 text-blue-400',
      text: '进行中',
      dot: 'bg-blue-500',
    },
    completed: {
      bg: 'bg-green-500/10 border-green-500/30',
      badge: 'bg-green-500/20 text-green-400',
      text: '已完成',
      dot: 'bg-green-500',
    },
  }

  const config = statusConfig[task.status] || statusConfig.pending

  // 格式化时间
  const formatTime = (timestamp) => {
    if (!timestamp) return '未知'
    try {
      return formatDistanceToNow(new Date(timestamp), {
        addSuffix: true,
        locale: zhCN,
      })
    } catch {
      return '未知'
    }
  }

  return (
    <div className={`${config.bg} border rounded-lg p-4 card-hover animate-fade-in`}>
      {/* 任务标题 */}
      <div className="flex items-start justify-between mb-3">
        <h4 className="text-white font-medium text-sm leading-tight flex-1">
          {task.subject || '无标题任务'}
        </h4>
        <span className={`${config.badge} px-2 py-0.5 rounded text-xs font-medium ml-2 whitespace-nowrap`}>
          {config.text}
        </span>
      </div>

      {/* 任务描述 */}
      {task.description && (
        <p className="text-slate-400 text-xs mb-3 line-clamp-2">
          {task.description}
        </p>
      )}

      {/* 任务元信息 */}
      <div className="flex items-center justify-between text-xs text-slate-500">
        <div className="flex items-center space-x-1">
          <UserIcon className="w-3.5 h-3.5" />
          <span>{task.owner || '未分配'}</span>
        </div>
        <div className="flex items-center space-x-1">
          <ClockIcon className="w-3.5 h-3.5" />
          <span>{formatTime(task.created_at)}</span>
        </div>
      </div>

      {/* 状态指示点 */}
      <div className="absolute top-2 right-2">
        <div className={`w-2 h-2 rounded-full ${config.dot} status-pulse`} />
      </div>
    </div>
  )
}

export default TaskCard
