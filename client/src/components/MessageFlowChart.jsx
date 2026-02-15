import { useEffect, useRef, useState, useCallback } from 'react'
import mermaid from 'mermaid'
import { buildMermaidMessageMeta, generateMermaidSequenceDiagram, getMermaidThemeConfig } from '../utils/mermaidGenerator'
import {
  MagnifyingGlassPlusIcon,
  MagnifyingGlassMinusIcon,
  ArrowPathIcon,
  CodeBracketIcon,
} from '@heroicons/react/24/outline'

// 注入 Mermaid tooltip 样式
const tooltipStyle = `
  .mermaid-tooltip {
    position: absolute;
    background: #1e293b !important;
    border: 1px solid #475569 !important;
    border-radius: 6px;
    padding: 8px 12px;
    color: #e2e8f0 !important;
    font-size: 12px;
    max-width: 400px;
    word-wrap: break-word;
    z-index: 1000;
    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.2s;
  }
  .message:hover .tooltip-content {
    opacity: 1;
  }
`

/**
 * Mermaid 序列图渲染组件
 * 支持缩放控制和查看 Mermaid 源码
 */
const MessageFlowChart = ({ messages }) => {
  const containerRef = useRef(null)
  const messageMetaRef = useRef([])
  const [scale, setScale] = useState(1)
  const [showSource, setShowSource] = useState(false)
  const [mermaidCode, setMermaidCode] = useState('')
  const [renderError, setRenderError] = useState(null)
  const [hoveredMsg, setHoveredMsg] = useState(null)

  // 初始化 Mermaid 配置
  useEffect(() => {
    const config = getMermaidThemeConfig()
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'loose',
      ...config,
    })
  }, [])

  // 当消息变化时重新渲染序列图
  useEffect(() => {
    const renderDiagram = async () => {
      if (!containerRef.current) return

      // 按时间正序排列
      const sorted = [...messages].sort(
        (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
      )
      const code = generateMermaidSequenceDiagram(sorted)
      messageMetaRef.current = buildMermaidMessageMeta(sorted)
      setMermaidCode(code)
      setRenderError(null)

      try {
        // 使用唯一 ID 避免缓存冲突
        const id = `mermaid-seq-${Date.now()}`
        const { svg } = await mermaid.render(id, code)
        if (containerRef.current) {
          containerRef.current.innerHTML = svg

          // 让 SVG 自适应容器宽度
          const svgEl = containerRef.current.querySelector('svg')
          if (svgEl) {
            svgEl.style.maxWidth = '100%'
            svgEl.style.height = 'auto'
          }

          // 为消息箭头添加 hover 事件监听
          const messageGroups = containerRef.current.querySelectorAll('.message')
          messageGroups.forEach((group, index) => {
            group.style.cursor = 'pointer'
            group.style.transition = 'opacity 0.2s'

            group.addEventListener('mouseenter', (e) => {
              const labelText = group.querySelector('.messageText')
              const meta = messageMetaRef.current[index]
              const fullText = meta?.fullDescription || labelText?.textContent
              if (fullText) {
                setHoveredMsg({
                  text: fullText,
                  x: e.clientX + 10,
                  y: e.clientY + 10,
                })
              }
            })

            group.addEventListener('mousemove', (e) => {
              if (hoveredMsg) {
                setHoveredMsg(prev => prev ? { ...prev, x: e.clientX + 10, y: e.clientY + 10 } : null)
              }
            })

            group.addEventListener('mouseleave', () => {
              setHoveredMsg(null)
            })
          })
        }
      } catch (err) {
        console.error('[Mermaid] 渲染失败:', err)
        setRenderError(err.message || '渲染失败')
      }
    }

    renderDiagram()
  }, [messages])

  // 缩放控制
  const zoomIn = useCallback(() => setScale(s => Math.min(s + 0.2, 3)), [])
  const zoomOut = useCallback(() => setScale(s => Math.max(s - 0.2, 0.3)), [])
  const zoomReset = useCallback(() => setScale(1), [])

  return (
    <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-5 relative">
      <h2 className="text-lg font-semibold text-white mb-4">消息流转序列图</h2>

      {/* Hover 提示框 */}
      {hoveredMsg && (
        <div
          className="fixed z-50 bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 shadow-xl max-w-md"
          style={{
            left: hoveredMsg.x,
            top: hoveredMsg.y,
            pointerEvents: 'none',
          }}
        >
          <p className="text-slate-200 text-sm whitespace-pre-wrap">{hoveredMsg.text}</p>
        </div>
      )}

      {/* 序列图容器 */}
      <div className="bg-slate-900/50 rounded-lg p-4 overflow-auto max-h-[500px] border border-slate-700/50">
        {renderError ? (
          <div className="text-red-400 text-sm p-4">
            <p className="font-medium mb-1">序列图渲染失败</p>
            <p className="text-red-400/70">{renderError}</p>
          </div>
        ) : (
          <div
            ref={containerRef}
            style={{ transform: `scale(${scale})`, transformOrigin: 'top left' }}
            className="transition-transform duration-200"
          />
        )}
      </div>

      {/* 控制栏 */}
      <div className="flex items-center justify-between mt-3">
        <div className="flex items-center space-x-2">
          <button
            onClick={zoomOut}
            className="p-1.5 bg-slate-700 hover:bg-slate-600 rounded text-slate-300 transition-colors"
            title="缩小"
          >
            <MagnifyingGlassMinusIcon className="w-4 h-4" />
          </button>
          <button
            onClick={zoomReset}
            className="p-1.5 bg-slate-700 hover:bg-slate-600 rounded text-slate-300 transition-colors"
            title="重置"
          >
            <ArrowPathIcon className="w-4 h-4" />
          </button>
          <button
            onClick={zoomIn}
            className="p-1.5 bg-slate-700 hover:bg-slate-600 rounded text-slate-300 transition-colors"
            title="放大"
          >
            <MagnifyingGlassPlusIcon className="w-4 h-4" />
          </button>
          <span className="text-slate-500 text-xs ml-2">{Math.round(scale * 100)}%</span>
        </div>

        <button
          onClick={() => setShowSource(!showSource)}
          className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-700 hover:bg-slate-600 rounded text-slate-300 text-sm transition-colors"
        >
          <CodeBracketIcon className="w-4 h-4" />
          <span>{showSource ? '隐藏源码' : '查看 Mermaid 源码'}</span>
        </button>
      </div>

      {/* Mermaid 源码展示 */}
      {showSource && (
        <pre className="mt-3 bg-slate-900 border border-slate-700 rounded-lg p-4 text-sm text-slate-300 overflow-auto max-h-[300px] font-mono">
          {mermaidCode}
        </pre>
      )}
    </div>
  )
}

export default MessageFlowChart
