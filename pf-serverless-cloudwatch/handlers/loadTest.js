const AWS = require('aws-sdk');

const cloudWatch = new AWS.CloudWatch({ region: process.env.REGION });
const lambda = new AWS.Lambda({ region: process.env.REGION });

// Load test function for generating memory pressure
exports.handler = async (event, context) => {
  console.log('Load Test Function invoked:', JSON.stringify(event, null, 2));
  
  const startTime = Date.now();
  
  try {
    const body = typeof event.body === 'string' ? JSON.parse(event.body) : event.body || {};
    const {
      testType = 'memory_stress',
      duration = 300, // 5 minutes
      concurrency = 5,
      scenario = 'mixed'
    } = body;
    
    console.log(`Starting load test: ${testType}, duration: ${duration}s, concurrency: ${concurrency}`);
    
    const results = {
      testType,
      duration,
      concurrency,
      scenario,
      startTime: new Date(startTime).toISOString(),
      executions: [],
      metrics: {
        totalInvocations: 0,
        successfulInvocations: 0,
        failedInvocations: 0,
        totalMemoryAllocated: 0,
        averageExecutionTime: 0,
        peakMemoryUsage: 0
      }
    };
    
    if (testType === 'memory_stress') {
      await runMemoryStressTest(results);
    } else if (testType === 'concurrent_invocation') {
      await runConcurrentInvocationTest(results);
    } else if (testType === 'sustained_leak') {
      await runSustainedLeakTest(results);
    } else {
      throw new Error(`Unknown test type: ${testType}`);
    }
    
    // Calculate final metrics
    calculateFinalMetrics(results);
    
    // Send load test metrics to CloudWatch
    await sendLoadTestMetrics(results);
    
    const totalTime = Date.now() - startTime;
    
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        message: 'Load test completed successfully',
        results,
        loadTestDuration: totalTime + 'ms',
        lambda: {
          functionName: context.functionName,
          memoryLimitInMB: context.memoryLimitInMB,
          remainingTimeInMs: context.getRemainingTimeInMillis()
        }
      })
    };
    
  } catch (error) {
    console.error('Error in load test function:', error);
    
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        error: 'Load test failed',
        message: error.message,
        duration: Date.now() - startTime + 'ms'
      })
    };
  }
};

// Memory stress test - creates memory pressure within single function
async function runMemoryStressTest(results) {
  console.log('Running memory stress test...');
  
  const stressData = [];
  const iterations = 50;
  
  for (let i = 0; i < iterations; i++) {
    const execution = {
      iteration: i + 1,
      startTime: Date.now(),
      memoryBefore: process.memoryUsage()
    };
    
    try {
      // Create various types of memory allocations
      const closureData = [];
      const arrayData = [];
      const objectData = [];
      
      // Closure allocations
      for (let j = 0; j < 20; j++) {
        const largeArray = new Array(10000).fill(`stress-data-${i}-${j}`);
        closureData.push(() => largeArray.length);
      }
      
      // Array allocations
      for (let j = 0; j < 15; j++) {
        arrayData.push(new Array(8000).fill({
          id: j,
          data: `array-stress-${i}-${j}`,
          nested: new Array(500).fill('nested')
        }));
      }
      
      // Object allocations with circular references
      for (let j = 0; j < 10; j++) {
        const obj1 = { id: j, data: new Array(5000).fill('obj1') };
        const obj2 = { id: j + 100, data: new Array(5000).fill('obj2'), ref: obj1 };
        obj1.ref = obj2;
        objectData.push(obj1, obj2);
      }
      
      // Store some data to prevent immediate GC
      stressData.push({ closureData, arrayData, objectData });
      
      execution.memoryAfter = process.memoryUsage();
      execution.memoryIncrease = execution.memoryAfter.heapUsed - execution.memoryBefore.heapUsed;
      execution.duration = Date.now() - execution.startTime;
      execution.success = true;
      
      results.executions.push(execution);
      results.metrics.totalInvocations++;
      results.metrics.successfulInvocations++;
      
      // Small delay to prevent overwhelming
      if (i % 10 === 0) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      
    } catch (error) {
      execution.error = error.message;
      execution.success = false;
      execution.duration = Date.now() - execution.startTime;
      results.executions.push(execution);
      results.metrics.failedInvocations++;
    }
  }
  
  console.log(`Memory stress test completed: ${results.metrics.successfulInvocations} successful, ${results.metrics.failedInvocations} failed`);
}

// Concurrent invocation test - simulates concurrent Lambda executions
async function runConcurrentInvocationTest(results) {
  console.log('Running concurrent invocation test...');
  
  const functionName = process.env.AWS_LAMBDA_FUNCTION_NAME.replace('-loadTestFunction', '-memoryLeakFunction');
  const concurrentPromises = [];
  
  for (let i = 0; i < results.concurrency; i++) {
    const invocationPromise = invokeLambdaFunction(functionName, {
      scenario: results.scenario,
      count: 30,
      iterations: 3
    }, i);
    
    concurrentPromises.push(invocationPromise);
  }
  
  try {
    const concurrentResults = await Promise.allSettled(concurrentPromises);
    
    concurrentResults.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        results.executions.push({
          invocationId: index,
          success: true,
          response: result.value,
          duration: result.value.duration
        });
        results.metrics.successfulInvocations++;
      } else {
        results.executions.push({
          invocationId: index,
          success: false,
          error: result.reason.message
        });
        results.metrics.failedInvocations++;
      }
      
      results.metrics.totalInvocations++;
    });
    
  } catch (error) {
    console.error('Concurrent invocation test error:', error);
  }
}

