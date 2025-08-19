const easyMonitor = require('easy-monitor');
const express = require('express');

// Initialize easy-monitor (opens web interface on localhost:12333)
easyMonitor('Memory Leak Demo - Easy Monitor');

const app = express();
const PORT = 3002;

console.log('🚀 Starting Easy-Monitor Legacy Demo...');
console.log('📊 Easy-Monitor dashboard will be available at: http://localhost:12333');
console.log('🌐 Demo API available at: http://localhost:3002');

// Global storage for memory leaks
const globalStorage = {
  closures: [],
  arrays: [],
  objects: [],
  timers: []
};

// Memory usage helper
function getMemoryUsage() {
  const usage = process.memoryUsage();
  return {
    rss: Math.round(usage.rss / 1024 / 1024) + ' MB',
    heapTotal: Math.round(usage.heapTotal / 1024 / 1024) + ' MB',
    heapUsed: Math.round(usage.heapUsed / 1024 / 1024) + ' MB',
    external: Math.round(usage.external / 1024 / 1024) + ' MB'
  };
}

app.use(express.json());

app.get('/', (req, res) => {
  res.json({
    message: 'Easy-Monitor Legacy Integration Demo',
    dashboardUrl: 'http://localhost:12333',
    memoryUsage: getMemoryUsage(),
    storageStats: {
      closures: globalStorage.closures.length,
      arrays: globalStorage.arrays.length,
      objects: globalStorage.objects.length,
      timers: globalStorage.timers.length
    },
    endpoints: {
      '/memory': 'Current memory usage',
      '/leak/start': 'Start continuous memory leak',
      '/leak/closure': 'Create closure leaks',
      '/leak/array': 'Create array leaks',
      '/leak/object': 'Create object leaks',
      '/cleanup': 'Clear all leaks'
    }
  });
});

app.get('/memory', (req, res) => {
  res.json({
    memoryUsage: getMemoryUsage(),
    storageStats: {
      closures: globalStorage.closures.length,
      arrays: globalStorage.arrays.length,
      objects: globalStorage.objects.length,
      timers: globalStorage.timers.length
    },
    timestamp: new Date().toISOString(),
    processInfo: {
      pid: process.pid,
      uptime: Math.round(process.uptime()) + 's',
      version: process.version
    }
  });
});

// Continuous memory leak
let continuousLeak = null;

app.post('/leak/start', (req, res) => {
  if (continuousLeak) {
    clearInterval(continuousLeak);
  }
  
  continuousLeak = setInterval(() => {
    // Create various types of leaks continuously
    
    // Closure leak
    const largeData = new Array(10000).fill('continuous-leak');
    globalStorage.closures.push(function() {
      return largeData.length;
    });
    
    // Array leak
    globalStorage.arrays.push(new Array(5000).fill({
      id: Math.random(),
      data: 'array-leak-data',
      timestamp: Date.now()
    }));
    
    // Object leak with circular references
    const obj1 = { id: Math.random(), data: new Array(3000).fill('obj1') };
    const obj2 = { id: Math.random(), data: new Array(3000).fill('obj2') };
    obj1.ref = obj2;
    obj2.ref = obj1;
    globalStorage.objects.push(obj1, obj2);
    
    console.log('Continuous leak iteration - Storage sizes:', {
      closures: globalStorage.closures.length,
      arrays: globalStorage.arrays.length,
      objects: globalStorage.objects.length
    });
    
  }, 500); // Every 500ms
  
  res.json({
    message: 'Continuous memory leak started',
    interval: '500ms',
    memoryUsage: getMemoryUsage()
  });
});

app.post('/leak/stop', (req, res) => {
  if (continuousLeak) {
    clearInterval(continuousLeak);
    continuousLeak = null;
  }
  
  res.json({
    message: 'Continuous memory leak stopped',
    memoryUsage: getMemoryUsage()
  });
});

