import { useNavigate } from 'react-router-dom'
import { UserGroupIcon, ClockIcon } from '@heroicons/react/24/outline'
import { formatDistanceToNow } from 'date-fns'
import { zhCN } from 'date-fns/locale'

/**
 * 团队卡片组件
 * 显示团队状态和基本信息
 */
const TeamCard = ({ team }) => {
  const navigate = useNavigate()
  // 状态颜色映射
  const statusColors = {
    active: 'bg-green-500',
    idle: 'bg-yellow-500',
    offline: 'bg-slate-500',
    busy: 'bg-blue-500',
  }

  // 格式化最后活动时间
  const formatLastActive = (timestamp) => {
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
    <div
      onClick={() => navigate(`/teams/${team.id}`)}
      className="bg-slate-800/50 border border-slate-700 rounded-xl p-5 card-hover cursor-pointer"
    >
      {/* 卡片头部 */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-lg flex items-center justify-center border border-slate-600">
            <UserGroupIcon className="w-6 h-6 text-blue-400" />
          </div>
          <div>
            <h3 className="text-white font-semibold">{team.name || '未命名团队'}</h3>
            <p className="text-slate-400 text-sm">{team.id}</p>
          </div>
        </div>
        
        {/* 状态指示器 */}
        <div className={`flex items-center space-x-2`}>
          <div className={`w-2.5 h-2.5 rounded-full ${statusColors[team.status] || statusColors.offline} status-pulse`} />
          <span className="text-sm text-slate-300 capitalize">
            {team.status === 'active' ? '活跃' : 
             team.status === 'idle' ? '空闲' : 
             team.status === 'busy' ? '繁忙' : '离线'}
          </span>
        </div>
      </div>

      {/* 团队统计 */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="bg-slate-900/50 rounded-lg p-3 text-center">
          <div className="text-2xl font-bold text-white">{team.agent_count || 0}</div>
          <div className="text-xs text-slate-400">Agent 数量</div>
        </div>
        <div className="bg-slate-900/50 rounded-lg p-3 text-center">
          <div className="text-2xl font-bold text-blue-400">{team.message_count || 0}</div>
          <div className="text-xs text-slate-400">消息数</div>
        </div>
        <div className="bg-slate-900/50 rounded-lg p-3 text-center">
          <div className="text-2xl font-bold text-yellow-400">{team.task_count || 0}</div>
          <div className="text-xs text-slate-400">任务数</div>
        </div>
      </div>

      {/* Agent 列表预览 */}
      {team.agents && team.agents.length > 0 && (
        <div className="mb-4">
          <p className="text-xs text-slate-500 mb-2">成员:</p>
          <div className="flex flex-wrap gap-1.5">
            {team.agents.slice(0, 5).map((agent, index) => (
              <span
                key={index}
                className="px-2 py-1 bg-slate-700 rounded text-xs text-slate-300"
              >
                {agent}
              </span>
            ))}
            {team.agents.length > 5 && (
              <span className="px-2 py-1 bg-slate-700 rounded text-xs text-slate-400">
                +{team.agents.length - 5}
              </span>
            )}
          </div>
        </div>
      )}

      {/* 最后活动时间 */}
      <div className="flex items-center text-slate-500 text-xs">
        <ClockIcon className="w-3.5 h-3.5 mr-1.5" />
        <span>最后活动: {formatLastActive(team.last_active)}</span>
      </div>
    </div>
  )
}

export default TeamCard
