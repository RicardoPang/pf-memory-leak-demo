import { useState, useEffect, useRef } from 'react'

/**
 * 📊 实时内存监控组件
 * 显示实时内存使用情况、趋势图表和泄漏告警
 */
function MemoryMonitor({ memoryStats }) {
  const [isVisible, setIsVisible] = useState(true)    // 显示/隐藏监控器
  const [history, setHistory] = useState([])          // 历史内存数据
  const [alerts, setAlerts] = useState([])            // 内存告警信息
  const canvasRef = useRef(null)                      // Canvas图表引用

  // 更新内存历史数据
  useEffect(() => {
    if (memoryStats.used > 0) {
      setHistory(prev => {
        const newHistory = [...prev, memoryStats].slice(-50) // 保持最近50个数据点
        return newHistory
      })
    }
  }, [memoryStats])

  // 数据更新时重绘图表和检查告警
  useEffect(() => {
    drawChart()        // 绘制内存趋势图
    checkForAlerts()   // 检查内存泄漏告警
  }, [history])

  // 绘制内存使用趋势图表
  const drawChart = () => {
    const canvas = canvasRef.current
    if (!canvas || history.length < 2) return

    const ctx = canvas.getContext('2d')
    const { width, height } = canvas

    // 清空画布
    ctx.clearRect(0, 0, width, height)

    // 设置绘图样式
    ctx.strokeStyle = '#646cff'                     // 线条颜色
    ctx.lineWidth = 2                              // 线条宽度
    ctx.fillStyle = 'rgba(100, 108, 255, 0.1)'     // 填充颜色

    // 计算缩放比例
    const maxMemory = Math.max(...history.map(h => h.used))
    const minMemory = Math.min(...history.map(h => h.used))
    const range = maxMemory - minMemory || 1

    // 绘制内存使用线条
    ctx.beginPath()
    history.forEach((point, index) => {
      const x = (index / (history.length - 1)) * width
      const y = height - ((point.used - minMemory) / range) * height
      
      if (index === 0) {
        ctx.moveTo(x, y)  // 移动到起点
      } else {
        ctx.lineTo(x, y)  // 绘制线条到当前点
      }
    })
    ctx.stroke()

    // 填充曲线下方区域
    ctx.lineTo(width, height)
    ctx.lineTo(0, height)
    ctx.closePath()
    ctx.fill()

    // 绘制网格线
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)'
    ctx.lineWidth = 1
    for (let i = 0; i <= 4; i++) {
      const y = (i / 4) * height
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(width, y)
      ctx.stroke()
    }
  }

  // 检查内存泄漏告警
  const checkForAlerts = () => {
    if (history.length < 10) return

    const recent = history.slice(-10)  // 最近10次测量
    const growth = recent[recent.length - 1].used - recent[0].used
    const growthRate = growth / (recent[0].used || 1)

    const newAlerts = []

    // 内存增长告警
    if (growthRate > 0.1) { // 10%增长
      newAlerts.push({
        type: 'warning',
        message: `内存在过10次测量中增长了 ${(growthRate * 100).toFixed(1)}%`
      })
    }

    // 高内存使用告警
    if (memoryStats.used > memoryStats.limit * 0.8) {
      newAlerts.push({
        type: 'error',
        message: '检测到高内存使用（>限制的80%）'
      })
    }

    // 快速增长告警
    if (growthRate > 0.05 && history.length > 5) {
      const veryRecent = history.slice(-5)  // 最近5次测量
      const rapidGrowth = veryRecent[veryRecent.length - 1].used - veryRecent[0].used
      if (rapidGrowth > 0) {
        newAlerts.push({
          type: 'error',
          message: '检测到快速内存增长 - 可能存在泄漏！'
        })
      }
    }

    setAlerts(newAlerts)
  }

  // 格式化字节数显示
  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  // 计算内存使用百分比
  const getMemoryUsagePercentage = () => {
    if (!memoryStats.limit || memoryStats.limit === 0) return 0
    return (memoryStats.used / memoryStats.limit) * 100
  }

  // 折叠状态显示
  if (!isVisible) {
    return (
      <div 
        className="memory-monitor collapsed"
        onClick={() => setIsVisible(true)}
        style={{ 
          position: 'fixed', 
          top: '10px', 
          right: '10px', 
          background: 'rgba(0,0,0,0.7)', 
          color: 'white', 
          padding: '5px 10px', 
          borderRadius: '5px', 
          cursor: 'pointer',
          zIndex: 1000 
        }}
      >
        📊 内存监控器
      </div>
    )
  }

  return (
    <div 
      className="memory-monitor"
      style={{
        position: 'fixed',
        top: '10px',
        right: '10px',
        background: 'rgba(0, 0, 0, 0.9)',
        color: 'white',
        padding: '15px',
        borderRadius: '8px',
        fontSize: '12px',
        fontFamily: 'monospace',
        zIndex: 1000,
        minWidth: '250px',
        maxWidth: '300px',
        border: '1px solid #333'
      }}
    >
      {/* 监控器标题栏 */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h4 style={{ margin: '0 0 10px 0', color: '#4CAF50' }}>📊 内存监控器</h4>
        <button 
          onClick={() => setIsVisible(false)}
          title="隐藏监控器"
          style={{ 
            background: 'none', 
            border: 'none', 
            color: 'white', 
            cursor: 'pointer',
            padding: '0',
            fontSize: '16px'
          }}
        >
          ×
        </button>
      </div>

      {memoryStats.used > 0 ? (
        <>
          {/* 内存数据显示 */}
          <div className="metric">
            <span>堆使用量:</span>
            <span>{formatBytes(memoryStats.used)}</span>
          </div>
          <div className="metric">
            <span>堆总大小:</span>
            <span>{formatBytes(memoryStats.total)}</span>
          </div>
          <div className="metric">
            <span>堆限制:</span>
            <span>{formatBytes(memoryStats.limit)}</span>
          </div>
          <div className="metric">
            <span>使用率:</span>
            <span className={getMemoryUsagePercentage() > 80 ? 'error' : getMemoryUsagePercentage() > 60 ? 'warning' : ''}>
              {getMemoryUsagePercentage().toFixed(1)}%
            </span>
          </div>

          {/* 内存使用趋势图 */}
          <div style={{ marginTop: '10px' }}>
            <canvas 
              ref={canvasRef}
              width={220}
              height={60}
              style={{ 
                width: '100%', 
                height: '60px',
                background: 'rgba(255,255,255,0.1)',
                borderRadius: '4px'
              }}
            />
          </div>

          {/* 告警信息 */}
          {alerts.length > 0 && (
            <div style={{ marginTop: '10px' }}>
              {alerts.map((alert, index) => (
                <div 
                  key={index}
                  style={{
                    padding: '5px',
                    borderRadius: '3px',
                    margin: '3px 0',
                    fontSize: '11px',
                    background: alert.type === 'error' ? '#f44336' : '#ff9800',
                    color: 'white'
                  }}
                >
                  {alert.type === 'error' ? '🚨' : '⚠️'} {alert.message}
                </div>
              ))}
            </div>
          )}

          {/* 控制按钮 */}
          <div style={{ marginTop: '10px', display: 'flex', gap: '5px' }}>
            <button 
              onClick={() => window.forceGC && window.forceGC()}
              title="强制执行垃圾回收"
              style={{
                padding: '4px 8px',
                fontSize: '10px',
                background: '#2ed573',
                border: 'none',
                borderRadius: '3px',
                color: 'white',
                cursor: 'pointer'
              }}
            >
              🗑️ 强制GC
            </button>
            <button 
              onClick={() => setHistory([])}
              title="清空历史数据"
              style={{
                padding: '4px 8px',
                fontSize: '10px',
                background: '#ff6b6b',
                border: 'none',
                borderRadius: '3px',
                color: 'white',
                cursor: 'pointer'
              }}
            >
              🔄 清空
            </button>
          </div>
        </>
      ) : (
        <div style={{ textAlign: 'center', color: '#888' }}>
          <div className="loading" style={{ margin: '10px auto' }}></div>
          <div>等待内存数据...</div>
          <div style={{ fontSize: '10px', marginTop: '5px' }}>
            (需要使用带 --enable-memory-info 参数的Chrome)
          </div>
        </div>
      )}
    </div>
  )
}

export default MemoryMonitor