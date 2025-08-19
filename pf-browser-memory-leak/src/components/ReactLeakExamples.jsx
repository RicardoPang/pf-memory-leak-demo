import { useState, useEffect, useRef } from 'react'

// Leaky Component Examples
function LeakyComponent1({ isVisible, onDataChange }) {
  const [data, setData] = useState([])

  useEffect(() => {
    // BAD: Missing cleanup - will continue running after unmount
    const interval = setInterval(() => {
      const newData = new Array(1000).fill('leak-data-' + Date.now())
      setData(prev => [...prev, ...newData])
      onDataChange && onDataChange(newData.length)
    }, 500)

    // Missing return cleanup function!
    // return () => clearInterval(interval)
  }, [onDataChange])

  if (!isVisible) return null

  return (
    <div style={{ padding: '10px', border: '1px solid red' }}>
      <h4>💥 Leaky Component (Missing Cleanup)</h4>
      <p>Data items: {data.length}</p>
      <p>This component continues running timers after unmount!</p>
    </div>
  )
}

function LeakyComponent2() {
  const [count, setCount] = useState(0)

  useEffect(() => {
    // BAD: Event listener without cleanup
    const handleResize = () => {
      const largeData = new Array(5000).fill('resize-data')
      setCount(prev => prev + largeData.length)
    }

    window.addEventListener('resize', handleResize)
    
    // Missing cleanup!
    // return () => window.removeEventListener('resize', handleResize)
  }, [])

  return (
    <div style={{ padding: '10px', border: '1px solid orange' }}>
      <h4>📏 Resize Leak Component</h4>
      <p>Resize count: {count}</p>
      <p>Resize window to see memory grow!</p>
    </div>
  )
}

function LeakyComponent3() {
  const [status, setStatus] = useState('idle')
  const timeoutRef = useRef()

  useEffect(() => {
    // BAD: Async operation after unmount
    const fetchData = async () => {
      setStatus('loading')
      
      // Simulate API call
      const delay = new Promise(resolve => {
        timeoutRef.current = setTimeout(resolve, 2000)
      })
      
      await delay
      
      // BAD: This will try to update state after component unmounts
      setStatus('loaded')
      
      const largeData = new Array(10000).fill('api-data')
      console.log('Data loaded:', largeData.length)
    }

    fetchData()

    // Missing cleanup for timeout!
  }, [])

  return (
    <div style={{ padding: '10px', border: '1px solid purple' }}>
      <h4>🌐 Async State Update Leak</h4>
      <p>Status: {status}</p>
      <p>Updates state after unmount!</p>
    </div>
  )
}

// Fixed Component Examples
function FixedComponent1({ isVisible, onDataChange }) {
  const [data, setData] = useState([])

  useEffect(() => {
    // GOOD: Proper cleanup
    const interval = setInterval(() => {
      const newData = new Array(1000).fill('fixed-data-' + Date.now())
      setData(prev => [...prev, ...newData])
      onDataChange && onDataChange(newData.length)
    }, 500)

    return () => clearInterval(interval) // GOOD: Cleanup function
  }, [onDataChange])

  if (!isVisible) return null

  return (
    <div style={{ padding: '10px', border: '1px solid green' }}>
      <h4>✅ Fixed Component (With Cleanup)</h4>
      <p>Data items: {data.length}</p>
      <p>This component properly cleans up on unmount</p>
    </div>
  )
}

function FixedComponent2() {
  const [count, setCount] = useState(0)

  useEffect(() => {
    // GOOD: Event listener with proper cleanup
    const handleResize = () => {
      const largeData = new Array(5000).fill('resize-data')
      setCount(prev => prev + largeData.length)
    }

    window.addEventListener('resize', handleResize)
    
    return () => window.removeEventListener('resize', handleResize) // GOOD: Cleanup
  }, [])

  return (
    <div style={{ padding: '10px', border: '1px solid green' }}>
      <h4>✅ Fixed Resize Component</h4>
      <p>Resize count: {count}</p>
      <p>Properly removes event listeners</p>
    </div>
  )
}

