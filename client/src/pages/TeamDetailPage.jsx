import { useEffect, useState, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeftIcon } from '@heroicons/react/24/outline'
import useStore from '../store/useStore'
import TeamHeader from '../components/TeamHeader'
import MessageFlowChart from '../components/MessageFlowChart'
import MessageTimeline from '../components/MessageTimeline'

/**
 * 团队详情页
 * 展示团队信息、Mermaid 消息流转序列图和时间线消息列表
 */
const TeamDetailPage = () => {
  const { teamId } = useParams()
  const navigate = useNavigate()
  const teams = useStore(state => state.teams)
  const messages = useStore(state => state.messages)

  // 团队详情（优先从 store 获取，否则请求 API）
  const [teamDetail, setTeamDetail] = useState(null)
  // 团队消息列表
  const [teamMessages, setTeamMessages] = useState([])
  const [loading, setLoading] = useState(true)

  // 从 store 中查找团队
  const storeTeam = useMemo(
    () => teams.find(t => t.id === teamId),
    [teams, teamId]
  )

  // 从 store 中筛选该团队的消息
  const storeMessages = useMemo(
    () => messages.filter(m => m.team_id === teamId),
    [messages, teamId]
  )

  // 加载团队详情和消息
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true)
      try {
        // 获取团队详情
        let team = storeTeam
        if (!team) {
          const res = await fetch(`http://localhost:3001/api/teams/${teamId}`)
          const data = await res.json()
          if (data.success) {
            team = data.data
          }
        }
        setTeamDetail(team)

        // 获取团队消息
        if (storeMessages.length > 0) {
          setTeamMessages(storeMessages)
        } else {
          const msgRes = await fetch(
            `http://localhost:3001/api/messages?teamId=${encodeURIComponent(teamId)}&limit=500`
          )
          const msgData = await msgRes.json()
          if (msgData.success) {
            setTeamMessages(msgData.data)
          }
        }
      } catch (err) {
        console.error('[TeamDetail] 加载数据失败:', err)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [teamId, storeTeam, storeMessages])

  // 当 store 中的消息更新时，同步更新该团队的消息
  useEffect(() => {
    if (storeMessages.length > 0) {
      setTeamMessages(storeMessages)
    }
  }, [storeMessages])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-slate-400">加载中...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 返回按钮 */}
      <button
        onClick={() => navigate('/teams')}
        className="flex items-center space-x-2 text-slate-400 hover:text-white transition-colors"
      >
        <ArrowLeftIcon className="w-4 h-4" />
        <span>返回团队列表</span>
      </button>

      {/* 团队信息头部 */}
      {teamDetail && (
        <TeamHeader
          team={teamDetail}
          messageCount={teamDetail.message_count || teamMessages.length}
          taskCount={teamDetail.task_count || 0}
        />
      )}

      {/* Mermaid 消息流转序列图 */}
      <MessageFlowChart messages={teamMessages} />

      {/* 时间线消息列表 */}
      <MessageTimeline messages={teamMessages} />
    </div>
  )
}

export default TeamDetailPage