app.post('/leak/closure', (req, res) => {
  const count = req.body.count || 100;
  
  for (let i = 0; i < count; i++) {
    const largeArray = new Array(50000).fill(`closure-${i}`);
    const metadata = { created: Date.now(), id: i };
    
    globalStorage.closures.push(function() {
      return largeArray.length + metadata.id;
    });
  }
  
  res.json({
    message: `Created ${count} closure leaks`,
    totalClosures: globalStorage.closures.length,
    memoryUsage: getMemoryUsage()
  });
});

app.post('/leak/array', (req, res) => {
  const count = req.body.count || 50;
  
  for (let i = 0; i < count; i++) {
    const largeArray = new Array(20000).fill({
      id: i,
      payload: `array-leak-${i}`,
      metadata: {
        created: new Date(),
        random: Math.random(),
        nested: new Array(1000).fill('nested-data')
      }
    });
    
    globalStorage.arrays.push(largeArray);
  }
  
  res.json({
    message: `Created ${count} array leaks`,
    totalArrays: globalStorage.arrays.length,
    memoryUsage: getMemoryUsage()
  });
});

app.post('/leak/object', (req, res) => {
  const count = req.body.count || 30;
  
  for (let i = 0; i < count; i++) {
    // Create complex object with circular references
    const objA = {
      id: `A-${i}`,
      data: new Array(15000).fill(`objectA-${i}`),
      type: 'primary'
    };
    
    const objB = {
      id: `B-${i}`,
      data: new Array(15000).fill(`objectB-${i}`),
      type: 'secondary',
      parent: objA
    };
    
    const objC = {
      id: `C-${i}`,
      data: new Array(15000).fill(`objectC-${i}`),
      type: 'tertiary',
      parent: objB,
      root: objA
    };
    
    // Create circular references
    objA.child = objB;
    objB.child = objC;
    objC.child = objA;
    
    globalStorage.objects.push(objA, objB, objC);
  }
  
  res.json({
    message: `Created ${count} complex object leaks`,
    totalObjects: globalStorage.objects.length,
    memoryUsage: getMemoryUsage()
  });
});

app.post('/cleanup', (req, res) => {
  // Stop continuous leak
  if (continuousLeak) {
    clearInterval(continuousLeak);
    continuousLeak = null;
  }
  
  // Clear timers
  globalStorage.timers.forEach(timer => {
    if (timer && typeof timer.clear === 'function') {
      timer.clear();
    }
  });
  
  // Clear all storage
  globalStorage.closures.length = 0;
  globalStorage.arrays.length = 0;
  globalStorage.objects.length = 0;
  globalStorage.timers.length = 0;
  
  // Force garbage collection if available
  if (global.gc) {
    global.gc();
  }
  
  res.json({
    message: 'Cleanup completed',
    memoryUsage: getMemoryUsage()
  });
});

// Server monitoring endpoints
app.get('/monitor/process', (req, res) => {
  res.json({
    pid: process.pid,
    uptime: process.uptime(),
    versions: process.versions,
    platform: process.platform,
    arch: process.arch,
    memoryUsage: process.memoryUsage(),
    cpuUsage: process.cpuUsage(),
    resourceUsage: process.resourceUsage ? process.resourceUsage() : 'Not available'
  });
});

app.listen(PORT, () => {
  console.log(`\n✅ Server running on http://localhost:${PORT}`);
  console.log(`📊 Easy-Monitor dashboard: http://localhost:12333`);
  console.log(`🔍 Process ID: ${process.pid}`);
  console.log(`💾 Initial memory usage:`, getMemoryUsage());
  
  // Show some startup information
  setTimeout(() => {
    console.log('\n📈 Easy-Monitor Integration Active');
    console.log('Features available:');
    console.log('  • Real-time process monitoring');
    console.log('  • Memory usage tracking');  
    console.log('  • CPU performance metrics');
    console.log('  • Heap analysis');
    console.log('  • Memory leak simulation');
    console.log('\n💡 Access the dashboard to see detailed metrics');
  }, 2000);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down gracefully...');
  
  if (continuousLeak) {
    clearInterval(continuousLeak);
  }
  
  console.log('Final memory usage:', getMemoryUsage());
  process.exit(0);
});