// Sustained leak test - creates leaks over extended period
async function runSustainedLeakTest(results) {
  console.log('Running sustained leak test...');
  
  const testDuration = Math.min(results.duration * 1000, 600000); // Max 10 minutes
  const interval = 5000; // 5 seconds
  const iterations = Math.floor(testDuration / interval);
  
  const sustainedData = [];
  
  for (let i = 0; i < iterations; i++) {
    const execution = {
      iteration: i + 1,
      startTime: Date.now(),
      memoryBefore: process.memoryUsage()
    };
    
    try {
      // Create sustained memory allocations
      const iterationData = [];
      
      // Progressive memory allocation - gets worse over time
      const allocationSize = 5000 + (i * 1000); // Growing allocation
      
      for (let j = 0; j < 10; j++) {
        const data = {
          id: `sustained-${i}-${j}`,
          payload: new Array(allocationSize).fill(`sustained-leak-${i}-${j}`),
          metadata: {
            iteration: i,
            timestamp: Date.now(),
            nested: new Array(Math.floor(allocationSize / 10)).fill('nested-data')
          }
        };
        
        iterationData.push(data);
      }
      
      sustainedData.push(iterationData);
      
      execution.memoryAfter = process.memoryUsage();
      execution.memoryIncrease = execution.memoryAfter.heapUsed - execution.memoryBefore.heapUsed;
      execution.duration = Date.now() - execution.startTime;
      execution.success = true;
      execution.allocationSize = allocationSize;
      
      results.executions.push(execution);
      results.metrics.successfulInvocations++;
      
      // Wait for next iteration
      if (i < iterations - 1) {
        await new Promise(resolve => setTimeout(resolve, interval - execution.duration));
      }
      
    } catch (error) {
      execution.error = error.message;
      execution.success = false;
      execution.duration = Date.now() - execution.startTime;
      results.executions.push(execution);
      results.metrics.failedInvocations++;
    }
    
    results.metrics.totalInvocations++;
  }
  
  console.log(`Sustained leak test completed: ${iterations} iterations over ${testDuration / 1000}s`);
}

// Invoke Lambda function
async function invokeLambdaFunction(functionName, payload, invocationId) {
  const params = {
    FunctionName: functionName,
    InvocationType: 'RequestResponse',
    Payload: JSON.stringify(payload)
  };
  
  const startTime = Date.now();
  
  try {
    const result = await lambda.invoke(params).promise();
    const duration = Date.now() - startTime;
    
    let responsePayload = {};
    if (result.Payload) {
      responsePayload = JSON.parse(result.Payload);
    }
    
    return {
      invocationId,
      statusCode: result.StatusCode,
      duration,
      payload: responsePayload,
      success: result.StatusCode === 200
    };
    
  } catch (error) {
    return {
      invocationId,
      error: error.message,
      duration: Date.now() - startTime,
      success: false
    };
  }
}

// Calculate final metrics
function calculateFinalMetrics(results) {
  const successfulExecutions = results.executions.filter(e => e.success);
  
  if (successfulExecutions.length > 0) {
    // Calculate averages
    results.metrics.averageExecutionTime = successfulExecutions
      .reduce((sum, e) => sum + (e.duration || 0), 0) / successfulExecutions.length;
    
    // Calculate memory metrics
    const memoryIncreases = successfulExecutions
      .map(e => e.memoryIncrease)
      .filter(increase => increase !== undefined);
    
    if (memoryIncreases.length > 0) {
      results.metrics.totalMemoryAllocated = memoryIncreases.reduce((sum, increase) => sum + increase, 0);
      results.metrics.averageMemoryIncrease = results.metrics.totalMemoryAllocated / memoryIncreases.length;
      results.metrics.peakMemoryUsage = Math.max(...memoryIncreases);
    }
  }
  
  // Success rate
  results.metrics.successRate = (results.metrics.successfulInvocations / results.metrics.totalInvocations) * 100;
}

// Send load test metrics to CloudWatch
async function sendLoadTestMetrics(results) {
  const metrics = [
    { name: 'LoadTestExecution', value: 1, unit: 'Count' },
    { name: 'TotalInvocations', value: results.metrics.totalInvocations, unit: 'Count' },
    { name: 'SuccessfulInvocations', value: results.metrics.successfulInvocations, unit: 'Count' },
    { name: 'FailedInvocations', value: results.metrics.failedInvocations, unit: 'Count' },
    { name: 'SuccessRate', value: results.metrics.successRate, unit: 'Percent' },
    { name: 'AverageExecutionTime', value: results.metrics.averageExecutionTime, unit: 'Milliseconds' }
  ];
  
  if (results.metrics.totalMemoryAllocated) {
    metrics.push(
      { name: 'TotalMemoryAllocated', value: results.metrics.totalMemoryAllocated, unit: 'Bytes' },
      { name: 'AverageMemoryIncrease', value: results.metrics.averageMemoryIncrease, unit: 'Bytes' },
      { name: 'PeakMemoryUsage', value: results.metrics.peakMemoryUsage, unit: 'Bytes' }
    );
  }
  
  const params = {
    Namespace: 'Custom/LoadTesting',
    MetricData: metrics.map(metric => ({
      MetricName: metric.name,
      Value: metric.value,
      Unit: metric.unit || 'Count',
      Dimensions: [
        {
          Name: 'TestType',
          Value: results.testType
        },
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
    console.log('Load test metrics sent to CloudWatch');
  } catch (error) {
    console.error('Failed to send load test metrics:', error);
  }
}