import { useEffect, useRef, useCallback } from 'react'
import useStore from '../store/useStore'

/**
 * WebSocket 连接 Hook
 * 负责与后端 WebSocket 服务建立连接并处理消息
 */
const useWebSocket = () => {
  const wsRef = useRef(null)
  const reconnectTimeoutRef = useRef(null)
  const shouldReconnectRef = useRef(true)
  const {
    setWsConnected,
    setWsError,
    addMessage,
    addTask,
    updateTask,
    updateTeam,
    setTeams,
    setMessages,
    setTasks,
    setStats,
  } = useStore()

  const normalizeTaskPayload = useCallback((payload, fallbackTeamId) => {
    if (!payload) return null
    const normalized = { ...payload }
    const resolvedTeamId = normalized.team_id || normalized.teamId || fallbackTeamId
    const taskNum = normalized.taskNum ?? normalized.task_num
    if (resolvedTeamId && !normalized.team_id) {
      normalized.team_id = resolvedTeamId
    }
    if (!normalized.id && resolvedTeamId && taskNum) {
      normalized.id = `${resolvedTeamId}:${taskNum}`
    }
    return normalized
  }, [])

  // 处理接收到的 WebSocket 消息
  const handleMessage = useCallback((event) => {
    try {
      const data = JSON.parse(event.data)
      
      switch (data.type) {
        case 'init':
          // 初始化数据
          if (data.teams) setTeams(data.teams)
          if (data.messages) setMessages(data.messages)
          if (data.tasks) {
            const normalizedTasks = data.tasks.map((task) =>
              normalizeTaskPayload(task, task.team_id || task.teamId)
            ).filter(Boolean)
            setTasks(normalizedTasks)
          }
          if (data.stats) setStats(data.stats)
          break
          
        case 'message':
          // 新消息
          addMessage(data.data)
          break
          
        case 'task_created':
          // 新任务创建
          {
            const normalized = normalizeTaskPayload(data.data, data.teamId)
            if (normalized) {
              addTask(normalized)
            }
          }
          break
          
        case 'task_updated':
          // 任务状态更新
          {
            const normalized = normalizeTaskPayload(data.data, data.teamId)
            if (normalized?.id) {
              updateTask(normalized.id, normalized)
            } else if (normalized) {
              addTask(normalized)
            }
          }
          break
          
        case 'team_updated':
          // 团队状态更新
          updateTeam(data.data.id, data.data)
          break
          
        case 'stats':
          // 统计信息更新
          setStats(data.data)
          break
          
        case 'pong':
          // 心跳响应，忽略
          break

        case 'connected':
          // 连接成功欢迎消息，忽略
          break

        default:
          console.log('未知消息类型:', data.type)
      }
    } catch (error) {
      console.error('解析 WebSocket 消息失败:', error)
    }
  }, [addMessage, addTask, updateTask, updateTeam, setTeams, setMessages, setTasks, setStats, normalizeTaskPayload])

  // 建立 WebSocket 连接
  const connect = useCallback(() => {
    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return
    }

    const wsUrl = 'ws://localhost:3002'
    const ws = new WebSocket(wsUrl)
    wsRef.current = ws

    ws.onopen = () => {
      console.log('WebSocket 已连接')
      setWsConnected(true)
      setWsError(null)
      
      // 发送初始化请求
      ws.send(JSON.stringify({ type: 'init' }))
    }

    ws.onmessage = handleMessage

    ws.onclose = (event) => {
      console.log('WebSocket 已断开:', event.code, event.reason)
      setWsConnected(false)
      wsRef.current = null
      
      if (shouldReconnectRef.current) {
        // 5 秒后尝试重连
        reconnectTimeoutRef.current = setTimeout(() => {
          console.log('尝试重新连接 WebSocket...')
          connect()
        }, 5000)
      }
    }

    ws.onerror = (error) => {
      console.error('WebSocket 错误:', error)
      setWsError('连接失败，正在重试...')
    }
  }, [handleMessage, setWsConnected, setWsError])

  // 发送消息
  const send = useCallback((type, data = {}) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type, ...data }))
    }
  }, [])

  // 组件挂载时建立连接
  useEffect(() => {
    shouldReconnectRef.current = true
    connect()

    // 清理函数
    return () => {
      shouldReconnectRef.current = false
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current)
      }
      if (wsRef.current) {
        wsRef.current.close()
        wsRef.current = null
      }
    }
  }, [connect])

  // 心跳保活
  useEffect(() => {
    const heartbeat = setInterval(() => {
      send('ping')
    }, 30000) // 每 30 秒发送心跳

    return () => clearInterval(heartbeat)
  }, [send])

  return {
    send,
    isConnected: useStore.getState().wsConnected,
  }
}

export default useWebSocket
