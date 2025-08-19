const AWS = require('aws-sdk');

const cloudWatch = new AWS.CloudWatch({ region: process.env.REGION });

// Global storage for memory leaks (persists during container reuse)
const globalStorage = {
  closures: [],
  arrays: [],
  objects: [],
  timers: [],
  startTime: Date.now()
};

// Memory monitoring utility
function getMemoryUsage() {
  const usage = process.memoryUsage();
  return {
    rss: usage.rss,
    heapTotal: usage.heapTotal,
    heapUsed: usage.heapUsed,
    external: usage.external,
    arrayBuffers: usage.arrayBuffers || 0
  };
}

// Send custom metrics to CloudWatch
async function sendMetrics(metrics) {
  const params = {
    Namespace: 'Custom/MemoryLeak',
    MetricData: metrics.map(metric => ({
      MetricName: metric.name,
      Value: metric.value,
      Unit: metric.unit || 'Count',
      Dimensions: [
        {
          Name: 'FunctionName',
          Value: process.env.AWS_LAMBDA_FUNCTION_NAME || 'local'
        },
        {
          Name: 'Stage',
          Value: process.env.STAGE || 'dev'
        }
      ],
      Timestamp: new Date()
    }))
  };
  
  try {
    await cloudWatch.putMetricData(params).promise();
    console.log('Metrics sent to CloudWatch:', metrics.map(m => `${m.name}: ${m.value}`).join(', '));
  } catch (error) {
    console.error('Failed to send metrics:', error);
  }
}

