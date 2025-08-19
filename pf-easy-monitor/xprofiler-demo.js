// Modern X-Profiler Integration (Easy-Monitor 3.0 successor)
// X-Profiler is the modern alternative to easy-monitor

const express = require('express');

// Note: X-Profiler requires specific setup and configuration
// This demo shows the structure and integration points

const app = express();
const PORT = 3003;

console.log('🚀 Starting X-Profiler Modern Demo...');
console.log('⚠️  X-Profiler requires additional setup for full functionality');

// Simulated X-Profiler integration
const xProfilerConfig = {
  log_dir: './logs',
  enable_log_rotation: true,
  max_log_size: '50MB',
  sampling_interval: 5000, // 5 seconds
  enable_http_profiling: true,
  enable_memory_profiling: true,
  enable_gc_profiling: true
};

console.log('📊 X-Profiler Configuration:', xProfilerConfig);

// Memory profiling data structure
const profilingData = {
  memorySnapshots: [],
  gcEvents: [],
  httpRequests: [],
  cpuSamples: []
};

// Memory tracking
function collectMemorySnapshot() {
  const usage = process.memoryUsage();
  const snapshot = {
    timestamp: Date.now(),
    rss: usage.rss,
    heapTotal: usage.heapTotal,
    heapUsed: usage.heapUsed,
    external: usage.external,
    arrayBuffers: usage.arrayBuffers
  };
  
  profilingData.memorySnapshots.push(snapshot);
  
  // Keep only last 100 snapshots
  if (profilingData.memorySnapshots.length > 100) {
    profilingData.memorySnapshots.shift();
  }
  
  return snapshot;
}

// GC event simulation
function simulateGCEvent(type) {
  const event = {
    timestamp: Date.now(),
    type: type, // 'minor', 'major', 'incremental'
    beforeHeap: Math.random() * 100000000,
    afterHeap: Math.random() * 80000000,
    duration: Math.random() * 50
  };
  
  profilingData.gcEvents.push(event);
  
  if (profilingData.gcEvents.length > 50) {
    profilingData.gcEvents.shift();
  }
  
  return event;
}

// HTTP request profiling middleware
app.use((req, res, next) => {
  const startTime = process.hrtime.bigint();
  
  res.on('finish', () => {
    const endTime = process.hrtime.bigint();
    const duration = Number(endTime - startTime) / 1000000; // Convert to milliseconds
    
    const requestData = {
      timestamp: Date.now(),
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      duration: duration,
      memoryBefore: collectMemorySnapshot()
    };
    
    profilingData.httpRequests.push(requestData);
    
    if (profilingData.httpRequests.length > 100) {
      profilingData.httpRequests.shift();
    }
  });
  
  next();
});

app.use(express.json());

// Global storage for leak simulation
const memoryStore = {
  data: [],
  references: new Map(),
  timers: []
};

app.get('/', (req, res) => {
  res.json({
    message: 'X-Profiler Modern Integration Demo',
    config: xProfilerConfig,
    currentMemory: collectMemorySnapshot(),
    profilingStats: {
      memorySnapshots: profilingData.memorySnapshots.length,
      gcEvents: profilingData.gcEvents.length,
      httpRequests: profilingData.httpRequests.length
    },
    endpoints: {
      '/profiler/memory': 'Memory profiling data',
      '/profiler/gc': 'Garbage collection events',
      '/profiler/http': 'HTTP request profiling',
      '/profiler/cpu': 'CPU profiling simulation',
      '/leak/simulate': 'Simulate memory leaks',
      '/profiler/report': 'Generate profiling report'
    }
  });
});

app.get('/profiler/memory', (req, res) => {
  const currentSnapshot = collectMemorySnapshot();
  
  res.json({
    current: currentSnapshot,
    history: profilingData.memorySnapshots.slice(-20), // Last 20 snapshots
    trend: calculateMemoryTrend(),
    alerts: checkMemoryAlerts(currentSnapshot)
  });
});

