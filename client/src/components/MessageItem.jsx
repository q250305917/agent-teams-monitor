import { useState } from 'react'
import { format } from 'date-fns'
import {
  ChatBubbleLeftIcon,
  MegaphoneIcon,
  MoonIcon,
  PowerIcon,
} from '@heroicons/react/24/outline'

/**
 * 消息条目组件
 * 区分不同类型的消息：普通消息、广播、空闲通知、关闭通知
 * 支持 hover 显示完整内容
 */
const MessageItem = ({ message }) => {
  const [showFull, setShowFull] = useState(false)

  // 提取显示的文本（优先用 summary，否则截断 content）
  const fullContent = message.content || ''
  const displayText = message.summary || fullContent || '无内容'

  // 判断内容是否超长需要 hover 展示完整内容（超过 100 字符即认为需要展示）
  const hasFullContent = fullContent.length > 100

  // 根据消息类型确定样式
  const getMessageStyle = () => {
    const content = message.content || ''

    // 检测空闲通知
    if (content.includes('idle') || content.includes('空闲')) {
      return {
        bg: 'bg-yellow-500/5 border-yellow-500/20',
        icon: MoonIcon,
        iconColor: 'text-yellow-400',
        badge: 'bg-yellow-500/20 text-yellow-400',
        badgeText: '空闲',
      }
    }

    // 检测关闭通知
    if (content.includes('shutdown') || content.includes('关闭')) {
      return {
        bg: 'bg-red-500/5 border-red-500/20',
        icon: PowerIcon,
        iconColor: 'text-red-400',
        badge: 'bg-red-500/20 text-red-400',
        badgeText: '关闭',
      }
    }

    // 广播消息
    if (message.type === 'broadcast') {
      return {
        bg: 'bg-purple-500/5 border-purple-500/20',
        icon: MegaphoneIcon,
        iconColor: 'text-purple-400',
        badge: 'bg-purple-500/20 text-purple-400',
        badgeText: '广播',
      }
    }

    // 普通消息
    return {
      bg: 'bg-blue-500/5 border-blue-500/20',
      icon: ChatBubbleLeftIcon,
      iconColor: 'text-blue-400',
      badge: 'bg-blue-500/20 text-blue-400',
      badgeText: '消息',
    }
  }

  const style = getMessageStyle()
  const Icon = style.icon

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
    <div
      className={`${style.bg} border rounded-lg p-4 animate-fade-in relative`}
      onMouseEnter={() => hasFullContent && setShowFull(true)}
      onMouseLeave={() => setShowFull(false)}
    >
      {/* Hover 完整内容提示框 */}
      {showFull && hasFullContent && (
        <div className="absolute left-0 top-full mt-1 z-50 w-full min-w-[400px] max-w-2xl">
          <div className="bg-slate-900 border border-slate-600 rounded-lg shadow-2xl p-4">
            <p className="text-slate-200 text-sm whitespace-pre-wrap break-words max-h-80 overflow-auto leading-relaxed">
              {fullContent}
            </p>
          </div>
        </div>
      )}
      {/* 消息头部 */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center space-x-2">
          <Icon className={`w-4 h-4 ${style.iconColor}`} />
          <span className="font-medium text-white">
            {message.sender || '系统'}
          </span>
          {message.recipient && (
            <>
              <span className="text-slate-500">→</span>
              <span className="text-slate-300">{message.recipient}</span>
            </>
          )}
        </div>
        <div className="flex items-center space-x-2">
          <span className={`${style.badge} px-2 py-0.5 rounded text-xs font-medium`}>
            {style.badgeText}
          </span>
          <span className="text-slate-500 text-xs">
            {formatTime(message.timestamp)}
          </span>
        </div>
      </div>

      {/* 消息内容 - 截断显示，超出部分隐藏 */}
      <div className="text-slate-300 text-sm leading-relaxed pl-6 line-clamp-3 break-words">
        {displayText}
      </div>
    </div>
  )
}

export default MessageItem
