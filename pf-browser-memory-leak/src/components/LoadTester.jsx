import { useState, useRef, useCallback } from 'react'

function LoadTester() {
  const [testConfig, setTestConfig] = useState({
    testType: 'component_stress',
    duration: 30, // seconds
    intensity: 'medium',
    concurrent: 5
  })

  const [isRunning, setIsRunning] = useState(false)
  const [testResults, setTestResults] = useState(null)
  const [liveStats, setLiveStats] = useState({
    iterations: 0,
    memoryDelta: 0,
    errors: 0,
    startMemory: 0
  })

  const testRefs = useRef({
    intervals: [],
    components: [],
    startTime: 0,
    initialMemory: 0
  })

  // Component stress test
  const runComponentStressTest = useCallback(() => {
    const intensity = {
      low: { count: 10, interval: 1000 },
      medium: { count: 50, interval: 500 },
      high: { count: 100, interval: 200 },
      extreme: { count: 200, interval: 100 }
    }

    const config = intensity[testConfig.intensity]
    
    const stressInterval = setInterval(() => {
      try {
        // Create many React-like components in memory
        for (let i = 0; i < config.count; i++) {
          const component = {
            id: Math.random(),
            state: {
              data: new Array(1000).fill('component-data-' + i),
              props: {
                nested: new Array(500).fill('nested-prop-' + i)
              }
            },
            refs: {
              current: new Array(200).fill('ref-data-' + i)
            },
            hooks: {
              useState: [new Array(100).fill('state-' + i)],
              useEffect: [() => new Array(100).fill('effect-' + i)]
            }
          }
          
          testRefs.current.components.push(component)
        }
        
        setLiveStats(prev => ({
          ...prev,
          iterations: prev.iterations + 1,
          memoryDelta: performance.memory ? 
            performance.memory.usedJSHeapSize - prev.startMemory : 0
        }))
        
      } catch (error) {
        setLiveStats(prev => ({ ...prev, errors: prev.errors + 1 }))
        console.error('Component stress test error:', error)
      }
    }, config.interval)

    testRefs.current.intervals.push(stressInterval)
  }, [testConfig.intensity])

  // Memory allocation test
  const runMemoryAllocationTest = useCallback(() => {
    const intensity = {
      low: { size: 1000, interval: 800 },
      medium: { size: 5000, interval: 400 },
      high: { size: 10000, interval: 200 },
      extreme: { size: 20000, interval: 100 }
    }

    const config = intensity[testConfig.intensity]
    
    const allocationInterval = setInterval(() => {
      try {
        // Create various types of memory allocations
        const allocations = []
        
        // Large arrays
        for (let i = 0; i < 10; i++) {
          allocations.push(new Array(config.size).fill(`array-${i}-${Date.now()}`))
        }
        
        // Complex objects
        for (let i = 0; i < 5; i++) {
          allocations.push({
            id: i,
            data: new Array(config.size / 2).fill(`object-${i}`),
            metadata: {
              timestamp: Date.now(),
              nested: new Array(config.size / 4).fill(`nested-${i}`)
            }
          })
        }
        
        // Typed arrays
        allocations.push(new Uint32Array(config.size))
        allocations.push(new Float64Array(config.size))
        
        testRefs.current.components.push(...allocations)
        
        setLiveStats(prev => ({
          ...prev,
          iterations: prev.iterations + 1,
          memoryDelta: performance.memory ? 
            performance.memory.usedJSHeapSize - prev.startMemory : 0
        }))
        
      } catch (error) {
        setLiveStats(prev => ({ ...prev, errors: prev.errors + 1 }))
        console.error('Memory allocation test error:', error)
      }
    }, config.interval)

    testRefs.current.intervals.push(allocationInterval)
  }, [testConfig.intensity])

  // DOM manipulation test
  const runDomManipulationTest = useCallback(() => {
    const intensity = {
      low: { count: 5, interval: 1000 },
      medium: { count: 15, interval: 500 },
      high: { count: 30, interval: 300 },
      extreme: { count: 50, interval: 150 }
    }

    const config = intensity[testConfig.intensity]
    
    const domInterval = setInterval(() => {
      try {
        for (let i = 0; i < config.count; i++) {
          // Create DOM elements
          const div = document.createElement('div')
          div.className = 'load-test-element'
          div.innerHTML = `<p>Load test element ${i}</p><span>Data: ${new Array(100).fill('dom-data').join('')}</span>`
          
          // Add large data properties
          div.testData = new Array(1000).fill('element-data-' + i)
          
          // Add event listeners
          const clickHandler = () => {
            console.log('Load test element clicked', div.testData.length)
          }
          div.addEventListener('click', clickHandler)
          
          // Add to document briefly
          document.body.appendChild(div)
          
          // Remove after short delay but keep reference
          setTimeout(() => {
            if (div.parentNode) {
              div.parentNode.removeChild(div)
            }
          }, 50)
          
          // Store reference to prevent GC
          testRefs.current.components.push({ div, clickHandler })
        }
        
        setLiveStats(prev => ({
          ...prev,
          iterations: prev.iterations + 1,
          memoryDelta: performance.memory ? 
            performance.memory.usedJSHeapSize - prev.startMemory : 0
        }))
        
      } catch (error) {
        setLiveStats(prev => ({ ...prev, errors: prev.errors + 1 }))
        console.error('DOM manipulation test error:', error)
      }
    }, config.interval)

    testRefs.current.intervals.push(domInterval)
  }, [testConfig.intensity])

  // Event listener test
  const runEventListenerTest = useCallback(() => {
    const intensity = {
      low: { count: 10, interval: 1500 },
      medium: { count: 25, interval: 800 },
      high: { count: 50, interval: 400 },
      extreme: { count: 100, interval: 200 }
    }

    const config = intensity[testConfig.intensity]
    
    const eventInterval = setInterval(() => {
      try {
        for (let i = 0; i < config.count; i++) {
          const largeData = new Array(2000).fill('listener-data-' + i)
          
          const handler = (event) => {
            // Keep reference to large data
            console.log('Event fired with data size:', largeData.length)
          }
          
          // Add multiple event types
          document.addEventListener('click', handler)
          document.addEventListener('scroll', handler)
          window.addEventListener('resize', handler)
          
          testRefs.current.components.push({ handler, largeData })
        }
        
        setLiveStats(prev => ({
          ...prev,
          iterations: prev.iterations + 1,
          memoryDelta: performance.memory ? 
            performance.memory.usedJSHeapSize - prev.startMemory : 0
        }))
        
      } catch (error) {
        setLiveStats(prev => ({ ...prev, errors: prev.errors + 1 }))
        console.error('Event listener test error:', error)
      }
    }, config.interval)

    testRefs.current.intervals.push(eventInterval)
  }, [testConfig.intensity])

  // Start load test
  const startLoadTest = async () => {
    setIsRunning(true)
    setTestResults(null)
    
    // Initialize test
    testRefs.current.startTime = Date.now()
    const initialMemory = performance.memory ? performance.memory.usedJSHeapSize : 0
    testRefs.current.initialMemory = initialMemory
    
    setLiveStats({
      iterations: 0,
      memoryDelta: 0,
      errors: 0,
      startMemory: initialMemory
    })
    
    // Clear any existing tests
    testRefs.current.intervals.forEach(interval => clearInterval(interval))
    testRefs.current.intervals = []
    testRefs.current.components = []
    
    console.log(`🚀 Starting ${testConfig.testType} load test...`)
    
    // Start appropriate test
    switch (testConfig.testType) {
      case 'component_stress':
        runComponentStressTest()
        break
      case 'memory_allocation':
        runMemoryAllocationTest()
        break
      case 'dom_manipulation':
        runDomManipulationTest()
        break
      case 'event_listeners':
        runEventListenerTest()
        break
      case 'mixed_load':
        runComponentStressTest()
        runMemoryAllocationTest()
        runDomManipulationTest()
        break
    }
    
    // Stop test after duration
    setTimeout(() => {
      stopLoadTest()
    }, testConfig.duration * 1000)
  }

  // Stop load test
  const stopLoadTest = () => {
    setIsRunning(false)
    
    // Clear all intervals
    testRefs.current.intervals.forEach(interval => clearInterval(interval))
    testRefs.current.intervals = []
    
    // Calculate results
    const endTime = Date.now()
    const duration = endTime - testRefs.current.startTime
    const finalMemory = performance.memory ? performance.memory.usedJSHeapSize : 0
    const memoryIncrease = finalMemory - testRefs.current.initialMemory
    
    const results = {
      testType: testConfig.testType,
      duration: duration,
      intensity: testConfig.intensity,
      totalIterations: liveStats.iterations,
      totalErrors: liveStats.errors,
      initialMemory: testRefs.current.initialMemory,
      finalMemory: finalMemory,
      memoryIncrease: memoryIncrease,
      memoryIncreasePercentage: (memoryIncrease / testRefs.current.initialMemory) * 100,
      componentsCreated: testRefs.current.components.length,
      averageMemoryPerIteration: liveStats.iterations > 0 ? memoryIncrease / liveStats.iterations : 0,
      iterationsPerSecond: liveStats.iterations / (duration / 1000),
      errorRate: (liveStats.errors / liveStats.iterations) * 100
    }
    
    setTestResults(results)
    console.log('🏁 Load test completed:', results)
  }

  // Clean up test data
  const cleanupTestData = () => {
    // Stop any running tests
    if (isRunning) {
      stopLoadTest()
    }
    
    // Clear component references
    testRefs.current.components = []
    
    // Remove event listeners from event listener test
    const eventListeners = testRefs.current.components.filter(c => c.handler)
    eventListeners.forEach(({ handler }) => {
      document.removeEventListener('click', handler)
      document.removeEventListener('scroll', handler)
      window.removeEventListener('resize', handler)
    })
    
    // Remove DOM elements from DOM test
    const domElements = document.querySelectorAll('.load-test-element')
    domElements.forEach(element => {
      if (element.parentNode) {
        element.parentNode.removeChild(element)
      }
    })
    
    // Force garbage collection if available
    if (window.gc) {
      window.gc()
    }
    
    setLiveStats({
      iterations: 0,
      memoryDelta: 0,
      errors: 0,
      startMemory: 0
    })
    
    console.log('🧹 Test data cleaned up')
  }

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(Math.abs(bytes)) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const formatDuration = (ms) => {
    return (ms / 1000).toFixed(1) + 's'
  }

  return (
    <div className="load-tester">
      <div className="load-tester-header">
        <h2>⚡ Browser Load Tester</h2>
        <p>Stress test browser memory and performance with configurable load scenarios</p>
      </div>

      <div className="test-configuration">
        <h3>⚙️ Test Configuration</h3>
        
        <div className="config-grid">
          <div className="config-group">
            <label>Test Type:</label>
            <select 
              value={testConfig.testType} 
              onChange={(e) => setTestConfig(prev => ({ ...prev, testType: e.target.value }))}
              disabled={isRunning}
            >
              <option value="component_stress">Component Stress Test</option>
              <option value="memory_allocation">Memory Allocation Test</option>
              <option value="dom_manipulation">DOM Manipulation Test</option>
              <option value="event_listeners">Event Listener Test</option>
              <option value="mixed_load">Mixed Load Test</option>
            </select>
          </div>

          <div className="config-group">
            <label>Intensity:</label>
            <select 
              value={testConfig.intensity} 
              onChange={(e) => setTestConfig(prev => ({ ...prev, intensity: e.target.value }))}
              disabled={isRunning}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="extreme">Extreme</option>
            </select>
          </div>

          <div className="config-group">
            <label>Duration (seconds):</label>
            <input 
              type="number" 
              value={testConfig.duration}
              onChange={(e) => setTestConfig(prev => ({ ...prev, duration: parseInt(e.target.value) }))}
              min="5"
              max="300"
              disabled={isRunning}
            />
          </div>
        </div>

        <div className="test-controls">
          <button 
            className={isRunning ? 'danger' : 'success'}
            onClick={isRunning ? stopLoadTest : startLoadTest}
          >
            {isRunning ? '⏹️ Stop Test' : '▶️ Start Load Test'}
          </button>
          
          <button 
            className="warning"
            onClick={cleanupTestData}
            disabled={isRunning}
          >
            🧹 Cleanup Test Data
          </button>
        </div>
      </div>

      {isRunning && (
        <div className="live-stats">
          <h3>📊 Live Statistics</h3>
          <div className="stats-grid">
            <div className="stat-item">
              <span className="stat-label">Iterations:</span>
              <span className="stat-value">{liveStats.iterations}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Memory Delta:</span>
              <span className={`stat-value ${liveStats.memoryDelta > 50 * 1024 * 1024 ? 'warning' : ''}`}>
                {formatBytes(liveStats.memoryDelta)}
              </span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Errors:</span>
              <span className={`stat-value ${liveStats.errors > 0 ? 'error' : ''}`}>
                {liveStats.errors}
              </span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Components:</span>
              <span className="stat-value">{testRefs.current.components.length}</span>
            </div>
          </div>
        </div>
      )}

      {testResults && (
        <div className="test-results">
          <h3>📋 Test Results</h3>
          
          <div className="results-summary">
            <div className="result-card">
              <h4>📊 Performance Metrics</h4>
              <div className="metrics-grid">
                <div className="metric">
                  <span>Duration:</span>
                  <span>{formatDuration(testResults.duration)}</span>
                </div>
                <div className="metric">
                  <span>Total Iterations:</span>
                  <span>{testResults.totalIterations}</span>
                </div>
                <div className="metric">
                  <span>Iterations/sec:</span>
                  <span>{testResults.iterationsPerSecond.toFixed(2)}</span>
                </div>
                <div className="metric">
                  <span>Error Rate:</span>
                  <span className={testResults.errorRate > 5 ? 'error' : 'success'}>
                    {testResults.errorRate.toFixed(2)}%
                  </span>
                </div>
              </div>
            </div>

            <div className="result-card">
              <h4>💾 Memory Metrics</h4>
              <div className="metrics-grid">
                <div className="metric">
                  <span>Initial Memory:</span>
                  <span>{formatBytes(testResults.initialMemory)}</span>
                </div>
                <div className="metric">
                  <span>Final Memory:</span>
                  <span>{formatBytes(testResults.finalMemory)}</span>
                </div>
                <div className="metric">
                  <span>Memory Increase:</span>
                  <span className={testResults.memoryIncrease > 100 * 1024 * 1024 ? 'warning' : 'success'}>
                    {formatBytes(testResults.memoryIncrease)}
                  </span>
                </div>
                <div className="metric">
                  <span>Increase %:</span>
                  <span className={testResults.memoryIncreasePercentage > 50 ? 'warning' : 'success'}>
                    {testResults.memoryIncreasePercentage.toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>

            <div className="result-card">
              <h4>🏗️ Resource Metrics</h4>
              <div className="metrics-grid">
                <div className="metric">
                  <span>Components Created:</span>
                  <span>{testResults.componentsCreated}</span>
                </div>
                <div className="metric">
                  <span>Avg Memory/Iteration:</span>
                  <span>{formatBytes(testResults.averageMemoryPerIteration)}</span>
                </div>
                <div className="metric">
                  <span>Test Type:</span>
                  <span>{testResults.testType.replace('_', ' ')}</span>
                </div>
                <div className="metric">
                  <span>Intensity:</span>
                  <span>{testResults.intensity}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="test-analysis">
            <h4>🔍 Analysis</h4>
            <ul>
              {testResults.memoryIncreasePercentage > 100 && (
                <li className="warning">⚠️ High memory increase detected ({testResults.memoryIncreasePercentage.toFixed(1)}%) - possible memory leak</li>
              )}
              {testResults.errorRate > 10 && (
                <li className="error">❌ High error rate ({testResults.errorRate.toFixed(1)}%) - check console for details</li>
              )}
              {testResults.iterationsPerSecond < 1 && (
                <li className="warning">⚠️ Low iteration rate - system may be under stress</li>
              )}
              {testResults.memoryIncreasePercentage < 10 && testResults.errorRate < 5 && (
                <li className="success">✅ Test completed successfully with minimal memory impact</li>
              )}
            </ul>
          </div>
        </div>
      )}

      <div className="test-descriptions">
        <h3>📖 Test Types Description</h3>
        <div className="descriptions-grid">
          <div className="description-card">
            <h4>🧩 Component Stress</h4>
            <p>Creates many React-like component objects with state, props, refs, and hooks to simulate heavy component rendering</p>
          </div>
          <div className="description-card">
            <h4>💾 Memory Allocation</h4>
            <p>Rapidly allocates large arrays, objects, and typed arrays to test memory management and GC pressure</p>
          </div>
          <div className="description-card">
            <h4>🏗️ DOM Manipulation</h4>
            <p>Creates and manipulates DOM elements with event listeners to test DOM-related memory leaks</p>
          </div>
          <div className="description-card">
            <h4>📡 Event Listeners</h4>
            <p>Adds many event listeners with large data closures to test event-related memory leaks</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default LoadTester