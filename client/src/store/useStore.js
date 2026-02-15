import { create } from 'zustand'

/**
 * Agent Teams Monitor 状态管理
 * 使用 Zustand 管理全局状态
 */
const useStore = create((set, get) => ({
  // 团队列表
  teams: [],
  // 消息列表
  messages: [],
  // 任务列表
  tasks: [],
  // WebSocket 连接状态
  wsConnected: false,
  // WebSocket 错误信息
  wsError: null,
  // 系统统计信息
  stats: {
    totalTeams: 0,
    activeTeams: 0,
    totalMessages: 0,
    pendingTasks: 0,
  },
  // 消息筛选条件
  messageFilter: {
    type: 'all', // all, message, broadcast, idle, shutdown
    search: '',
    teamId: '',
  },
  // 任务筛选条件
  taskFilter: {
    status: 'all', // all, pending, in_progress, completed
    teamId: '',
  },

  // 设置团队列表
  setTeams: (teams) => set({ teams }),
  
  // 设置消息列表
  setMessages: (messages) => set({ messages }),
  
  // 设置任务列表
  setTasks: (tasks) => set({ tasks }),
  
  // 设置 WebSocket 连接状态
  setWsConnected: (connected) => set({ wsConnected: connected }),
  
  // 设置 WebSocket 错误
  setWsError: (error) => set({ wsError: error }),
  
  // 设置统计信息
  setStats: (stats) => set({ stats }),
  
  // 设置消息筛选条件
  setMessageFilter: (filter) => set((state) => ({
    messageFilter: { ...state.messageFilter, ...filter }
  })),
  
  // 设置任务筛选条件
  setTaskFilter: (filter) => set((state) => ({
    taskFilter: { ...state.taskFilter, ...filter }
  })),
  
  // 添加新消息（用于 WebSocket 实时更新）
  addMessage: (message) => set((state) => ({
    messages: [message, ...state.messages].slice(0, 500) // 保留最近 500 条
  })),
  
  // 添加新任务
  addTask: (task) => set((state) => ({
    tasks: [task, ...state.tasks]
  })),
  
  // 更新任务状态（不存在则插入）
  updateTask: (taskId, updates) => set((state) => {
    const exists = state.tasks.some(t => t.id === taskId)
    if (!exists) {
      return { tasks: [{ ...updates, id: taskId }, ...state.tasks] }
    }
    return {
      tasks: state.tasks.map(t => 
        t.id === taskId ? { ...t, ...updates } : t
      )
    }
  }),
  
  // 更新团队状态
  updateTeam: (teamId, updates) => set((state) => ({
    teams: state.teams.map(t => 
      t.id === teamId ? { ...t, ...updates } : t
    )
  })),
  
  // 根据团队 ID 获取消息
  getMessagesByTeamId: (teamId) => {
    const { messages } = get()
    return messages.filter(m => m.team_id === teamId)
  },

  // 获取筛选后的消息
  getFilteredMessages: () => {
    const { messages, messageFilter } = get()
    let filtered = messages
    
    if (messageFilter.type !== 'all') {
      filtered = filtered.filter(m => {
        if (messageFilter.type === 'message') return m.type === 'message'
        if (messageFilter.type === 'broadcast') return m.type === 'broadcast'
        if (messageFilter.type === 'idle') return m.content?.includes('idle')
        if (messageFilter.type === 'shutdown') return m.content?.includes('shutdown')
        return true
      })
    }
    
    if (messageFilter.search) {
      const search = messageFilter.search.toLowerCase()
      filtered = filtered.filter(m => 
        m.content?.toLowerCase().includes(search) ||
        m.sender?.toLowerCase().includes(search) ||
        m.recipient?.toLowerCase().includes(search)
      )
    }
    
    if (messageFilter.teamId) {
      filtered = filtered.filter(m => m.team_id === messageFilter.teamId)
    }
    
    return filtered
  },
  
  // 获取筛选后的任务
  getFilteredTasks: () => {
    const { tasks, taskFilter } = get()
    let filtered = tasks
    
    if (taskFilter.status !== 'all') {
      filtered = filtered.filter(t => t.status === taskFilter.status)
    }
    
    if (taskFilter.teamId) {
      filtered = filtered.filter(t => t.team_id === taskFilter.teamId)
    }
    
    return filtered
  },
}))

export default useStore