app.get('/profiler/gc', (req, res) => {
  // Simulate GC events
  if (Math.random() > 0.7) {
    simulateGCEvent('minor');
  }
  if (Math.random() > 0.9) {
    simulateGCEvent('major');
  }
  
  res.json({
    recentEvents: profilingData.gcEvents.slice(-10),
    statistics: calculateGCStats(),
    recommendations: generateGCRecommendations()
  });
});

app.get('/profiler/http', (req, res) => {
  res.json({
    recentRequests: profilingData.httpRequests.slice(-20),
    statistics: calculateHttpStats(),
    slowRequests: profilingData.httpRequests
      .filter(req => req.duration > 100)
      .slice(-10)
  });
});

app.get('/profiler/cpu', (req, res) => {
  // CPU profiling simulation
  const cpuUsage = process.cpuUsage();
  const cpuSample = {
    timestamp: Date.now(),
    user: cpuUsage.user,
    system: cpuUsage.system,
    loadAverage: require('os').loadavg(),
    activeHandles: process._getActiveHandles().length,
    activeRequests: process._getActiveRequests().length
  };
  
  profilingData.cpuSamples.push(cpuSample);
  
  res.json({
    current: cpuSample,
    history: profilingData.cpuSamples.slice(-20),
    analysis: analyzeCPUUsage(cpuSample)
  });
});

app.post('/leak/simulate', (req, res) => {
  const { type = 'mixed', intensity = 'medium', duration = 30000 } = req.body;
  
  console.log(`🔥 Starting ${type} memory leak simulation (${intensity} intensity)`);
  
  let leakInterval;
  
  const leakFunctions = {
    closure: () => {
      const data = new Array(10000).fill('closure-leak');
      memoryStore.data.push(() => data.length);
    },
    
    reference: () => {
      const key = `ref-${Date.now()}-${Math.random()}`;
      const value = new Array(5000).fill('reference-leak');
      memoryStore.references.set(key, value);
    },
    
    timer: () => {
      const timer = setInterval(() => {
        memoryStore.data.push(new Array(1000).fill('timer-leak'));
      }, 100);
      memoryStore.timers.push(timer);
    },
    
    mixed: () => {
      leakFunctions.closure();
      leakFunctions.reference();
      if (Math.random() > 0.8) leakFunctions.timer();
    }
  };
  
  const intensities = {
    low: 1000,
    medium: 500,
    high: 200,
    extreme: 100
  };
  
  leakInterval = setInterval(() => {
    leakFunctions[type] && leakFunctions[type]();
    
    // Collect memory snapshot during leak
    collectMemorySnapshot();
    
    // Simulate GC pressure
    if (Math.random() > 0.6) {
      simulateGCEvent(Math.random() > 0.7 ? 'major' : 'minor');
    }
  }, intensities[intensity]);
  
  // Stop after duration
  setTimeout(() => {
    clearInterval(leakInterval);
    console.log('🛑 Memory leak simulation stopped');
  }, duration);
  
  res.json({
    message: `Started ${type} memory leak simulation`,
    intensity: intensity,
    duration: duration + 'ms',
    beforeMemory: collectMemorySnapshot()
  });
});

app.get('/profiler/report', (req, res) => {
  const report = generateProfilingReport();
  res.json(report);
});

app.post('/profiler/cleanup', (req, res) => {
  // Clear timers
  memoryStore.timers.forEach(timer => clearInterval(timer));
  memoryStore.timers.length = 0;
  
  // Clear data
  memoryStore.data.length = 0;
  memoryStore.references.clear();
  
  // Force GC if available
  if (global.gc) {
    global.gc();
  }
  
  res.json({
    message: 'Cleanup completed',
    afterMemory: collectMemorySnapshot()
  });
});

// Helper functions
function calculateMemoryTrend() {
  if (profilingData.memorySnapshots.length < 2) return 'insufficient_data';
  
  const recent = profilingData.memorySnapshots.slice(-10);
  const trend = recent[recent.length - 1].heapUsed - recent[0].heapUsed;
  
  if (trend > 10 * 1024 * 1024) return 'increasing'; // 10MB increase
  if (trend < -10 * 1024 * 1024) return 'decreasing';
  return 'stable';
}

