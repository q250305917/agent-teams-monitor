/**
 * Mermaid 序列图语法生成工具
 * 将 agent 间的消息交互转换为 Mermaid sequenceDiagram 语法
 */

/**
 * 过滤有意义的消息，排除噪音（如 idle_notification）
 * @param {Array} messages - 原始消息数组
 * @returns {Array} 过滤后的消息
 */
export function filterMeaningfulMessages(messages) {
  return messages.filter(msg => {
    const content = (msg.content || '').toLowerCase()
    const summary = (msg.summary || '').toLowerCase()
    // 排除空闲通知（噪音太多，干扰序列图可读性）
    if (content.includes('idle_notification') || content.includes('"type":"idle"')) {
      return false
    }
    // 排除没有发送者或接收者的消息
    if (!msg.sender || !msg.recipient) {
      return false
    }
    return true
  })
}

/**
 * 从消息列表中提取所有参与者（按首次出现顺序）
 * @param {Array} messages - 消息数组
 * @returns {Array<string>} 参与者名称列表
 */
export function extractParticipants(messages) {
  const seen = new Set()
  const participants = []
  for (const msg of messages) {
    if (msg.sender && !seen.has(msg.sender)) {
      seen.add(msg.sender)
      participants.push(msg.sender)
    }
    if (msg.recipient && !seen.has(msg.recipient)) {
      seen.add(msg.recipient)
      participants.push(msg.recipient)
    }
  }
  return participants
}

/**
 * 转义 Mermaid 语法中的特殊字符
 * @param {string} text - 原始文本
 * @returns {string} 转义后的文本
 */
