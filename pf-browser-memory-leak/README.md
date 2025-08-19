# pf-browser-memory-leak

React application demonstrating browser memory leaks with real-time monitoring and performance analysis tools.

## Overview

This project provides comprehensive examples of memory leaks in browser environments, focusing on React applications, along with tools to monitor, detect, and analyze memory usage patterns.

## Features

### 🔍 Real-time Memory Monitoring
- Browser heap usage tracking via Performance API
- Visual memory timeline charts
- Automatic leak detection alerts
- Garbage collection monitoring

### 🐛 Memory Leak Demonstrations
- Event listener leaks
- Timer and interval leaks  
- DOM node leaks
- Closure leaks
- Web Worker leaks

### ⚛️ React-Specific Leaks
- Missing useEffect cleanup
- Event listener cleanup issues
- State updates after unmount
- Custom hook memory leaks
- Ref-related leaks

### 📊 Performance Analysis
- Memory usage trend analysis
- Performance profiling integration
- GC pressure detection
- Automated recommendations

### ⚡ Load Testing
- Component stress testing
- Memory allocation testing
- DOM manipulation testing
- Configurable test intensity

## Installation

```bash
# Navigate to the project directory
cd pf-browser-memory-leak

# Install dependencies
npm install

# Start development server
npm run dev
```

The application will be available at `http://localhost:3005`

## Chrome Setup for Best Results

For comprehensive memory monitoring, start Chrome with specific flags:

```bash
# Enable memory info and garbage collection
google-chrome --enable-memory-info --expose-gc --js-flags="--expose-gc"

# On macOS
/Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome --enable-memory-info --expose-gc
```

**These flags enable:**
- Detailed heap memory information
- Manual garbage collection via `window.gc()`
- Enhanced Performance API data

## Usage

### 1. Memory Monitor

The memory monitor appears in the top-right corner and shows:
- **Heap Used**: Current JavaScript heap usage
- **Heap Total**: Total allocated heap size
- **Heap Limit**: Maximum heap size allowed
- **Usage %**: Percentage of limit used
- **Memory Timeline**: Visual chart of memory usage over time
- **Alerts**: Automatic warnings for memory growth

**Controls:**
- **Force GC**: Trigger garbage collection (requires `--expose-gc`)
- **Clear**: Reset memory history

### 2. Leak Demonstrations

Navigate to "Leak Demos" to see common JavaScript memory leak patterns:

#### Event Listener Leaks
```javascript
// BAD: Missing cleanup
document.addEventListener('click', handler)
// Missing: removeEventListener

// GOOD: Proper cleanup
useEffect(() => {
  document.addEventListener('click', handler)
  return () => document.removeEventListener('click', handler)
}, [])
```

#### Timer Leaks
```javascript
// BAD: Missing clearInterval
setInterval(() => {
  // Keep accumulating data
  globalArray.push(largeData)
}, 1000)

// GOOD: Proper cleanup
useEffect(() => {
  const interval = setInterval(() => {}, 1000)
  return () => clearInterval(interval)
}, [])
```

### 3. React Leak Examples

Navigate to "React Leaks" for React-specific memory leak patterns:

#### Missing useEffect Cleanup
```javascript
// ❌ Leaky Component
function LeakyComponent() {
  useEffect(() => {
    const timer = setInterval(() => {
      setData(prev => [...prev, newData])
    }, 500)
    // Missing cleanup!
  }, [])
}

// ✅ Fixed Component  
function FixedComponent() {
  useEffect(() => {
    const timer = setInterval(() => {
      setData(prev => [...prev, newData])
    }, 500)
    return () => clearInterval(timer) // ✅ Proper cleanup
  }, [])
}
```

#### State Update After Unmount
```javascript
// ❌ Problematic
useEffect(() => {
  fetchData().then(data => {
    setState(data) // May execute after unmount
  })
}, [])

// ✅ Fixed with mounted ref
useEffect(() => {
  let mounted = true
  fetchData().then(data => {
    if (mounted) setState(data) // ✅ Check if still mounted
  })
  return () => { mounted = false }
}, [])
```

### 4. Performance Analysis

Navigate to "Performance" for detailed memory profiling:

- **Start Recording**: Begin performance monitoring
- **Memory Stress Test**: Create memory pressure during recording
- **Memory Timeline**: Visual representation of heap usage
- **Performance Score**: Automated analysis with recommendations

**Features:**
- Memory growth trend detection
- GC pressure analysis
- Performance bottleneck identification
- Automated recommendations

### 5. Load Testing

Navigate to "Load Test" for stress testing:

**Test Types:**
- **Component Stress**: Simulate heavy React component creation
- **Memory Allocation**: Test rapid memory allocation patterns
- **DOM Manipulation**: Test DOM-related memory usage
- **Event Listeners**: Test event-related memory leaks
- **Mixed Load**: Combination of all test types

**Intensity Levels:**
- **Low**: Light stress testing
- **Medium**: Moderate stress testing  
- **High**: Heavy stress testing
- **Extreme**: Maximum stress testing

## Memory Debugging Tools

### 1. Chrome DevTools