function FixedComponent3() {
  const [status, setStatus] = useState('idle')
  const timeoutRef = useRef()
  const mountedRef = useRef(true)

  useEffect(() => {
    // GOOD: Check if component is still mounted
    const fetchData = async () => {
      if (!mountedRef.current) return
      setStatus('loading')
      
      const delay = new Promise(resolve => {
        timeoutRef.current = setTimeout(resolve, 2000)
      })
      
      await delay
      
      // GOOD: Only update if still mounted
      if (mountedRef.current) {
        setStatus('loaded')
        const largeData = new Array(10000).fill('api-data')
        console.log('Data loaded:', largeData.length)
      }
    }

    fetchData()

    return () => {
      mountedRef.current = false // GOOD: Mark as unmounted
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current) // GOOD: Clear timeout
      }
    }
  }, [])

  return (
    <div style={{ padding: '10px', border: '1px solid green' }}>
      <h4>✅ Fixed Async Component</h4>
      <p>Status: {status}</p>
      <p>Prevents state updates after unmount</p>
    </div>
  )
}

// Hook-based leaks
function useLeakyHook() {
  const [data, setData] = useState([])

  useEffect(() => {
    // BAD: Global event listener without cleanup
    const handler = () => {
      const newData = new Array(2000).fill('hook-data')
      setData(prev => [...prev, ...newData])
    }

    document.addEventListener('click', handler)
    
    // Missing cleanup!
  }, [])

  return data.length
}

function useFixedHook() {
  const [data, setData] = useState([])

  useEffect(() => {
    // GOOD: Proper cleanup
    const handler = () => {
      const newData = new Array(2000).fill('hook-data')
      setData(prev => [...prev, ...newData])
    }

    document.addEventListener('click', handler)
    
    return () => document.removeEventListener('click', handler) // GOOD: Cleanup
  }, [])

  return data.length
}

