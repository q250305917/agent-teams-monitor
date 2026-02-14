import { useState, useMemo } from 'react'
import { format } from 'date-fns'
import {
  ChatBubbleLeftIcon,
  MegaphoneIcon,
  MoonIcon,
  PowerIcon,
  FunnelIcon,
} from '@heroicons/react/24/outline'

/**
 * 消息类型筛选选项
 */
const FILTER_OPTIONS = [
  { key: 'all', label: '全部' },
  { key: 'message', label: '普通消息' },
  { key: 'broadcast', label: '广播' },
  { key: 'protocol', label: '协议消息' },
]

/**
 * 判断消息类别（用于筛选）
 */
function getMessageCategory(msg) {
  const content = (msg.content || '').toLowerCase()
  if (
    content.includes('shutdown') ||
    content.includes('task_completed') ||
    content.includes('"type"') ||
    msg.type === 'shutdown_request' ||
    msg.type === 'shutdown_response'
  ) {
    return 'protocol'
  }
  if (msg.type === 'broadcast') return 'broadcast'
  return 'message'
}

/**
 * 获取消息样式配置
 */
function getMessageStyle(msg) {
  const content = (msg.content || '').toLowerCase()

  if (content.includes('shutdown') || content.includes('关闭')) {
    return {
      dotColor: 'bg-red-500',
      icon: PowerIcon,
      iconColor: 'text-red-400',
      badge: 'bg-red-500/20 text-red-400',
      badgeText: '关闭',
    }
  }
  if (content.includes('idle') || content.includes('空闲')) {
    return {
      dotColor: 'bg-yellow-500',
      icon: MoonIcon,
      iconColor: 'text-yellow-400',
      badge: 'bg-yellow-500/20 text-yellow-400',
      badgeText: '空闲',
    }
  }
  if (msg.type === 'broadcast') {
    return {
      dotColor: 'bg-purple-500',
      icon: MegaphoneIcon,
      iconColor: 'text-purple-400',
      badge: 'bg-purple-500/20 text-purple-400',
      badgeText: '广播',
    }
  }
  return {
    dotColor: 'bg-blue-500',
    icon: ChatBubbleLeftIcon,
    iconColor: 'text-blue-400',
    badge: 'bg-blue-500/20 text-blue-400',
    badgeText: '消息',
  }
}

/**
 * 时间线消息列表组件
 * 按时间正序显示，支持消息类型筛选
 */
const MessageTimeline = ({ messages }) => {
  const [filter, setFilter] = useState('all')

  // 按时间正序排列并筛选
  const filteredMessages = useMemo(() => {
    const sorted = [...messages].sort(
      (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
    )
    if (filter === 'all') return sorted
    return sorted.filter(msg => getMessageCategory(msg) === filter)
  }, [messages, filter])

  // 格式化时间
  const formatTime = (timestamp) => {
    if (!timestamp) return ''
    try {
      return format(new Date(timestamp), 'HH:mm:ss')
    } catch {
      return ''
    }
  }

  return (
    <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-5">
      {/* 标题和筛选 */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <FunnelIcon className="w-5 h-5 text-slate-400" />
          <h2 className="text-lg font-semibold text-white">消息时间线</h2>
          <span className="text-slate-500 text-sm">({filteredMessages.length} 条)</span>
        </div>
        <div className="flex items-center space-x-1.5">
          {FILTER_OPTIONS.map(opt => (
            <button
              key={opt.key}
              onClick={() => setFilter(opt.key)}
              className={`px-3 py-1 rounded-lg text-xs transition-colors ${
                filter === opt.key
                  ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                  : 'bg-slate-700 text-slate-400 hover:text-slate-300 border border-transparent'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* 时间线列表 */}
      <div className="space-y-0 max-h-[600px] overflow-auto">
        {filteredMessages.length === 0 ? (
          <div className="text-center text-slate-500 py-8">暂无消息</div>
        ) : (
          filteredMessages.map((msg, index) => {
            const style = getMessageStyle(msg)
            return (
              <TimelineItem
                key={msg.id || index}
                msg={msg}
                style={style}
                time={formatTime(msg.timestamp)}
                isLast={index === filteredMessages.length - 1}
              />
            )
          })
        )}
      </div>
    </div>
  )
}

/**
 * 单条时间线消息项
 */
const TimelineItem = ({ msg, style, time, isLast }) => {
  const [expanded, setExpanded] = useState(false)
  const Icon = style.icon
  const hasDetail = msg.content && msg.summary && msg.content !== msg.summary

  return (
    <div className="flex group">
      {/* 时间线轴 */}
      <div className="flex flex-col items-center mr-4">
        <div className={`w-3 h-3 rounded-full ${style.dotColor} ring-2 ring-slate-800 z-10 mt-1.5`} />
        {!isLast && <div className="w-px flex-1 bg-slate-700 group-hover:bg-slate-600 transition-colors" />}
      </div>

      {/* 内容区 */}
      <div className={`flex-1 pb-5 ${isLast ? '' : ''}`}>
        {/* 头部：时间 + 发送者 → 接收者 + 类型标签 */}
        <div className="flex items-center space-x-2 mb-1">
          <span className="text-slate-500 text-xs font-mono">{time}</span>
          <Icon className={`w-3.5 h-3.5 ${style.iconColor}`} />
          <span className="text-white text-sm font-medium">{msg.sender || '系统'}</span>
          {msg.recipient && (
            <>
              <span className="text-slate-500 text-xs">→</span>
              <span className="text-slate-300 text-sm">{msg.recipient}</span>
            </>
          )}
          <span className={`${style.badge} px-1.5 py-0.5 rounded text-xs`}>
            {style.badgeText}
          </span>
        </div>

        {/* 消息摘要/内容 */}
        <div className="text-slate-400 text-sm leading-relaxed ml-0.5">
          {msg.summary || msg.content || '无内容'}
        </div>

        {/* 展开完整内容 */}
        {hasDetail && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="text-slate-500 text-xs mt-1 hover:text-slate-400 transition-colors"
          >
            {expanded ? '收起完整内容' : '查看完整内容'}
          </button>
        )}
        {expanded && hasDetail && (
          <pre className="mt-2 text-slate-400 text-xs whitespace-pre-wrap bg-slate-900/50 p-3 rounded-lg border border-slate-700/50 max-h-[200px] overflow-auto">
            {msg.content}
          </pre>
        )}
      </div>
    </div>
  )
}

export default MessageTimeline
