// Try to load native modules, fallback if not available
let memwatch, heapdump;
try {
  memwatch = require('memwatch-next');
  console.log('✅ memwatch-next loaded successfully');
} catch (e) {
  console.log('⚠️  memwatch-next not available, using manual monitoring');
}

try {
  heapdump = require('heapdump');
  console.log('✅ heapdump loaded successfully');
} catch (e) {
  console.log('⚠️  heapdump not available, heap dumps disabled');
}

console.log('Memory Leak Scenarios Test');
console.log('Initial memory usage:', process.memoryUsage());

// Set up memory monitoring
if (memwatch) {
  memwatch.on('leak', (info) => {
    console.error('\n🚨 MEMORY LEAK DETECTED:', info);
    
    if (heapdump) {
      const filename = `leak-dump-${Date.now()}.heapsnapshot`;
      heapdump.writeSnapshot(filename, (err, filepath) => {
        if (err) {
          console.error('Failed to write heap dump:', err);
        } else {
          console.log('💾 Heap dump saved:', filepath);
        }
      });
    }
  });
}

if (memwatch) {
  memwatch.on('stats', (stats) => {
    const usage = process.memoryUsage();
    console.log('\n📊 Memory Stats:', {
      heapUsed: Math.round(usage.heapUsed / 1024 / 1024) + ' MB',
      heapTotal: Math.round(usage.heapTotal / 1024 / 1024) + ' MB',
      rss: Math.round(usage.rss / 1024 / 1024) + ' MB',
      fullGC: stats.num_full_gc,
      incGC: stats.num_inc_gc,
      trend: stats.usage_trend
    });
  });
} else {
  // Manual memory monitoring
  setInterval(() => {
    const usage = process.memoryUsage();
    console.log('\n📊 Manual Memory Stats:', {
      heapUsed: Math.round(usage.heapUsed / 1024 / 1024) + ' MB',
      heapTotal: Math.round(usage.heapTotal / 1024 / 1024) + ' MB',
      rss: Math.round(usage.rss / 1024 / 1024) + ' MB',
      external: Math.round(usage.external / 1024 / 1024) + ' MB'
    });
  }, 5000);
}

// Scenario 1: Closure Memory Leak
function createClosureLeak() {
  console.log('\n🔍 Scenario 1: Creating Closure Memory Leak...');
  const leaks = [];
  
  function createLeakyFunction() {
    const largeData = new Array(100000).fill('closure-leak-data');
    const someObject = { data: largeData, timestamp: Date.now() };
    
    return function() {
      // This closure keeps a reference to largeData
      return someObject.data.length;
    };
  }
  
  const interval = setInterval(() => {
    for (let i = 0; i < 50; i++) {
      leaks.push(createLeakyFunction());
    }
    console.log('Closure leaks created:', leaks.length);
    
    if (leaks.length > 1000) {
      clearInterval(interval);
      setTimeout(() => createEventListenerLeak(), 2000);
    }
  }, 100);
}

// Scenario 2: Event Listener Memory Leak
function createEventListenerLeak() {
  console.log('\n🔍 Scenario 2: Creating Event Listener Memory Leak...');
  const EventEmitter = require('events');
  const emitters = [];
  
  const interval = setInterval(() => {
    const emitter = new EventEmitter();
    
    // Add multiple listeners that hold onto large data
    for (let i = 0; i < 10; i++) {
      emitter.on('data', function(data) {
        const largeBuffer = Buffer.alloc(50000, `listener-data-${i}`);
        // Keep reference to buffer
        this.buffer = largeBuffer;
      });
    }
    
    emitters.push(emitter);
    console.log('Event emitters created:', emitters.length);
    
    if (emitters.length > 200) {
      clearInterval(interval);
      setTimeout(() => createTimerLeak(), 2000);
    }
  }, 50);
}

// Scenario 3: Timer Memory Leak
function createTimerLeak() {
  console.log('\n🔍 Scenario 3: Creating Timer Memory Leak...');
  const timers = [];
  const globalData = [];
  
  const interval = setInterval(() => {
    const timer = setInterval(() => {
      // Each timer keeps adding data
      const data = {
        id: Math.random(),
        payload: new Array(10000).fill('timer-data'),
        timestamp: Date.now()
      };
      globalData.push(data);
    }, 10);
    
    timers.push(timer);
    console.log('Timers created:', timers.length, 'Data items:', globalData.length);
    
    if (timers.length > 100) {
      clearInterval(interval);
      setTimeout(() => createArrayLeak(), 2000);
    }
  }, 100);
}

// Scenario 4: Array Memory Leak
function createArrayLeak() {
  console.log('\n🔍 Scenario 4: Creating Array Memory Leak...');
  const massiveArray = [];
  
  const interval = setInterval(() => {
    // Continuously grow the array
    for (let i = 0; i < 1000; i++) {
      massiveArray.push({
        id: i,
        data: new Array(1000).fill(`array-item-${i}-${Date.now()}`),
        metadata: {
          created: new Date(),
          random: Math.random(),
          nested: {
            more: new Array(100).fill('nested-data')
          }
        }
      });
    }
    
    console.log('Array size:', massiveArray.length, 'items');
    
    if (massiveArray.length > 50000) {
      clearInterval(interval);
      setTimeout(() => createComplexObjectLeak(), 2000);
    }
  }, 100);
}

// Scenario 5: Complex Object Reference Leak
function createComplexObjectLeak() {
  console.log('\n🔍 Scenario 5: Creating Complex Object Reference Leak...');
  const objects = [];
  
  function createCircularRef() {
    const obj1 = { name: 'object1', data: new Array(5000).fill('data1') };
    const obj2 = { name: 'object2', data: new Array(5000).fill('data2') };
    const obj3 = { name: 'object3', data: new Array(5000).fill('data3') };
    
    // Create circular references
    obj1.ref = obj2;
    obj2.ref = obj3;
    obj3.ref = obj1;
    
    return [obj1, obj2, obj3];
  }
  
  const interval = setInterval(() => {
    for (let i = 0; i < 10; i++) {
      objects.push(...createCircularRef());
    }
    
    console.log('Complex objects created:', objects.length);
    
    if (objects.length > 5000) {
      clearInterval(interval);
      console.log('\n✅ All leak scenarios completed');
      console.log('Final memory usage:', process.memoryUsage());
      
      // Keep the process alive to observe memory behavior
      setTimeout(() => {
        console.log('\n🏁 Test completed. Check heap dumps for analysis.');
        console.log('Memory after 30 seconds:', process.memoryUsage());
      }, 30000);
    }
  }, 200);
}

// Start the leak scenarios
setTimeout(() => {
  createClosureLeak();
}, 1000);

// Handle process exit
process.on('SIGINT', () => {
  console.log('\n🛑 Process interrupted.');
  
  if (heapdump) {
    console.log('Generating final heap dump...');
    const filename = `final-leak-dump-${Date.now()}.heapsnapshot`;
    heapdump.writeSnapshot(filename, (err, filepath) => {
      if (!err) {
        console.log('Final heap dump saved:', filepath);
      }
      process.exit(0);
    });
  } else {
    console.log('Final memory usage:', process.memoryUsage());
    process.exit(0);
  }
});