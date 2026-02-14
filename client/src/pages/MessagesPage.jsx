import { useState } from 'react'
import { MagnifyingGlassIcon, FunnelIcon } from '@heroicons/react/24/outline'
import useStore from '../store/useStore'
import MessageItem from '../components/MessageItem'

/**
 * 消息流页面
 * 显示所有消息，支持筛选和搜索
 */
const MessagesPage = () => {
  const { 
    teams, 
    messageFilter, 
    setMessageFilter, 
    getFilteredMessages 
  } = useStore()
  
  const [showFilters, setShowFilters] = useState(false)
  const filteredMessages = getFilteredMessages()

  // 消息类型筛选选项
  const typeOptions = [
    { value: 'all', label: '全部类型' },
    { value: 'message', label: '普通消息' },
    { value: 'broadcast', label: '广播消息' },
    { value: 'idle', label: '空闲通知' },
    { value: 'shutdown', label: '关闭通知' },
  ]

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 页面标题 */}
      <div>
        <h1 className="text-2xl font-bold text-white">消息流</h1>
        <p className="text-slate-400 mt-1">实时查看所有 Agent 团队的通信消息</p>
      </div>

      {/* 搜索和筛选栏 */}
      <div className="flex flex-col sm:flex-row gap-4">
        {/* 搜索框 */}
        <div className="relative flex-1">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
          <input
            type="text"
            placeholder="搜索消息内容、发送者或接收者..."
            value={messageFilter.search}
            onChange={(e) => setMessageFilter({ search: e.target.value })}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-10 pr-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
          />
        </div>

        {/* 筛选按钮 */}
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-lg border transition-colors ${
            showFilters 
              ? 'bg-blue-500/20 border-blue-500/30 text-blue-400' 
              : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-600'
          }`}
        >
          <FunnelIcon className="w-5 h-5" />
          <span>筛选</span>
        </button>
      </div>

      {/* 筛选面板 */}
      {showFilters && (
        <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-4 animate-slide-up">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* 消息类型 */}
            <div>
              <label className="block text-sm text-slate-400 mb-2">消息类型</label>
              <select
                value={messageFilter.type}
                onChange={(e) => setMessageFilter({ type: e.target.value })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
              >
                {typeOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* 团队筛选 */}
            <div>
              <label className="block text-sm text-slate-400 mb-2">所属团队</label>
              <select
                value={messageFilter.teamId}
                onChange={(e) => setMessageFilter({ teamId: e.target.value })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
              >
                <option value="">全部团队</option>
                {teams.map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name || team.id}
                  </option>
                ))}
              </select>
            </div>

            {/* 清除筛选 */}
            <div className="flex items-end">
              <button
                onClick={() => setMessageFilter({ type: 'all', search: '', teamId: '' })}
                className="w-full px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors"
              >
                清除筛选
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 消息列表 */}
      <div className="space-y-3">
        {/* 结果统计 */}
        <div className="flex items-center justify-between text-sm text-slate-400">
          <span>共 {filteredMessages.length} 条消息</span>
          {messageFilter.search && (
            <span>
              搜索: "{messageFilter.search}"
            </span>
          )}
        </div>

        {/* 消息列表 */}
        {filteredMessages.length > 0 ? (
          <div className="space-y-3">
            {filteredMessages.map((message, index) => (
              <MessageItem key={message.id || index} message={message} />
            ))}
          </div>
        ) : (
          <div className="bg-slate-800/30 border border-slate-700 rounded-xl p-12 text-center">
            <p className="text-slate-400">
              {messageFilter.search || messageFilter.type !== 'all' 
                ? '没有找到匹配的消息' 
                : '暂无消息'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default MessagesPage
