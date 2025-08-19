# pf-easy-monitor

Node.js performance monitoring using both legacy Easy-Monitor and modern X-Profiler approaches.

## Overview

This project demonstrates two approaches to Node.js memory and performance monitoring:

1. **Legacy Easy-Monitor**: The original easy-monitor package with web dashboard
2. **Modern X-Profiler**: Simulation of the modern X-Profiler architecture (Easy-Monitor 3.0)

## Features

- Side-by-side comparison of legacy vs modern monitoring approaches
- Real-time memory usage tracking and profiling
- HTTP request performance monitoring
- Garbage collection event tracking
- Memory leak simulation and detection
- Load testing capabilities
- Unified control interface

## Architecture

```
pf-easy-monitor/
├── index.js                 # Main controller for both demos
├── legacy-easy-monitor.js   # Legacy Easy-Monitor integration
├── xprofiler-demo.js       # Modern X-Profiler simulation
├── load-test.js            # Comprehensive load testing
└── README.md
```

## Installation

```bash
npm install
```

Note: The `easy-monitor` package is legacy and may have installation issues on newer Node.js versions.

## Usage

### Option 1: Unified Controller (Recommended)

Start the main controller to manage both demos:

```bash
npm start
```

This starts the controller on `http://localhost:3004` with endpoints to start/stop individual demos.

**Controller API:**
- `POST /start/legacy` - Start legacy Easy-Monitor demo
- `POST /start/modern` - Start modern X-Profiler demo  
- `POST /stop/:mode` - Stop specific demo
- `GET /status` - Check status of running demos
- `GET /compare` - Compare legacy vs modern approaches

### Option 2: Individual Demos

**Legacy Easy-Monitor:**
```bash
npm run start:legacy
```
- Server: `http://localhost:3002`
- Dashboard: `http://localhost:12333`

**Modern X-Profiler Simulation:**
```bash
npm run start:xprofiler
```
- Server: `http://localhost:3003`  
- Profiler Report: `http://localhost:3003/profiler/report`

## API Endpoints

### Legacy Easy-Monitor (Port 3002)

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/` | GET | Server info and endpoints |
| `/memory` | GET | Current memory usage |
| `/leak/start` | POST | Start continuous memory leak |
| `/leak/stop` | POST | Stop continuous leak |
| `/leak/closure` | POST | Create closure leaks |
| `/leak/array` | POST | Create array leaks |
| `/leak/object` | POST | Create object leaks |
| `/cleanup` | POST | Clean up all leaks |

### Modern X-Profiler (Port 3003)

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/` | GET | Profiler info and endpoints |
| `/profiler/memory` | GET | Memory profiling data |
| `/profiler/gc` | GET | Garbage collection events |
| `/profiler/http` | GET | HTTP request profiling |
| `/profiler/cpu` | GET | CPU profiling data |
| `/profiler/report` | GET | Comprehensive report |
| `/leak/simulate` | POST | Simulate memory leaks |
| `/profiler/cleanup` | POST | Cleanup and reset |

## Memory Leak Simulation

### Legacy Approach
```bash
curl -X POST http://localhost:3002/leak/start
```

Creates continuous memory leaks with:
- Closure references to large arrays
- Growing object collections with circular references
- Unbound array growth

### Modern Approach
```bash
curl -X POST http://localhost:3003/leak/simulate \
  -H "Content-Type: application/json" \
  -d '{"type": "mixed", "intensity": "high", "duration": 30000}'
```

Parameters:
- `type`: `closure`, `reference`, `timer`, `mixed`
- `intensity`: `low`, `medium`, `high`, `extreme`  
- `duration`: milliseconds to run simulation

## Load Testing

Run comprehensive load tests against both monitoring approaches:

```bash
npm run load-test
```

**Test Types:**
```bash
# Test only legacy
node load-test.js legacy

# Test only modern  
node load-test.js modern

# Performance comparison
node load-test.js comparison

# Sustained leak testing
node load-test.js sustained
```

## Monitoring Dashboards

### Legacy Easy-Monitor Dashboard
- URL: `http://localhost:12333`
- Features:
  - Real-time memory usage graphs
  - Process information
  - CPU usage monitoring
  - Automatic refresh

### Modern X-Profiler Reports
- URL: `http://localhost:3003/profiler/report`
- Features:
  - Detailed memory profiling
  - GC event analysis
  - HTTP performance metrics
  - CPU usage analysis
  - Automated recommendations

## Comparison: Legacy vs Modern

### Legacy Easy-Monitor

**Pros:**
- Simple one-line integration
- Built-in web dashboard
- Good for development/testing
- Minimal configuration

**Cons:**
- No longer maintained
- Limited customization
- Fixed dashboard port
- Basic profiling capabilities

**Setup:**
```javascript
const easyMonitor = require('easy-monitor');
easyMonitor('My App');
```

### Modern X-Profiler

**Pros:**
- Modern microservices architecture
- Highly customizable
- Production-ready
- Advanced analytics
- Plugin system

**Cons:**
- More complex setup
- Requires additional configuration
- Learning curve

**Setup:**
```javascript
const { collector } = require('@xprofiler/collector');
const { console } = require('@xprofiler/console');

collector.start({
  log_dir: './logs',
  enable_http_profiling: true
});
```

## Memory Analysis Tips

1. **Compare Heap Growth**: Monitor heap usage trends over time
2. **Identify Hot Paths**: Look for frequently called functions consuming memory
3. **GC Pressure**: Monitor garbage collection frequency and duration
4. **Object Retention**: Use heap dumps to identify objects not being released
5. **Load Testing**: Run sustained load tests to expose memory leaks

## Production Recommendations

- **Development**: Use legacy easy-monitor for quick insights
- **Staging**: Test with modern X-Profiler simulation
- **Production**: Implement actual X-Profiler or enterprise APM solution

## Troubleshooting

### Easy-Monitor Issues
```bash
# If easy-monitor fails to install
npm install --build-from-source

# Alternative: use without easy-monitor
npm install --no-optional
```

### Port Conflicts
- Legacy dashboard: Port 12333 (fixed)
- Legacy API: Port 3002 (configurable)
- Modern API: Port 3003 (configurable)
- Controller: Port 3004 (configurable)

### Memory Analysis
```bash
# Run with GC flags for better analysis
node --expose-gc --trace-gc legacy-easy-monitor.js

# Enable heap profiling
node --inspect --max-old-space-size=4096 xprofiler-demo.js
```

## Files Description

- `index.js`: Main controller managing both demos
- `legacy-easy-monitor.js`: Legacy easy-monitor integration with web dashboard
- `xprofiler-demo.js`: Modern X-Profiler functionality simulation
- `load-test.js`: Comprehensive load testing suite
- `package.json`: Dependencies and scripts

## Dependencies

- `easy-monitor`: Legacy monitoring (may have compatibility issues)
- `@xprofiler/collector`: Modern profiling collector
- `@xprofiler/console`: Modern profiling dashboard
- `express`: Web server framework
- `autocannon`: Load testing tool