function ReactLeakExamples() {
  const [showLeakyComponents, setShowLeakyComponents] = useState({
    component1: false,
    component2: false,
    component3: false
  })

  const [showFixedComponents, setShowFixedComponents] = useState({
    component1: false,
    component2: false,
    component3: false
  })

  const [useHooks, setUseHooks] = useState({
    leaky: false,
    fixed: false
  })

  const leakyHookData = useHooks.leaky ? useLeakyHook() : 0
  const fixedHookData = useHooks.fixed ? useFixedHook() : 0

  const [stats, setStats] = useState({
    leakyUpdates: 0,
    fixedUpdates: 0
  })

  const handleLeakyDataChange = (size) => {
    setStats(prev => ({ ...prev, leakyUpdates: prev.leakyUpdates + 1 }))
  }

  const handleFixedDataChange = (size) => {
    setStats(prev => ({ ...prev, fixedUpdates: prev.fixedUpdates + 1 }))
  }

  return (
    <div className="react-leak-examples">
      <div className="header">
        <h2>⚛️ React Memory Leak Examples</h2>
        <p>Common React patterns that cause memory leaks and their fixes</p>
      </div>

      <div className="leak-comparison">
        <div className="leaky-section">
          <h3 style={{ color: '#ff6b6b' }}>💥 Leaky Components</h3>
          
          <div className="component-demo">
            <h4>1. Missing Timer Cleanup</h4>
            <button 
              className={showLeakyComponents.component1 ? 'danger' : 'info'}
              onClick={() => setShowLeakyComponents(prev => ({ 
                ...prev, 
                component1: !prev.component1 
              }))}
            >
              {showLeakyComponents.component1 ? 'Unmount' : 'Mount'} Leaky Timer Component
            </button>
            {showLeakyComponents.component1 && (
              <LeakyComponent1 
                isVisible={true}
                onDataChange={handleLeakyDataChange}
              />
            )}
          </div>

          <div className="component-demo">
            <h4>2. Missing Event Listener Cleanup</h4>
            <button 
              className={showLeakyComponents.component2 ? 'danger' : 'info'}
              onClick={() => setShowLeakyComponents(prev => ({ 
                ...prev, 
                component2: !prev.component2 
              }))}
            >
              {showLeakyComponents.component2 ? 'Unmount' : 'Mount'} Leaky Event Component
            </button>
            {showLeakyComponents.component2 && <LeakyComponent2 />}
          </div>

          <div className="component-demo">
            <h4>3. State Update After Unmount</h4>
            <button 
              className={showLeakyComponents.component3 ? 'danger' : 'info'}
              onClick={() => setShowLeakyComponents(prev => ({ 
                ...prev, 
                component3: !prev.component3 
              }))}
            >
              {showLeakyComponents.component3 ? 'Unmount' : 'Mount'} Leaky Async Component
            </button>
            {showLeakyComponents.component3 && <LeakyComponent3 />}
          </div>
        </div>

        <div className="fixed-section">
          <h3 style={{ color: '#2ed573' }}>✅ Fixed Components</h3>
          
          <div className="component-demo">
            <h4>1. Proper Timer Cleanup</h4>
            <button 
              className={showFixedComponents.component1 ? 'success' : 'info'}
              onClick={() => setShowFixedComponents(prev => ({ 
                ...prev, 
                component1: !prev.component1 
              }))}
            >
              {showFixedComponents.component1 ? 'Unmount' : 'Mount'} Fixed Timer Component
            </button>
            {showFixedComponents.component1 && (
              <FixedComponent1 
                isVisible={true}
                onDataChange={handleFixedDataChange}
              />
            )}
          </div>

          <div className="component-demo">
            <h4>2. Proper Event Listener Cleanup</h4>
            <button 
              className={showFixedComponents.component2 ? 'success' : 'info'}
              onClick={() => setShowFixedComponents(prev => ({ 
                ...prev, 
                component2: !prev.component2 
              }))}
            >
              {showFixedComponents.component2 ? 'Unmount' : 'Mount'} Fixed Event Component
            </button>
            {showFixedComponents.component2 && <FixedComponent2 />}
          </div>

          <div className="component-demo">
            <h4>3. Proper Async Cleanup</h4>
            <button 
              className={showFixedComponents.component3 ? 'success' : 'info'}
              onClick={() => setShowFixedComponents(prev => ({ 
                ...prev, 
                component3: !prev.component3 
              }))}
            >
              {showFixedComponents.component3 ? 'Unmount' : 'Mount'} Fixed Async Component
            </button>
            {showFixedComponents.component3 && <FixedComponent3 />}
          </div>
        </div>
      </div>

      <div className="hook-examples">
        <h3>🎣 Custom Hook Examples</h3>
        
        <div className="hook-demo">
          <h4>Leaky Custom Hook</h4>
          <button 
            className={useHooks.leaky ? 'danger' : 'info'}
            onClick={() => setUseHooks(prev => ({ ...prev, leaky: !prev.leaky }))}
          >
            {useHooks.leaky ? 'Stop' : 'Start'} Using Leaky Hook
          </button>
          {useHooks.leaky && <p>Hook data size: {leakyHookData}</p>}
        </div>

        <div className="hook-demo">
          <h4>Fixed Custom Hook</h4>
          <button 
            className={useHooks.fixed ? 'success' : 'info'}
            onClick={() => setUseHooks(prev => ({ ...prev, fixed: !prev.fixed }))}
          >
            {useHooks.fixed ? 'Stop' : 'Start'} Using Fixed Hook
          </button>
          {useHooks.fixed && <p>Hook data size: {fixedHookData}</p>}
        </div>
      </div>

      <div className="stats-section">
        <h3>📊 Component Stats</h3>
        <div className="stats-grid">
          <div className="stat">
            <span>Leaky Component Updates:</span>
            <span>{stats.leakyUpdates}</span>
          </div>
          <div className="stat">
            <span>Fixed Component Updates:</span>
            <span>{stats.fixedUpdates}</span>
          </div>
        </div>
      </div>

      <div className="best-practices">
        <h3>💡 React Memory Leak Prevention</h3>
        <div className="best-practices-grid">
          <div className="practice-card">
            <h4>✅ useEffect Cleanup</h4>
            <pre><code>{`useEffect(() => {
  const timer = setInterval(fn, 1000)
  return () => clearInterval(timer) // ✅
}, [])`}</code></pre>
          </div>

          <div className="practice-card">
            <h4>✅ Event Listener Cleanup</h4>
            <pre><code>{`useEffect(() => {
  const handler = () => {}
  window.addEventListener('resize', handler)
  return () => window.removeEventListener('resize', handler) // ✅
}, [])`}</code></pre>
          </div>

          <div className="practice-card">
            <h4>✅ Async Operations</h4>
            <pre><code>{`useEffect(() => {
  let mounted = true
  fetchData().then(data => {
    if (mounted) setState(data) // ✅
  })
  return () => { mounted = false }
}, [])`}</code></pre>
          </div>

          <div className="practice-card">
            <h4>✅ AbortController</h4>
            <pre><code>{`useEffect(() => {
  const controller = new AbortController()
  fetch('/api', { signal: controller.signal })
  return () => controller.abort() // ✅
}, [])`}</code></pre>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ReactLeakExamples