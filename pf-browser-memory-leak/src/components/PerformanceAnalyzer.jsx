import { useState, useEffect, useRef } from 'react'

function PerformanceAnalyzer() {
  const [isRecording, setIsRecording] = useState(false)
  const [performanceData, setPerformanceData] = useState(null)
  const [memoryTimeline, setMemoryTimeline] = useState([])
  const [gcEvents, setGcEvents] = useState([])
  const [analysisResults, setAnalysisResults] = useState(null)
  const canvasRef = useRef(null)
  const recordingStartTime = useRef(null)

  useEffect(() => {
    if (isRecording) {
      startPerformanceRecording()
    } else {
      stopPerformanceRecording()
    }
  }, [isRecording])

  useEffect(() => {
    drawMemoryChart()
  }, [memoryTimeline])

  const startPerformanceRecording = () => {
    recordingStartTime.current = performance.now()
    setMemoryTimeline([])
    setGcEvents([])
    setPerformanceData(null)
    setAnalysisResults(null)

    // Mark the start of recording
    if (performance.mark) {
      performance.mark('recording-start')
    }

    // Start memory monitoring
    const memoryInterval = setInterval(() => {
      if (performance.memory) {
        const memoryInfo = {
          timestamp: performance.now() - recordingStartTime.current,
          usedJSHeapSize: performance.memory.usedJSHeapSize,
          totalJSHeapSize: performance.memory.totalJSHeapSize,
          jsHeapSizeLimit: performance.memory.jsHeapSizeLimit
        }
        
        setMemoryTimeline(prev => [...prev, memoryInfo])
      }
    }, 100) // Sample every 100ms

    // Store interval for cleanup
    window.recordingInterval = memoryInterval

    console.log('🎬 Started performance recording')
  }

  const stopPerformanceRecording = () => {
    if (window.recordingInterval) {
      clearInterval(window.recordingInterval)
    }

    if (performance.mark && recordingStartTime.current) {
      performance.mark('recording-end')
      
      try {
        performance.measure('recording-duration', 'recording-start', 'recording-end')
        
        // Get performance entries
        const entries = performance.getEntriesByType('measure')
        const navigationEntries = performance.getEntriesByType('navigation')
        const resourceEntries = performance.getEntriesByType('resource')
        const paintEntries = performance.getEntriesByType('paint')

        const data = {
          measures: entries,
          navigation: navigationEntries,
          resources: resourceEntries.slice(-20), // Last 20 resources
          paint: paintEntries,
          timeline: memoryTimeline
        }

        setPerformanceData(data)
        analyzePerformanceData(data)
        
      } catch (error) {
        console.warn('Performance API error:', error)
      }
    }

    console.log('🛑 Stopped performance recording')
  }

  const analyzePerformanceData = (data) => {
    const analysis = {
      memoryAnalysis: analyzeMemoryUsage(data.timeline),
      performanceIssues: [],
      recommendations: [],
      score: 100
    }

    // Memory analysis
    if (analysis.memoryAnalysis.trend === 'increasing') {
      analysis.performanceIssues.push({
        type: 'memory',
        severity: 'warning',
        message: `Memory usage increased by ${analysis.memoryAnalysis.growthPercentage.toFixed(1)}%`
      })
      analysis.recommendations.push('Investigate memory leaks in active components')
      analysis.score -= 20
    }

    if (analysis.memoryAnalysis.peak > 100 * 1024 * 1024) { // 100MB
      analysis.performanceIssues.push({
        type: 'memory',
        severity: 'error',
        message: `High memory usage detected (${Math.round(analysis.memoryAnalysis.peak / 1024 / 1024)}MB)`
      })
      analysis.recommendations.push('Optimize memory-intensive operations')
      analysis.score -= 30
    }

    // Resource analysis
    if (data.resources && data.resources.length > 15) {
      analysis.performanceIssues.push({
        type: 'resources',
        severity: 'warning',
        message: `High number of resource requests (${data.resources.length})`
      })
      analysis.recommendations.push('Bundle resources or implement lazy loading')
      analysis.score -= 10
    }

    // Paint analysis
    if (data.paint) {
      const fcp = data.paint.find(p => p.name === 'first-contentful-paint')
      const lcp = data.paint.find(p => p.name === 'largest-contentful-paint')
      
      if (fcp && fcp.startTime > 2000) { // 2 seconds
        analysis.performanceIssues.push({
          type: 'paint',
          severity: 'warning',
          message: `Slow first contentful paint (${fcp.startTime.toFixed(0)}ms)`
        })
        analysis.recommendations.push('Optimize initial rendering performance')
        analysis.score -= 15
      }
    }

    // GC pressure analysis
    const gcPressure = estimateGCPressure(data.timeline)
    if (gcPressure > 0.1) { // 10% of time in GC
      analysis.performanceIssues.push({
        type: 'gc',
        severity: 'warning',
        message: `High garbage collection pressure detected`
      })
      analysis.recommendations.push('Reduce object allocations and improve object reuse')
      analysis.score -= 25
    }

    setAnalysisResults(analysis)
  }

  const analyzeMemoryUsage = (timeline) => {
    if (timeline.length < 2) {
      return { trend: 'insufficient_data', growthPercentage: 0, peak: 0 }
    }

    const first = timeline[0]
    const last = timeline[timeline.length - 1]
    const peak = Math.max(...timeline.map(t => t.usedJSHeapSize))
    
    const growthPercentage = ((last.usedJSHeapSize - first.usedJSHeapSize) / first.usedJSHeapSize) * 100
    
    return {
      trend: growthPercentage > 5 ? 'increasing' : growthPercentage < -5 ? 'decreasing' : 'stable',
      growthPercentage,
      peak,
      average: timeline.reduce((sum, t) => sum + t.usedJSHeapSize, 0) / timeline.length
    }
  }

  const estimateGCPressure = (timeline) => {
    if (timeline.length < 10) return 0
    
    // Look for sudden drops in heap usage (indicates GC)
    let gcEvents = 0
    for (let i = 1; i < timeline.length; i++) {
      const drop = timeline[i - 1].usedJSHeapSize - timeline[i].usedJSHeapSize
      const dropPercentage = drop / timeline[i - 1].usedJSHeapSize
      
      if (dropPercentage > 0.05) { // 5% drop indicates possible GC
        gcEvents++
      }
    }
    
    return gcEvents / timeline.length
  }

  const drawMemoryChart = () => {
    const canvas = canvasRef.current
    if (!canvas || memoryTimeline.length < 2) return

    const ctx = canvas.getContext('2d')
    const { width, height } = canvas

    // Clear canvas
    ctx.clearRect(0, 0, width, height)

    // Calculate scales
    const maxMemory = Math.max(...memoryTimeline.map(m => m.usedJSHeapSize))
    const minMemory = Math.min(...memoryTimeline.map(m => m.usedJSHeapSize))
    const range = maxMemory - minMemory || 1
    const timeRange = memoryTimeline[memoryTimeline.length - 1].timestamp - memoryTimeline[0].timestamp

    // Draw grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)'
    ctx.lineWidth = 1
    for (let i = 0; i <= 4; i++) {
      const y = (i / 4) * height
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(width, y)
      ctx.stroke()
    }

    // Draw memory usage line
    ctx.strokeStyle = '#646cff'
    ctx.lineWidth = 2
    ctx.beginPath()

    memoryTimeline.forEach((point, index) => {
      const x = ((point.timestamp - memoryTimeline[0].timestamp) / timeRange) * width
      const y = height - ((point.usedJSHeapSize - minMemory) / range) * height
      
      if (index === 0) {
        ctx.moveTo(x, y)
      } else {
        ctx.lineTo(x, y)
      }
    })
    ctx.stroke()

    // Draw heap limit line
    if (memoryTimeline[0].jsHeapSizeLimit) {
      const limitY = height - ((memoryTimeline[0].jsHeapSizeLimit - minMemory) / range) * height
      ctx.strokeStyle = 'rgba(255, 99, 99, 0.5)'
      ctx.lineWidth = 1
      ctx.setLineDash([5, 5])
      ctx.beginPath()
      ctx.moveTo(0, limitY)
      ctx.lineTo(width, limitY)
      ctx.stroke()
      ctx.setLineDash([])
    }

    // Add labels
    ctx.fillStyle = 'white'
    ctx.font = '12px monospace'
    ctx.fillText(`Max: ${Math.round(maxMemory / 1024 / 1024)}MB`, 10, 20)
    ctx.fillText(`Min: ${Math.round(minMemory / 1024 / 1024)}MB`, 10, height - 10)
  }

  const triggerMemoryStress = () => {
    console.log('🔥 Triggering memory stress test...')
    
    const stressData = []
    for (let i = 0; i < 100; i++) {
      stressData.push({
        id: i,
        data: new Array(10000).fill(`stress-data-${i}`),
        timestamp: Date.now()
      })
    }
    
    // Keep reference to prevent immediate GC
    window.stressTestData = stressData
    
    setTimeout(() => {
      delete window.stressTestData
      console.log('🧹 Memory stress test data cleaned up')
    }, 5000)
  }

  const generateHeapSnapshot = () => {
    if (window.gc) {
      window.gc()
      console.log('🗑️ Forced garbage collection before snapshot')
    }
    
    console.log('📸 To generate heap snapshot:')
    console.log('1. Open Chrome DevTools')
    console.log('2. Go to Memory tab')
    console.log('3. Select "Heap snapshot"')
    console.log('4. Click "Take snapshot"')
  }

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  return (
    <div className="performance-analyzer">
      <div className="analyzer-header">
        <h2>📊 Performance Analyzer</h2>
        <p>Monitor browser performance and memory usage patterns</p>
      </div>

      <div className="recording-controls">
        <button 
          className={isRecording ? 'danger' : 'success'}
          onClick={() => setIsRecording(!isRecording)}
        >
          {isRecording ? '⏹️ Stop Recording' : '🎬 Start Recording'}
        </button>
        
        <button 
          className="warning"
          onClick={triggerMemoryStress}
          disabled={!isRecording}
        >
          🔥 Memory Stress Test
        </button>
        
        <button 
          className="info"
          onClick={generateHeapSnapshot}
        >
          📸 Heap Snapshot
        </button>
      </div>

      {isRecording && (
        <div className="recording-status">
          <div className="recording-indicator">
            <span className="recording-dot"></span>
            Recording Performance Data...
          </div>
          <div className="live-stats">
            <span>Timeline Points: {memoryTimeline.length}</span>
            <span>Duration: {memoryTimeline.length > 0 ? Math.round(memoryTimeline[memoryTimeline.length - 1].timestamp / 1000) : 0}s</span>
          </div>
        </div>
      )}

      <div className="memory-chart-container">
        <h3>Memory Usage Timeline</h3>
        <canvas 
          ref={canvasRef}
          width={800}
          height={300}
          style={{ 
            width: '100%', 
            maxWidth: '800px', 
            height: '300px',
            background: '#1a1a1a',
            borderRadius: '8px'
          }}
        />
      </div>

      {analysisResults && (
        <div className="analysis-results">
          <h3>🔍 Performance Analysis</h3>
          
          <div className="performance-score">
            <div className={`score-circle ${analysisResults.score >= 80 ? 'good' : analysisResults.score >= 60 ? 'warning' : 'poor'}`}>
              {analysisResults.score}
            </div>
            <span>Performance Score</span>
          </div>

          {analysisResults.memoryAnalysis && (
            <div className="memory-analysis">
              <h4>Memory Analysis</h4>
              <div className="analysis-grid">
                <div className="analysis-item">
                  <span>Trend:</span>
                  <span className={analysisResults.memoryAnalysis.trend === 'increasing' ? 'warning' : 'success'}>
                    {analysisResults.memoryAnalysis.trend}
                  </span>
                </div>
                <div className="analysis-item">
                  <span>Growth:</span>
                  <span>{analysisResults.memoryAnalysis.growthPercentage.toFixed(1)}%</span>
                </div>
                <div className="analysis-item">
                  <span>Peak Usage:</span>
                  <span>{formatBytes(analysisResults.memoryAnalysis.peak)}</span>
                </div>
              </div>
            </div>
          )}

          {analysisResults.performanceIssues.length > 0 && (
            <div className="performance-issues">
              <h4>⚠️ Issues Found</h4>
              {analysisResults.performanceIssues.map((issue, index) => (
                <div key={index} className={`issue issue-${issue.severity}`}>
                  <span className="issue-type">{issue.type.toUpperCase()}</span>
                  <span className="issue-message">{issue.message}</span>
                </div>
              ))}
            </div>
          )}

          {analysisResults.recommendations.length > 0 && (
            <div className="recommendations">
              <h4>💡 Recommendations</h4>
              <ul>
                {analysisResults.recommendations.map((rec, index) => (
                  <li key={index}>{rec}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {performanceData && (
        <div className="performance-data">
          <h3>📈 Detailed Performance Data</h3>
          
          {performanceData.paint && performanceData.paint.length > 0 && (
            <div className="paint-metrics">
              <h4>Paint Metrics</h4>
              <div className="metrics-grid">
                {performanceData.paint.map((paint, index) => (
                  <div key={index} className="metric">
                    <span>{paint.name}:</span>
                    <span>{paint.startTime.toFixed(2)}ms</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {performanceData.resources && (
            <div className="resource-metrics">
              <h4>Recent Resources ({performanceData.resources.length})</h4>
              <div className="resource-list">
                {performanceData.resources.slice(-5).map((resource, index) => (
                  <div key={index} className="resource-item">
                    <span className="resource-name">{resource.name.split('/').pop()}</span>
                    <span className="resource-duration">{Math.round(resource.duration)}ms</span>
                    <span className="resource-size">{resource.transferSize ? formatBytes(resource.transferSize) : 'N/A'}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="analyzer-tips">
        <h3>💡 Performance Monitoring Tips</h3>
        <div className="tips-grid">
          <div className="tip">
            <h4>🔍 Chrome DevTools</h4>
            <p>Use Performance tab to record detailed performance profiles with call stacks and memory allocations</p>
          </div>
          <div className="tip">
            <h4>📊 Memory Tab</h4>
            <p>Take heap snapshots before and after operations to identify memory leaks</p>
          </div>
          <div className="tip">
            <h4>⏱️ User Timing API</h4>
            <p>Use performance.mark() and performance.measure() to track custom metrics</p>
          </div>
          <div className="tip">
            <h4>🎯 Core Web Vitals</h4>
            <p>Monitor LCP, FID, and CLS metrics for real user experience</p>
          </div>
        </div>
      </div>

      <style jsx>{`
        .recording-dot {
          display: inline-block;
          width: 8px;
          height: 8px;
          background: #ff6b6b;
          border-radius: 50%;
          margin-right: 8px;
          animation: pulse 1.5s infinite;
        }

        @keyframes pulse {
          0% { opacity: 1; }
          50% { opacity: 0.5; }
          100% { opacity: 1; }
        }

        .score-circle {
          width: 80px;
          height: 80px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 24px;
          font-weight: bold;
          margin-right: 1rem;
        }

        .score-circle.good { background: #2ed573; }
        .score-circle.warning { background: #ffa502; }
        .score-circle.poor { background: #ff6b6b; }

        .issue-error { border-left: 3px solid #ff6b6b; }
        .issue-warning { border-left: 3px solid #ffa502; }
      `}</style>
    </div>
  )
}

export default PerformanceAnalyzer