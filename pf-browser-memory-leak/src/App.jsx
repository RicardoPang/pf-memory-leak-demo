import { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom'
import MemoryMonitor from './components/MemoryMonitor'
import LeakDemos from './components/LeakDemos'
import PerformanceAnalyzer from './components/PerformanceAnalyzer'
import ReactLeakExamples from './components/ReactLeakExamples'
import LoadTester from './components/LoadTester'
import './App.css'

function App() {
  const [memoryStats, setMemoryStats] = useState({
    used: 0,
    total: 0,
    limit: 0,
    timestamp: Date.now()
  });

  useEffect(() => {
    const handleMemoryUpdate = (event) => {
      setMemoryStats(event.detail);
    };

    window.addEventListener('memoryUpdate', handleMemoryUpdate);

    return () => {
      window.removeEventListener('memoryUpdate', handleMemoryUpdate);
    };
  }, []);

  return (
    <Router>
      <div className="App">
        <MemoryMonitor memoryStats={memoryStats} />
        
        <header className="App-header">
          <h1>🧠 Browser Memory Leak Demo</h1>
          <p>React application for demonstrating and monitoring memory leaks in browsers</p>
        </header>

        <nav className="App-nav">
          <Link to="/" className="nav-link">Home</Link>
          <Link to="/leaks" className="nav-link">Leak Demos</Link>
          <Link to="/react-leaks" className="nav-link">React Leaks</Link>
          <Link to="/performance" className="nav-link">Performance</Link>
          <Link to="/load-test" className="nav-link">Load Test</Link>
        </nav>

        <main className="App-main">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/leaks" element={<LeakDemos />} />
            <Route path="/react-leaks" element={<ReactLeakExamples />} />
            <Route path="/performance" element={<PerformanceAnalyzer />} />
            <Route path="/load-test" element={<LoadTester />} />
          </Routes>
        </main>

        <footer className="App-footer">
          <p>Memory monitoring works best in Chrome with --enable-memory-info flag</p>
          <p>For garbage collection: start Chrome with --expose-gc flag</p>
        </footer>
      </div>
    </Router>
  )
}

function HomePage() {
  return (
    <div className="home-page">
      <div className="intro-card">
        <h2>🎯 Purpose</h2>
        <p>
          This application demonstrates various types of memory leaks that can occur in 
          React applications and provides tools to monitor and analyze browser memory usage.
        </p>
      </div>

      <div className="features-grid">
        <div className="feature-card">
          <h3>🔍 Memory Monitoring</h3>
          <p>Real-time browser memory usage tracking with Chrome's Performance API</p>
          <ul>
            <li>Heap size monitoring</li>
            <li>Memory trend analysis</li>
            <li>Automatic leak detection</li>
          </ul>
        </div>

        <div className="feature-card">
          <h3>🐛 Leak Demonstrations</h3>
          <p>Common memory leak patterns in JavaScript and React applications</p>
          <ul>
            <li>Event listener leaks</li>
            <li>Timer leaks</li>
            <li>DOM node leaks</li>
            <li>Closure leaks</li>
          </ul>
        </div>

        <div className="feature-card">
          <h3>⚛️ React-Specific Leaks</h3>
          <p>Memory leaks specific to React component lifecycle and patterns</p>
          <ul>
            <li>useEffect cleanup issues</li>
            <li>Event listener cleanup</li>
            <li>Ref leaks</li>
            <li>State update after unmount</li>
          </ul>
        </div>

        <div className="feature-card">
          <h3>📊 Performance Analysis</h3>
          <p>Browser performance monitoring and memory profiling tools</p>
          <ul>
            <li>Performance API integration</li>
            <li>Memory timeline visualization</li>
            <li>GC pressure analysis</li>
            <li>Performance recommendations</li>
          </ul>
        </div>
      </div>

      <div className="getting-started">
        <h2>🚀 Getting Started</h2>
        <ol>
          <li><strong>Chrome Setup:</strong> For best results, start Chrome with flags:
            <code>--enable-memory-info --expose-gc</code>
          </li>
          <li><strong>Open DevTools:</strong> Press F12 and go to Memory tab for heap snapshots</li>
          <li><strong>Navigate:</strong> Use the navigation above to explore different leak scenarios</li>
          <li><strong>Monitor:</strong> Watch the memory monitor in the top-right corner</li>
          <li><strong>Analyze:</strong> Use Performance tab to record memory usage patterns</li>
        </ol>
      </div>
    </div>
  )
}

export default App