// Memory leak scenarios
const leakScenarios = {
  closure: (count = 100) => {
    console.log(`Creating ${count} closure leaks...`);
    
    for (let i = 0; i < count; i++) {
      const largeData = new Array(50000).fill(`closure-leak-${i}`);
      const metadata = { id: i, created: Date.now() };
      
      globalStorage.closures.push(function() {
        return largeData.length + metadata.id;
      });
    }
    
    return { type: 'closure', count, total: globalStorage.closures.length };
  },
  
  array: (count = 50) => {
    console.log(`Creating ${count} array leaks...`);
    
    for (let i = 0; i < count; i++) {
      const largeArray = new Array(30000).fill({
        id: i,
        payload: `array-leak-${i}`,
        timestamp: Date.now(),
        metadata: {
          nested: new Array(1000).fill('nested-data'),
          random: Math.random()
        }
      });
      
      globalStorage.arrays.push(largeArray);
    }
    
    return { type: 'array', count, total: globalStorage.arrays.length };
  },
  
  object: (count = 30) => {
    console.log(`Creating ${count} complex object leaks...`);
    
    for (let i = 0; i < count; i++) {
      const objA = {
        id: `A-${i}`,
        data: new Array(20000).fill(`objectA-${i}`),
        type: 'primary'
      };
      
      const objB = {
        id: `B-${i}`,
        data: new Array(20000).fill(`objectB-${i}`),
        type: 'secondary',
        parent: objA
      };
      
      const objC = {
        id: `C-${i}`,
        data: new Array(20000).fill(`objectC-${i}`),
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
    
    return { type: 'object', count, total: globalStorage.objects.length };
  },
  
  timer: (count = 10) => {
    console.log(`Creating ${count} timer leaks...`);
    
    for (let i = 0; i < count; i++) {
      const timer = setInterval(() => {
        // Each timer keeps adding data
        const data = {
          id: Math.random(),
          payload: new Array(5000).fill('timer-data'),
          timestamp: Date.now()
        };
        globalStorage.arrays.push(data);
      }, 100);
      
      globalStorage.timers.push(timer);
      
      // Clear timer after 5 seconds (but reference remains)
      setTimeout(() => clearInterval(timer), 5000);
    }
    
    return { type: 'timer', count, total: globalStorage.timers.length };
  }
};

// Main handler
exports.handler = async (event, context) => {
  console.log('Memory Leak Function invoked:', JSON.stringify(event, null, 2));
  
  const startTime = Date.now();
  const initialMemory = getMemoryUsage();
  
  try {
    // Parse request
    const body = typeof event.body === 'string' ? JSON.parse(event.body) : event.body || {};
    const { scenario = 'mixed', count = 50, iterations = 1 } = body;
    
    console.log(`Executing scenario: ${scenario}, count: ${count}, iterations: ${iterations}`);
    
    const results = [];
    
    // Execute memory leak scenarios
    for (let iteration = 0; iteration < iterations; iteration++) {
      console.log(`Iteration ${iteration + 1}/${iterations}`);
      
      if (scenario === 'mixed') {
        // Execute all scenarios
        results.push(leakScenarios.closure(Math.floor(count * 0.4)));
        results.push(leakScenarios.array(Math.floor(count * 0.3)));
        results.push(leakScenarios.object(Math.floor(count * 0.2)));
        results.push(leakScenarios.timer(Math.floor(count * 0.1)));
      } else if (leakScenarios[scenario]) {
        results.push(leakScenarios[scenario](count));
      } else {
        throw new Error(`Unknown scenario: ${scenario}`);
      }
      
      // Small delay between iterations
      if (iteration < iterations - 1) {
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }
    
    const finalMemory = getMemoryUsage();
    const duration = Date.now() - startTime;
    
    // Calculate memory increase
    const memoryIncrease = {
      rss: finalMemory.rss - initialMemory.rss,
      heapUsed: finalMemory.heapUsed - initialMemory.heapUsed,
      heapTotal: finalMemory.heapTotal - initialMemory.heapTotal
    };
    
    // Send metrics to CloudWatch
    const metrics = [
      { name: 'HeapUsed', value: finalMemory.heapUsed, unit: 'Bytes' },
      { name: 'HeapTotal', value: finalMemory.heapTotal, unit: 'Bytes' },
      { name: 'RSS', value: finalMemory.rss, unit: 'Bytes' },
      { name: 'MemoryIncrease', value: memoryIncrease.heapUsed, unit: 'Bytes' },
      { name: 'LeakEvents', value: results.length, unit: 'Count' },
      { name: 'FunctionDuration', value: duration, unit: 'Milliseconds' }
    ];
    
    // Add storage metrics
    metrics.push(
      { name: 'ClosureLeaks', value: globalStorage.closures.length, unit: 'Count' },
      { name: 'ArrayLeaks', value: globalStorage.arrays.length, unit: 'Count' },
      { name: 'ObjectLeaks', value: globalStorage.objects.length, unit: 'Count' },
      { name: 'TimerLeaks', value: globalStorage.timers.length, unit: 'Count' }
    );
    
    await sendMetrics(metrics);
    
    // Container age
    const containerAge = Date.now() - globalStorage.startTime;
    
    const response = {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'OPTIONS,POST,GET'
      },
      body: JSON.stringify({
        message: 'Memory leak scenario executed',
        scenario: scenario,
        results: results,
        memoryUsage: {
          initial: initialMemory,
          final: finalMemory,
          increase: memoryIncrease
        },
        globalStorage: {
          closures: globalStorage.closures.length,
          arrays: globalStorage.arrays.length,
          objects: globalStorage.objects.length,
          timers: globalStorage.timers.length
        },
        performance: {
          duration: duration + 'ms',
          containerAge: containerAge + 'ms'
        },
        lambda: {
          functionName: context.functionName,
          functionVersion: context.functionVersion,
          memoryLimitInMB: context.memoryLimitInMB,
          remainingTimeInMs: context.getRemainingTimeInMillis()
        }
      })
    };
    
    console.log('Function completed successfully');
    return response;
    
  } catch (error) {
    console.error('Error in memory leak function:', error);
    
    // Send error metrics
    await sendMetrics([
      { name: 'Errors', value: 1, unit: 'Count' },
      { name: 'ErrorDuration', value: Date.now() - startTime, unit: 'Milliseconds' }
    ]);
    
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        error: 'Memory leak function failed',
        message: error.message,
        memoryUsage: getMemoryUsage()
      })
    };
  }
};

// Handle GET requests for memory stats
exports.getMemoryStats = async (event, context) => {
  const memoryUsage = getMemoryUsage();
  const containerAge = Date.now() - globalStorage.startTime;
  
  const metrics = [
    { name: 'HeapUsed', value: memoryUsage.heapUsed, unit: 'Bytes' },
    { name: 'HeapTotal', value: memoryUsage.heapTotal, unit: 'Bytes' },
    { name: 'RSS', value: memoryUsage.rss, unit: 'Bytes' }
  ];
  
  await sendMetrics(metrics);
  
  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
    },
    body: JSON.stringify({
      memoryUsage: memoryUsage,
      globalStorage: {
        closures: globalStorage.closures.length,
        arrays: globalStorage.arrays.length,
        objects: globalStorage.objects.length,
        timers: globalStorage.timers.length
      },
      containerAge: containerAge + 'ms',
      lambda: {
        functionName: context.functionName,
        functionVersion: context.functionVersion,
        memoryLimitInMB: context.memoryLimitInMB,
        remainingTimeInMs: context.getRemainingTimeInMillis()
      }
    })
  };
};