function checkMemoryAlerts(snapshot) {
  const alerts = [];
  
  if (snapshot.heapUsed > 100 * 1024 * 1024) { // 100MB
    alerts.push({ type: 'warning', message: 'High heap usage detected' });
  }
  
  if (snapshot.heapUsed > 500 * 1024 * 1024) { // 500MB
    alerts.push({ type: 'critical', message: 'Critical heap usage detected' });
  }
  
  return alerts;
}

function calculateGCStats() {
  const events = profilingData.gcEvents;
  if (events.length === 0) return { totalEvents: 0 };
  
  return {
    totalEvents: events.length,
    minorGCs: events.filter(e => e.type === 'minor').length,
    majorGCs: events.filter(e => e.type === 'major').length,
    averageDuration: events.reduce((sum, e) => sum + e.duration, 0) / events.length
  };
}

function generateGCRecommendations() {
  const stats = calculateGCStats();
  const recommendations = [];
  
  if (stats.majorGCs > stats.minorGCs) {
    recommendations.push('Consider optimizing object lifecycle to reduce major GC pressure');
  }
  
  if (stats.averageDuration > 20) {
    recommendations.push('GC pauses are high, consider heap size optimization');
  }
  
  return recommendations;
}

function calculateHttpStats() {
  const requests = profilingData.httpRequests;
  if (requests.length === 0) return { totalRequests: 0 };
  
  return {
    totalRequests: requests.length,
    averageResponseTime: requests.reduce((sum, req) => sum + req.duration, 0) / requests.length,
    slowRequests: requests.filter(req => req.duration > 100).length,
    errorRate: requests.filter(req => req.statusCode >= 400).length / requests.length
  };
}

function analyzeCPUUsage(sample) {
  return {
    userCpuPercent: (sample.user / 1000000).toFixed(2) + '%',
    systemCpuPercent: (sample.system / 1000000).toFixed(2) + '%',
    loadStatus: sample.loadAverage[0] > 1 ? 'high' : 'normal',
    activeHandlesStatus: sample.activeHandles > 100 ? 'high' : 'normal'
  };
}

function generateProfilingReport() {
  const currentMemory = collectMemorySnapshot();
  
  return {
    timestamp: new Date().toISOString(),
    summary: {
      memoryUsage: {
        current: Math.round(currentMemory.heapUsed / 1024 / 1024) + ' MB',
        trend: calculateMemoryTrend(),
        alerts: checkMemoryAlerts(currentMemory)
      },
      performance: {
        gcStats: calculateGCStats(),
        httpStats: calculateHttpStats(),
        cpuAnalysis: profilingData.cpuSamples.length > 0 ? 
          analyzeCPUUsage(profilingData.cpuSamples[profilingData.cpuSamples.length - 1]) : 
          'No CPU data'
      },
      recommendations: [
        ...generateGCRecommendations(),
        'Monitor memory trends regularly',
        'Consider heap dumps for detailed analysis',
        'Optimize hot code paths identified in profiling'
      ]
    },
    dataCollected: {
      memorySnapshots: profilingData.memorySnapshots.length,
      gcEvents: profilingData.gcEvents.length,
      httpRequests: profilingData.httpRequests.length,
      cpuSamples: profilingData.cpuSamples.length
    }
  };
}

// Start memory collection
setInterval(collectMemorySnapshot, 5000);

app.listen(PORT, () => {
  console.log(`\n✅ X-Profiler Demo Server running on http://localhost:${PORT}`);
  console.log(`🔍 Process ID: ${process.pid}`);
  console.log(`💾 Initial memory:`, collectMemorySnapshot());
  console.log('\n📈 X-Profiler Features Simulated:');
  console.log('  • Memory profiling and trending');
  console.log('  • Garbage collection monitoring');
  console.log('  • HTTP request profiling');
  console.log('  • CPU usage analysis');
  console.log('  • Automated reporting');
  console.log('\n💡 This demo simulates X-Profiler functionality');
  console.log('   For production use, install actual X-Profiler packages');
});

process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down X-Profiler demo...');
  console.log('Final profiling report:');
  console.log(JSON.stringify(generateProfilingReport(), null, 2));
  process.exit(0);
});