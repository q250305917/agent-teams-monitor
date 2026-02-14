import { UserGroupIcon } from '@heroicons/react/24/outline'

/**
 * 团队详情页头部组件
 * 显示团队名称、状态、Agent 成员标签和统计数字
 */
const TeamHeader = ({ team, messageCount, taskCount }) => {
  // 状态颜色和文字映射
  const statusConfig = {
    active: { color: 'bg-green-500', text: '活跃' },
    idle: { color: 'bg-yellow-500', text: '空闲' },
    busy: { color: 'bg-blue-500', text: '繁忙' },
    offline: { color: 'bg-slate-500', text: '离线' },
  }
  const status = statusConfig[team?.status] || statusConfig.offline

  // 成员列表
  const agents = team?.agents || []

  return (
    <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
      {/* 名称和状态 */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-4">
          <div className="w-14 h-14 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-xl flex items-center justify-center border border-slate-600">
            <UserGroupIcon className="w-7 h-7 text-blue-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">{team?.name || '未命名团队'}</h1>
            <p className="text-slate-400 text-sm mt-0.5">{team?.id}</p>
          </div>
        </div>
        <div className="flex items-center space-x-2 px-3 py-1.5 bg-slate-900/50 rounded-lg">
          <div className={`w-2.5 h-2.5 rounded-full ${status.color} status-pulse`} />
          <span className="text-sm text-slate-300">{status.text}</span>
        </div>
      </div>

      {/* 统计数字 */}
      <div className="grid grid-cols-3 gap-4 mb-4">
        <div className="bg-slate-900/50 rounded-lg p-3 text-center">
          <div className="text-2xl font-bold text-white">{agents.length}</div>
          <div className="text-xs text-slate-400">Agent 数量</div>
        </div>
        <div className="bg-slate-900/50 rounded-lg p-3 text-center">
          <div className="text-2xl font-bold text-blue-400">{messageCount}</div>
          <div className="text-xs text-slate-400">消息数</div>
        </div>
        <div className="bg-slate-900/50 rounded-lg p-3 text-center">
          <div className="text-2xl font-bold text-yellow-400">{taskCount}</div>
          <div className="text-xs text-slate-400">任务数</div>
        </div>
      </div>

      {/* Agent 成员标签 */}
      {agents.length > 0 && (
        <div>
          <p className="text-xs text-slate-500 mb-2">成员:</p>
          <div className="flex flex-wrap gap-2">
            {agents.map((agent, index) => (
              <span
                key={index}
                className="px-3 py-1 bg-slate-700 rounded-lg text-sm text-slate-300 border border-slate-600"
              >
                {agent}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default TeamHeader
