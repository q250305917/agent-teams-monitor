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
 */
const MessageItem = ({ message }) => {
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
    <div className={`${style.bg} border rounded-lg p-4 animate-fade-in`}>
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

      {/* 消息内容 */}
      <div className="text-slate-300 text-sm leading-relaxed pl-6">
        {message.summary || message.content || '无内容'}
      </div>

      {/* 摘要（如果有） */}
      {message.summary && message.content && message.content !== message.summary && (
        <details className="mt-2 pl-6">
          <summary className="text-slate-500 text-xs cursor-pointer hover:text-slate-400">
            查看完整内容
          </summary>
          <pre className="mt-2 text-slate-400 text-xs whitespace-pre-wrap bg-slate-900/50 p-2 rounded">
            {message.content}
          </pre>
        </details>
      )}
    </div>
  )
}

export default MessageItem