function escapeMermaidText(text) {
  if (!text) return ''
  return text
    .replace(/[\n\r]+/g, ' ')  // 换行替换为空格
    .replace(/:/g, '：')        // 冒号替换为中文冒号（避免语法冲突）
    .replace(/"/g, "'")         // 双引号替换为单引号
    .replace(/;/g, '；')        // 分号替换为中文分号
    .replace(/#/g, '')          // 移除井号
    .replace(/[{}]/g, '')       // 移除花括号
    .trim()
}

/**
 * 从消息内容中提取有意义的描述
 * 优先使用 summary，其次尝试从 JSON content 中提取关键字段
 * @param {object} msg - 消息对象
 * @returns {string} 提取到的描述文本
 */
function extractDescription(msg) {
  // 1. 优先使用 summary 字段
  if (msg.summary && msg.summary.trim()) {
    return msg.summary.trim()
  }

  const content = (msg.content || '').trim()
  if (!content) return '(无内容)'

  // 2. 尝试解析 JSON 内容，提取有意义的描述字段
  try {
    const parsed = JSON.parse(content)
    if (typeof parsed === 'object' && parsed !== null) {
      // 按优先级尝试提取描述字段
      const descriptionFields = [
        'description', 'subject', 'message', 'text', 'summary',
        'content', 'reason', 'feedback', 'title', 'prompt',
      ]
      for (const field of descriptionFields) {
        if (parsed[field] && typeof parsed[field] === 'string' && parsed[field].trim()) {
          // 附带类型前缀让语义更清晰
          const typeLabel = getTypeLabel(parsed.type)
          return typeLabel ? `[${typeLabel}] ${parsed[field].trim()}` : parsed[field].trim()
        }
      }
      // 如果有 type 但没有描述字段，用 type 作为标签
      if (parsed.type) {
        return `[${getTypeLabel(parsed.type) || parsed.type}]`
      }
    }
  } catch {
    // 不是 JSON，使用原始文本
  }

  // 3. 尝试解析 parsed_json 字段
  if (msg.parsed_json && typeof msg.parsed_json === 'object') {
    const pj = msg.parsed_json
    const descriptionFields = [
      'description', 'subject', 'message', 'text', 'summary',
      'content', 'reason', 'feedback', 'title', 'prompt',
    ]
    for (const field of descriptionFields) {
      if (pj[field] && typeof pj[field] === 'string' && pj[field].trim()) {
        const typeLabel = getTypeLabel(pj.type)
        return typeLabel ? `[${typeLabel}] ${pj[field].trim()}` : pj[field].trim()
      }
    }
  }

  // 4. 回退到原始内容
  return content
}

/**
 * 构建 Mermaid 消息元数据（用于 tooltip）
 * @param {Array} messages - 过滤前的消息数组（需按时间正序）
 * @returns {Array<{shortLabel: string, fullDescription: string}>}
 */
export function buildMermaidMessageMeta(messages) {
  if (!messages || messages.length === 0) return []
  const meaningful = filterMeaningfulMessages(messages)
  return meaningful.map(msg => {
    const fullDescription = extractDescription(msg) || '(无内容)'
    return {
      shortLabel: truncateText(fullDescription, 40),
      fullDescription,
    }
  })
}

/**
 * 将消息类型映射为中文标签
 * @param {string} type - 消息类型
 * @returns {string|null} 中文标签
 */
function getTypeLabel(type) {
  if (!type) return null
  const labels = {
    'task_assignment': '任务分配',
    'task_completed': '任务完成',
    'task_update': '任务更新',
    'shutdown_request': '关闭请求',
    'shutdown_response': '关闭响应',
    'plan_approval_request': '方案审批',
    'plan_approval_response': '审批回复',
    'message': '消息',
    'broadcast': '广播',
    'status_update': '状态更新',
    'error': '错误',
    'result': '结果',
  }
  return labels[type] || null
}

/**
 * 截断文本到指定长度
 * @param {string} text - 原始文本
 * @param {number} maxLen - 最大长度
 * @returns {string} 截断后的文本
 */
function truncateText(text, maxLen = 40) {
  if (!text) return '(无内容)'
  const clean = text.replace(/[\n\r]+/g, ' ').trim()
  if (clean.length <= maxLen) return clean
  return clean.substring(0, maxLen) + '...'
}

/**
 * 判断消息是否为协议消息（shutdown/task_completed 等）
 * @param {object} msg - 消息对象
 * @returns {boolean}
 */
function isProtocolMessage(msg) {
  const content = (msg.content || '').toLowerCase()
  return (
    content.includes('shutdown') ||
    content.includes('task_completed') ||
    content.includes('"type"') ||
    msg.type === 'shutdown_request' ||
    msg.type === 'shutdown_response'
  )
}

/**
 * 生成完整的 Mermaid sequenceDiagram 语法
 * 支持 hover 提示显示完整消息内容
 * @param {Array} messages - 过滤后的消息数组（需按时间正序）
 * @returns {string} Mermaid 语法字符串
 */
export function generateMermaidSequenceDiagram(messages) {
  if (!messages || messages.length === 0) {
    return 'sequenceDiagram\n  Note over A: 暂无消息数据'
  }

  const meaningful = filterMeaningfulMessages(messages)
  if (meaningful.length === 0) {
    return 'sequenceDiagram\n  Note over A: 暂无有意义的消息'
  }

  const participants = extractParticipants(meaningful)
  const lines = ['sequenceDiagram']

  // 声明参与者
  for (const p of participants) {
    lines.push(`  participant ${p}`)
  }

  // 生成消息箭头，每条消息带 hover 提示（完整内容）
  for (const msg of meaningful) {
    // 截断显示的标签（短）
    const shortLabel = escapeMermaidText(truncateText(extractDescription(msg), 40))
    // 完整的描述（用于 hover tooltip）
    const fullDescription = escapeMermaidText(extractDescription(msg).replace(/"/g, "'"))

    // 协议消息用虚线箭头，普通消息用实线箭头
    const arrow = isProtocolMessage(msg) ? '-->>' : '->>'

    // 使用 Mermaid 的 note 特性实现 hover 提示
    // 格式: sender->>recipient: 短标签 %% tooltip:完整内容
    lines.push(`  ${msg.sender}${arrow}${msg.recipient}: ${shortLabel}%%{tooltip: ${fullDescription}}%%`)
  }

  return lines.join('\n')
}

/**
 * 获取 Mermaid 暗色主题配置
 * @returns {object} Mermaid 初始化配置
 */
export function getMermaidThemeConfig() {
  return {
    theme: 'dark',
    themeVariables: {
      // 背景和文字
      mainBkg: '#1e293b',          // slate-800
      nodeBkg: '#334155',          // slate-700
      nodeTextColor: '#e2e8f0',    // slate-200
      // 序列图特定
      actorBkg: '#1e293b',
      actorBorder: '#475569',      // slate-600
      actorTextColor: '#e2e8f0',
      actorLineColor: '#475569',
      signalColor: '#e2e8f0',
      signalTextColor: '#e2e8f0',
      labelBoxBkgColor: '#1e293b',
      labelBoxBorderColor: '#475569',
      labelTextColor: '#e2e8f0',
      loopTextColor: '#94a3b8',    // slate-400
      noteBkgColor: '#334155',
      noteTextColor: '#e2e8f0',
      noteBorderColor: '#475569',
      // 线条颜色
      lineColor: '#60a5fa',        // blue-400
    },
    sequence: {
      diagramMarginX: 20,
      diagramMarginY: 20,
      actorMargin: 80,
      width: 180,
      height: 40,
      boxMargin: 10,
      boxTextMargin: 5,
      noteMargin: 10,
      messageMargin: 40,
      mirrorActors: true,
      useMaxWidth: false,
    },
  }
}
