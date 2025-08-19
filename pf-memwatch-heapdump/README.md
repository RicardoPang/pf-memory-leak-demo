# pf-memwatch-heapdump

Traditional Node.js memory leak monitoring using `memwatch-next` and `heapdump` packages.

## Features

- Real-time memory usage monitoring
- Automatic heap dump generation on memory leaks
- Memory leak detection alerts
- Multiple memory leak scenarios for testing
- Load testing capabilities
- Express.js API for triggering different leak types

## Installation

```bash
npm install
```

## Usage

### Start the monitoring server

```bash
npm start
```

The server will start on `http://localhost:3001` and begin monitoring memory usage.

### Run memory leak scenarios

```bash
npm run leak-test
```

This will execute various memory leak scenarios and generate heap dumps automatically.

### Run load testing

```bash
npm run load-test
```

This will perform load testing on different endpoints to stress test memory usage.

## API Endpoints

- `GET /` - Server info and available endpoints
- `GET /memory` - Current memory usage statistics
- `GET /heap-dump` - Generate manual heap dump
- `GET /leak/closure` - Create closure memory leak
- `GET /leak/event-listener` - Create event listener memory leak  
- `GET /leak/timer` - Create timer memory leak
- `GET /leak/array` - Create array memory leak
- `GET /cleanup` - Clean up all leaks and force GC

## Memory Leak Scenarios

### 1. Closure Leaks
Creates functions that maintain references to large data objects, preventing garbage collection.

### 2. Event Listener Leaks
Creates event emitters with multiple listeners that hold references to large buffers.

### 3. Timer Leaks
Creates intervals that continuously add data to global arrays without cleanup.

### 4. Array Leaks
Continuously grows arrays with large objects without bounds checking.

### 5. Complex Object Reference Leaks
Creates circular references between objects containing large data.

## Heap Dump Analysis

Generated heap dumps can be analyzed using:

1. **Chrome DevTools**: Open `chrome://inspect` → Memory tab → Load heap snapshot
2. **VS Code**: Use extensions like "JavaScript Heap Snapshot Viewer"
3. **Node.js CLI**: Use `node --inspect` with Chrome DevTools

## Memory Monitoring Output

The application provides detailed memory statistics:

```javascript
{
  "rss": "45 MB",           // Resident Set Size
  "heapTotal": "28 MB",     // Total heap size
  "heapUsed": "18 MB",      // Used heap size
  "external": "2 MB"        // External memory usage
}
```

## Running with GC Flags

For better memory analysis, run with garbage collection flags:

```bash
node --expose-gc --trace-gc index.js
```

## Leak Detection

The `memwatch-next` package automatically detects memory leaks based on:
- Heap growth patterns
- Garbage collection frequency
- Memory usage trends

When a leak is detected, it automatically:
1. Logs leak information
2. Generates a heap dump file
3. Reports memory statistics

## Files

- `index.js` - Main server with monitoring setup
- `leak-scenarios.js` - Standalone leak scenario testing
- `load-test.js` - Load testing with autocannon
- `package.json` - Dependencies and scripts

## Dependencies

- `memwatch-next` - Memory monitoring and leak detection
- `heapdump` - Heap snapshot generation
- `express` - Web server for API endpoints
- `autocannon` - Load testing tool

## Tips for Analysis

1. Compare heap dumps before and after leak scenarios
2. Look for growing object counts in successive dumps
3. Focus on large objects and their retention paths
4. Use Chrome DevTools comparison view for detailed analysis
5. Monitor the three-snapshot technique for leak confirmation