**Memory Tab:**
1. Open DevTools (F12)
2. Go to Memory tab
3. Take "Heap snapshot"
4. Compare snapshots before/after operations
5. Look for growing object counts

**Performance Tab:**
1. Click "Record" button
2. Perform actions that might leak memory
3. Stop recording
4. Analyze memory timeline in results

### 2. Console Commands

The application exposes several console utilities:

```javascript
// Force garbage collection (requires --expose-gc flag)
window.forceGC()

// Get memory monitoring history
window.getMemoryHistory()

// Toggle memory monitoring
window.toggleMemoryMonitoring(false) // disable
window.toggleMemoryMonitoring(true)  // enable

// Check current memory usage
console.memory // Chrome only
```

### 3. Performance API

```javascript
// Manual memory monitoring
if (performance.memory) {
  console.log('Heap used:', performance.memory.usedJSHeapSize)
  console.log('Heap total:', performance.memory.totalJSHeapSize)
  console.log('Heap limit:', performance.memory.jsHeapSizeLimit)
}

// User timing API
performance.mark('operation-start')
// ... perform operation
performance.mark('operation-end')
performance.measure('operation-duration', 'operation-start', 'operation-end')
```

## Development

### Build for Production

```bash
npm run build
```

### Preview Production Build

```bash
npm run preview
```

### Linting

```bash
npm run lint
npm run lint:fix
```

### Testing

```bash
npm test
npm run test:ui
```

## Architecture

```
src/
├── components/
│   ├── MemoryMonitor.jsx       # Real-time memory monitoring
│   ├── LeakDemos.jsx          # JavaScript leak demonstrations
│   ├── ReactLeakExamples.jsx  # React-specific leaks
│   ├── PerformanceAnalyzer.jsx # Performance profiling
│   └── LoadTester.jsx         # Stress testing
├── App.jsx                    # Main application
├── App.css                    # Application styles
└── main.jsx                   # Application entry point
```

## Memory Leak Detection Patterns

### Automatic Detection

The memory monitor automatically detects:

1. **Memory Growth**: >10% increase over 10 measurements
2. **High Usage**: >80% of heap limit
3. **Rapid Growth**: Sudden memory spikes
4. **GC Pressure**: Frequent garbage collection events

### Manual Detection

**Three Snapshot Technique:**
1. Take heap snapshot (baseline)
2. Perform action suspected of leaking
3. Force GC and take second snapshot
4. Repeat action and take third snapshot
5. Compare snapshots - growing objects indicate leaks

**Memory Timeline Analysis:**
1. Start performance recording
2. Perform suspected leaky operations
3. Look for steadily increasing memory usage
4. Confirm memory doesn't drop after GC

## Best Practices

### React Memory Leak Prevention

1. **Always cleanup useEffect:**
```javascript
useEffect(() => {
  // Setup
  return () => {
    // Cleanup - ALWAYS include this
  }
}, [])
```

2. **Use AbortController for fetch:**
```javascript
useEffect(() => {
  const controller = new AbortController()
  fetch('/api', { signal: controller.signal })
  return () => controller.abort()
}, [])
```

3. **Check component mount state:**
```javascript
useEffect(() => {
  let mounted = true
  asyncOperation().then(result => {
    if (mounted) setState(result)
  })
  return () => { mounted = false }
}, [])
```

4. **Remove global event listeners:**
```javascript
useEffect(() => {
  const handler = () => {}
  window.addEventListener('resize', handler)
  return () => window.removeEventListener('resize', handler)
}, [])
```

### General JavaScript Best Practices

1. **Avoid global variables holding large data**
2. **Remove event listeners when done**
3. **Clear timers and intervals**
4. **Terminate web workers**
5. **Close database connections**
6. **Remove circular references**

## Performance Tips

### Memory Optimization

1. **Use object pooling** for frequently created/destroyed objects
2. **Implement lazy loading** for large datasets
3. **Use WeakMap/WeakSet** for weak references
4. **Avoid memory leaks in closures**
5. **Profile regularly** during development

### Monitoring in Production

1. **Implement error boundaries** for memory-related crashes
2. **Monitor memory metrics** via Performance API
3. **Set up alerts** for high memory usage
4. **Use APM tools** for production monitoring
5. **Implement feature flags** for memory-intensive features

## Browser Support

- **Chrome/Edge**: Full support with `--enable-memory-info` flag
- **Firefox**: Basic performance monitoring (no detailed memory info)
- **Safari**: Limited performance API support

## Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## Troubleshooting

### Memory Monitor Shows "Waiting for data"

- Ensure Chrome is started with `--enable-memory-info` flag
- Check console for Performance API errors
- Try refreshing the page

### Force GC Button Not Working

- Start Chrome with `--expose-gc` flag
- Check console for `window.gc` availability
- Manual GC via DevTools Memory tab still works

### Performance Recording Issues

- Ensure sufficient free memory on system
- Close other memory-intensive applications
- Use shorter recording durations for intensive tests

### Load Tests Crash Browser

- Reduce test intensity level
- Decrease test duration
- Monitor system memory usage
- Use browser task manager to identify memory usage

## License

MIT License - see LICENSE file for details.