import { useState, useRef } from 'react'

function LeakDemos() {
  const [activeLeaks, setActiveLeaks] = useState({
    eventListener: false,
    timer: false,
    domNode: false,
    closure: false,
    webWorker: false
  })
  
  const [leakStats, setLeakStats] = useState({
    eventListener: 0,
    timer: 0,
    domNode: 0,
    closure: 0,
    webWorker: 0
  })

  const leakRefs = useRef({
    eventListeners: [],
    timers: [],
    domNodes: [],
    closures: [],
    webWorkers: []
  })

  // Event Listener Leak
  const toggleEventListenerLeak = () => {
    if (!activeLeaks.eventListener) {
      // Start leak
      const createListeners = () => {
        const handler = (e) => {
          // Keep references to large data
          const largeData = new Array(10000).fill('event-data-' + Math.random())
          console.log('Event fired with data size:', largeData.length)
        }
        
        // Add listeners without removing them
        document.addEventListener('click', handler)
        document.addEventListener('scroll', handler)
        document.addEventListener('resize', handler)
        
        leakRefs.current.eventListeners.push(handler)
        
        setLeakStats(prev => ({ ...prev, eventListener: prev.eventListener + 3 }))
      }
      
      // Create initial listeners and set interval to create more
      createListeners()
      const interval = setInterval(createListeners, 1000)
      leakRefs.current.eventListeners.push(interval)
      
      setActiveLeaks(prev => ({ ...prev, eventListener: true }))
    } else {
      // Stop leak - but don't clean up existing listeners (that's the leak!)
      const intervals = leakRefs.current.eventListeners.filter(item => typeof item === 'number')
      intervals.forEach(interval => clearInterval(interval))
      
      setActiveLeaks(prev => ({ ...prev, eventListener: false }))
    }
  }

  // Timer Leak
  const toggleTimerLeak = () => {
    if (!activeLeaks.timer) {
      // Start timer leak
      const createTimers = () => {
        const timer1 = setInterval(() => {
          const largeArray = new Array(5000).fill('timer-data-' + Date.now())
          leakRefs.current.timers.push(largeArray) // Keep reference to prevent GC
        }, 100)
        
        const timer2 = setTimeout(() => {
          const largeObject = {
            data: new Array(5000).fill('timeout-data'),
            timestamp: Date.now()
          }
          leakRefs.current.timers.push(largeObject)
        }, 500)
        
        leakRefs.current.timers.push(timer1, timer2)
        setLeakStats(prev => ({ ...prev, timer: prev.timer + 2 }))
      }
      
      createTimers()
      const metaInterval = setInterval(createTimers, 2000)
      leakRefs.current.timers.push(metaInterval)
      
      setActiveLeaks(prev => ({ ...prev, timer: true }))
    } else {
      // Stop creating new timers but don't clear existing ones
      const intervals = leakRefs.current.timers.filter(item => typeof item === 'number')
      intervals.slice(-1).forEach(interval => clearInterval(interval)) // Only clear the meta interval
      
      setActiveLeaks(prev => ({ ...prev, timer: false }))
    }
  }

  // DOM Node Leak
  const toggleDomNodeLeak = () => {
    if (!activeLeaks.domNode) {
      // Start DOM node leak
      const createNodes = () => {
        for (let i = 0; i < 50; i++) {
          const div = document.createElement('div')
          div.innerHTML = `<p>Leaked node ${i}</p>`
          
          // Add large data to the node
          div.largeData = new Array(1000).fill('dom-data-' + i)
          
          // Add event listeners that won't be cleaned up
          const handler = () => console.log('Leaked node clicked')
          div.addEventListener('click', handler)
          
          // Keep references
          leakRefs.current.domNodes.push({ div, handler })
          
          // Add to document temporarily then remove (but keep references)
          document.body.appendChild(div)
          setTimeout(() => {
            if (div.parentNode) {
              div.parentNode.removeChild(div)
            }
          }, 10)
        }
        
        setLeakStats(prev => ({ ...prev, domNode: prev.domNode + 50 }))
      }
      
      createNodes()
      const interval = setInterval(createNodes, 1500)
      leakRefs.current.domNodes.push(interval)
      
      setActiveLeaks(prev => ({ ...prev, domNode: true }))
    } else {
      // Stop creating new nodes
      const intervals = leakRefs.current.domNodes.filter(item => typeof item === 'number')
      intervals.forEach(interval => clearInterval(interval))
      
      setActiveLeaks(prev => ({ ...prev, domNode: false }))
    }
  }

  // Closure Leak
  const toggleClosureLeak = () => {
    if (!activeLeaks.closure) {
      // Start closure leak
      const createClosures = () => {
        for (let i = 0; i < 20; i++) {
          const largeData = new Array(8000).fill('closure-data-' + i)
          const metadata = { id: i, timestamp: Date.now() }
          
          // Create closure that keeps reference to large data
          const leakyFunction = function() {
            return largeData.length + metadata.id
          }
          
          // Add additional properties that create more references
          leakyFunction.data = largeData
          leakyFunction.metadata = metadata
          leakyFunction.nestedClosure = function() {
            return largeData.slice(0, 100) // Still references the large array
          }
          
          leakRefs.current.closures.push(leakyFunction)
        }
        
        setLeakStats(prev => ({ ...prev, closure: prev.closure + 20 }))
      }
      
      createClosures()
      const interval = setInterval(createClosures, 800)
      leakRefs.current.closures.push(interval)
      
      setActiveLeaks(prev => ({ ...prev, closure: true }))
    } else {
      // Stop creating new closures
      const intervals = leakRefs.current.closures.filter(item => typeof item === 'number')
      intervals.forEach(interval => clearInterval(interval))
      
      setActiveLeaks(prev => ({ ...prev, closure: false }))
    }
  }

  // Web Worker Leak
  const toggleWebWorkerLeak = () => {
    if (!activeLeaks.webWorker) {
      // Start web worker leak
      const createWorkers = () => {
        try {
          // Create worker with inline script
          const workerScript = `
            let largeData = [];
            self.onmessage = function(e) {
              // Keep accumulating data
              largeData.push(new Array(5000).fill('worker-data-' + Date.now()));
              self.postMessage({ dataSize: largeData.length });
            }
          `
          
          const blob = new Blob([workerScript], { type: 'application/javascript' })
          const worker = new Worker(URL.createObjectURL(blob))
          
          // Send messages to worker to accumulate memory
          const sendMessage = () => {
            worker.postMessage({ command: 'accumulate' })
          }
          
          worker.onmessage = (e) => {
            console.log('Worker has', e.data.dataSize, 'data chunks')
          }
          
          // Send messages periodically
          const messageInterval = setInterval(sendMessage, 200)
          
          // Don't terminate worker - that's the leak!
          leakRefs.current.webWorkers.push({ worker, messageInterval })
          
          setLeakStats(prev => ({ ...prev, webWorker: prev.webWorker + 1 }))
          
        } catch (error) {
          console.warn('Web Worker not supported or failed to create:', error)
        }
      }
      
      createWorkers()
      const interval = setInterval(createWorkers, 3000)
      leakRefs.current.webWorkers.push(interval)
      
      setActiveLeaks(prev => ({ ...prev, webWorker: true }))
    } else {
      // Stop creating new workers
      const intervals = leakRefs.current.webWorkers.filter(item => typeof item === 'number')
      intervals.forEach(interval => clearInterval(interval))
      
      setActiveLeaks(prev => ({ ...prev, webWorker: false }))
    }
  }

  // Cleanup all leaks
  const cleanupAllLeaks = () => {
    // Event listeners - properly remove them
    leakRefs.current.eventListeners.forEach(item => {
      if (typeof item === 'number') {
        clearInterval(item)
      } else if (typeof item === 'function') {
        document.removeEventListener('click', item)
        document.removeEventListener('scroll', item)
        document.removeEventListener('resize', item)
      }
    })
    
    // Timers - clear all intervals and timeouts
    leakRefs.current.timers.forEach(item => {
      if (typeof item === 'number') {
        clearInterval(item)
        clearTimeout(item)
      }
    })
    
    // DOM nodes - remove event listeners and references
    leakRefs.current.domNodes.forEach(item => {
      if (typeof item === 'number') {
        clearInterval(item)
      } else if (item && item.div) {
        item.div.removeEventListener('click', item.handler)
      }
    })
    
    // Web workers - terminate properly
    leakRefs.current.webWorkers.forEach(item => {
      if (typeof item === 'number') {
        clearInterval(item)
      } else if (item && item.worker) {
        clearInterval(item.messageInterval)
        item.worker.terminate()
      }
    })
    
    // Clear all references
    leakRefs.current = {
      eventListeners: [],
      timers: [],
      domNodes: [],
      closures: [],
      webWorkers: []
    }
    
    setActiveLeaks({
      eventListener: false,
      timer: false,
      domNode: false,
      closure: false,
      webWorker: false
    })
    
    setLeakStats({
      eventListener: 0,
      timer: 0,
      domNode: 0,
      closure: 0,
      webWorker: 0
    })
    
    // Force garbage collection if available
    if (window.gc) {
      window.gc()
    }
  }

  return (
    <div className="leak-demos">
      <div className="leak-demo-header">
        <h2>🐛 Memory Leak Demonstrations</h2>
        <p>Click the buttons below to start different types of memory leaks. Watch the memory monitor to see the effects.</p>
      </div>

      <div className="leak-controls">
        <div className="leak-category">
          <h3>📡 Event Listener Leaks</h3>
          <p>Adding event listeners without removing them</p>
          <button 
            className={activeLeaks.eventListener ? 'danger' : 'info'}
            onClick={toggleEventListenerLeak}
          >
            {activeLeaks.eventListener ? '⏹️ Stop' : '▶️ Start'} Event Listener Leak
          </button>
          <div className="leak-status">
            Status: {activeLeaks.eventListener ? 'ACTIVE' : 'STOPPED'} | 
            Listeners: {leakStats.eventListener}
          </div>
        </div>

        <div className="leak-category">
          <h3>⏰ Timer Leaks</h3>
          <p>Creating intervals and timeouts without clearing them</p>
          <button 
            className={activeLeaks.timer ? 'danger' : 'info'}
            onClick={toggleTimerLeak}
          >
            {activeLeaks.timer ? '⏹️ Stop' : '▶️ Start'} Timer Leak
          </button>
          <div className="leak-status">
            Status: {activeLeaks.timer ? 'ACTIVE' : 'STOPPED'} | 
            Timers: {leakStats.timer}
          </div>
        </div>

        <div className="leak-category">
          <h3>🏗️ DOM Node Leaks</h3>
          <p>Creating DOM nodes with event listeners that aren't cleaned up</p>
          <button 
            className={activeLeaks.domNode ? 'danger' : 'info'}
            onClick={toggleDomNodeLeak}
          >
            {activeLeaks.domNode ? '⏹️ Stop' : '▶️ Start'} DOM Node Leak
          </button>
          <div className="leak-status">
            Status: {activeLeaks.domNode ? 'ACTIVE' : 'STOPPED'} | 
            Nodes: {leakStats.domNode}
          </div>
        </div>

        <div className="leak-category">
          <h3>🔐 Closure Leaks</h3>
          <p>Creating closures that maintain references to large data</p>
          <button 
            className={activeLeaks.closure ? 'danger' : 'info'}
            onClick={toggleClosureLeak}
          >
            {activeLeaks.closure ? '⏹️ Stop' : '▶️ Start'} Closure Leak
          </button>
          <div className="leak-status">
            Status: {activeLeaks.closure ? 'ACTIVE' : 'STOPPED'} | 
            Closures: {leakStats.closure}
          </div>
        </div>

        <div className="leak-category">
          <h3>👷 Web Worker Leaks</h3>
          <p>Creating web workers that accumulate memory without termination</p>
          <button 
            className={activeLeaks.webWorker ? 'danger' : 'info'}
            onClick={toggleWebWorkerLeak}
          >
            {activeLeaks.webWorker ? '⏹️ Stop' : '▶️ Start'} Web Worker Leak
          </button>
          <div className="leak-status">
            Status: {activeLeaks.webWorker ? 'ACTIVE' : 'STOPPED'} | 
            Workers: {leakStats.webWorker}
          </div>
        </div>

        <div className="cleanup-section">
          <h3>🧹 Cleanup</h3>
          <button 
            className="success"
            onClick={cleanupAllLeaks}
          >
            🧹 Cleanup All Leaks
          </button>
          <p>Properly removes all event listeners, clears timers, and terminates workers</p>
        </div>
      </div>

      <div className="leak-tips">
        <h3>💡 Debugging Tips</h3>
        <ul>
          <li><strong>Chrome DevTools:</strong> Use Memory tab → Heap snapshot to see object counts</li>
          <li><strong>Performance Tab:</strong> Record performance to see memory timeline</li>
          <li><strong>Console:</strong> Use <code>console.memory</code> to check memory usage</li>
          <li><strong>Forced GC:</strong> Click "Force GC" in memory monitor to trigger garbage collection</li>
          <li><strong>Compare Snapshots:</strong> Take heap snapshots before/after starting leaks</li>
        </ul>
      </div>
    </div>
  )
}

export default LeakDemos