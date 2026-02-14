import { useEffect } from 'react'
import {
  UserGroupIcon,
  ChatBubbleLeftRightIcon,
  ClipboardDocumentListIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  ClockIcon,
} from '@heroicons/react/24/outline'
import useStore from '../store/useStore'
import TeamCard from '../components/TeamCard'
import MessageItem from '../components/MessageItem'

/**
 * 团队监控仪表盘页面
 * 显示团队列表、最近消息和系统状态
 */
const TeamsPage = () => {
  const { teams, messages, stats, wsConnected } = useStore()

  // 获取最近的几条消息
  const recentMessages = messages.slice(0, 5)

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 页面标题 */}
      <div>
        <h1 className="text-2xl font-bold text-white">团队监控仪表盘</h1>
        <p className="text-slate-400 mt-1">实时监控所有 Agent 团队的运行状态</p>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={UserGroupIcon}
          label="总团队数"
          value={stats.totalTeams || teams.length}
          color="blue"
        />
        <StatCard
          icon={CheckCircleIcon}
          label="活跃团队"
          value={stats.activeTeams || teams.filter(t => t.status === 'active').length}
          color="green"
        />
        <StatCard
          icon={ChatBubbleLeftRightIcon}
          label="今日消息"
          value={stats.totalMessages || messages.length}
          color="purple"
        />
        <StatCard
          icon={ClockIcon}
          label="待处理任务"
          value={stats.pendingTasks || 0}
          color="yellow"
        />
      </div>

      {/* 主内容区：团队列表 + 最近消息 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 团队列表 */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white">团队列表</h2>
            <span className="text-sm text-slate-400">
              共 {teams.length} 个团队
            </span>
          </div>
          
          {teams.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {teams.map((team) => (
                <TeamCard key={team.id} team={team} />
              ))}
            </div>
          ) : (
            <div className="bg-slate-800/30 border border-slate-700 rounded-xl p-12 text-center">
              <UserGroupIcon className="w-12 h-12 text-slate-600 mx-auto mb-4" />
              <p className="text-slate-400">
                {wsConnected ? '暂无团队数据' : '正在连接服务器...'}
              </p>
            </div>
          )}
        </div>

        {/* 最近消息 */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white">最近消息</h2>
            <a href="/messages" className="text-sm text-blue-400 hover:text-blue-300">
              查看全部
            </a>
          </div>
          
          <div className="space-y-3">
            {recentMessages.length > 0 ? (
              recentMessages.map((message, index) => (
                <MessageItem key={message.id || index} message={message} />
              ))
            ) : (
              <div className="bg-slate-800/30 border border-slate-700 rounded-xl p-8 text-center">
                <ChatBubbleLeftRightIcon className="w-10 h-10 text-slate-600 mx-auto mb-3" />
                <p className="text-slate-400 text-sm">暂无消息</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * 统计卡片组件
 */
const StatCard = ({ icon: Icon, label, value, color }) => {
  const colorClasses = {
    blue: 'from-blue-500/20 to-blue-600/10 border-blue-500/30 text-blue-400',
    green: 'from-green-500/20 to-green-600/10 border-green-500/30 text-green-400',
    purple: 'from-purple-500/20 to-purple-600/10 border-purple-500/30 text-purple-400',
    yellow: 'from-yellow-500/20 to-yellow-600/10 border-yellow-500/30 text-yellow-400',
  }

  return (
    <div className={`bg-gradient-to-br ${colorClasses[color]} border rounded-xl p-5`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-slate-400 text-sm">{label}</p>
          <p className="text-3xl font-bold text-white mt-1">{value}</p>
        </div>
        <div className={`p-3 rounded-lg bg-slate-900/50`}>
          <Icon className={`w-6 h-6 ${colorClasses[color].split(' ').pop()}`} />
        </div>
      </div>
    </div>
  )
}

export default TeamsPage
