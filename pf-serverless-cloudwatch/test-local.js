// Local testing script for Lambda functions
const memoryLeakHandler = require('./handlers/memoryLeak');
const memoryMonitorHandler = require('./handlers/memoryMonitor');
const loadTestHandler = require('./handlers/loadTest');

// Mock AWS environment
process.env.REGION = 'us-east-1';
process.env.STAGE = 'dev';
process.env.AWS_LAMBDA_FUNCTION_NAME = 'pf-serverless-cloudwatch-dev-memoryLeakFunction';

// Mock context object
const createMockContext = (functionName) => ({
  functionName: functionName,
  functionVersion: '$LATEST',
  memoryLimitInMB: 512,
  getRemainingTimeInMillis: () => 30000,
  requestId: `mock-request-${Date.now()}`,
  logGroupName: `/aws/lambda/${functionName}`,
  logStreamName: `2023/01/01/[$LATEST]${Math.random().toString(36).substr(2, 9)}`
});

// Test memory leak function
async function testMemoryLeakFunction() {
  console.log('\n🔥 Testing Memory Leak Function...');
  console.log('=' .repeat(50));
  
  const testCases = [
    {
      name: 'Closure Leak',
      body: { scenario: 'closure', count: 50, iterations: 1 }
    },
    {
      name: 'Array Leak',
      body: { scenario: 'array', count: 30, iterations: 1 }
    },
    {
      name: 'Object Leak',
      body: { scenario: 'object', count: 20, iterations: 1 }
    },
    {
      name: 'Mixed Leak',
      body: { scenario: 'mixed', count: 40, iterations: 2 }
    }
  ];
  
  for (const testCase of testCases) {
    console.log(`\n📊 Testing: ${testCase.name}`);
    
    const event = {
      httpMethod: 'POST',
      body: JSON.stringify(testCase.body),
      headers: { 'Content-Type': 'application/json' }
    };
    
    const context = createMockContext('memoryLeakFunction');
    
    try {
      const startTime = Date.now();
      const result = await memoryLeakHandler.handler(event, context);
      const duration = Date.now() - startTime;
      
      console.log(`✅ Status: ${result.statusCode}`);
      console.log(`⏱️  Duration: ${duration}ms`);
      
      if (result.statusCode === 200) {
        const responseBody = JSON.parse(result.body);
        console.log(`💾 Memory Usage: ${JSON.stringify(responseBody.memoryUsage.increase, null, 2)}`);
        console.log(`📊 Results: ${responseBody.results.length} leak scenarios executed`);
      } else {
        console.log(`❌ Error: ${result.body}`);
      }
      
    } catch (error) {
      console.log(`❌ Exception: ${error.message}`);
    }
    
    // Wait between tests to see memory behavior
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
}

// Test memory stats endpoint
async function testMemoryStats() {
  console.log('\n📊 Testing Memory Stats...');
  console.log('=' .repeat(50));
  
  const event = {
    httpMethod: 'GET',
    path: '/memory-stats'
  };
  
  const context = createMockContext('memoryLeakFunction');
  
  try {
    const result = await memoryLeakHandler.getMemoryStats(event, context);
    console.log(`✅ Status: ${result.statusCode}`);
    
    if (result.statusCode === 200) {
      const responseBody = JSON.parse(result.body);
      console.log('📊 Memory Stats:');
      console.log(`   Heap Used: ${Math.round(responseBody.memoryUsage.heapUsed / 1024 / 1024)}MB`);
      console.log(`   Heap Total: ${Math.round(responseBody.memoryUsage.heapTotal / 1024 / 1024)}MB`);
      console.log(`   RSS: ${Math.round(responseBody.memoryUsage.rss / 1024 / 1024)}MB`);
      console.log('🗂️  Storage Stats:', responseBody.globalStorage);
      console.log(`⏰ Container Age: ${responseBody.containerAge}`);
    }
    
  } catch (error) {
    console.log(`❌ Exception: ${error.message}`);
  }
}

// Test memory monitor function
async function testMemoryMonitor() {
  console.log('\n🔍 Testing Memory Monitor Function...');
  console.log('=' .repeat(50));
  
  // Test scheduled invocation
  console.log('\n📅 Testing Scheduled Invocation:');
  const scheduledEvent = {
    source: 'aws.events',
    'detail-type': 'Scheduled Event',
    detail: {}
  };
  
  const context = createMockContext('memoryMonitorFunction');
  
  try {
    const result = await memoryMonitorHandler.handler(scheduledEvent, context);
    console.log(`✅ Status: ${result.statusCode}`);
    
    if (result.statusCode === 200) {
      const responseBody = JSON.parse(result.body);
      console.log(`📊 Analysis: ${JSON.stringify(responseBody.analysis.summary, null, 2)}`);
      console.log(`🚨 Alerts: ${responseBody.analysis.alerts.length} alerts detected`);
      console.log(`💡 Recommendations: ${responseBody.recommendations.length} recommendations`);
    }
    
  } catch (error) {
    console.log(`❌ Exception: ${error.message}`);
  }
  
  // Test on-demand invocation
  console.log('\n🔍 Testing On-Demand Invocation:');
  const onDemandEvent = {
    httpMethod: 'GET',
    path: '/monitor'
  };
  
  try {
    const result = await memoryMonitorHandler.handler(onDemandEvent, context);
    console.log(`✅ Status: ${result.statusCode}`);
    
  } catch (error) {
    console.log(`❌ Exception: ${error.message}`);
  }
}

// Test load test function
async function testLoadTestFunction() {
  console.log('\n⚡ Testing Load Test Function...');
  console.log('=' .repeat(50));
  
  const testCases = [
    {
      name: 'Memory Stress Test',
      body: { testType: 'memory_stress', duration: 60, concurrency: 1 }
    },
    {
      name: 'Sustained Leak Test',
      body: { testType: 'sustained_leak', duration: 120, concurrency: 1 }
    }
  ];
  
  for (const testCase of testCases) {
    console.log(`\n🧪 Testing: ${testCase.name}`);
    
    const event = {
      httpMethod: 'POST',
      body: JSON.stringify(testCase.body),
      headers: { 'Content-Type': 'application/json' }
    };
    
    const context = createMockContext('loadTestFunction');
    
    try {
      const startTime = Date.now();
      const result = await loadTestHandler.handler(event, context);
      const duration = Date.now() - startTime;
      
      console.log(`✅ Status: ${result.statusCode}`);
      console.log(`⏱️  Duration: ${duration}ms`);
      
      if (result.statusCode === 200) {
        const responseBody = JSON.parse(result.body);
        console.log(`📊 Test Results:`);
        console.log(`   Total Invocations: ${responseBody.results.metrics.totalInvocations}`);
        console.log(`   Success Rate: ${responseBody.results.metrics.successRate?.toFixed(1)}%`);
        console.log(`   Avg Execution Time: ${responseBody.results.metrics.averageExecutionTime?.toFixed(0)}ms`);
      } else {
        console.log(`❌ Error: ${result.body}`);
      }
      
    } catch (error) {
      console.log(`❌ Exception: ${error.message}`);
    }
    
    // Wait between load tests
    await new Promise(resolve => setTimeout(resolve, 3000));
  }
}

// Performance benchmark
async function runPerformanceBenchmark() {
  console.log('\n🏃 Running Performance Benchmark...');
  console.log('=' .repeat(50));
  
  const scenarios = ['closure', 'array', 'object', 'mixed'];
  const counts = [10, 50, 100];
  
  for (const scenario of scenarios) {
    console.log(`\n📊 Benchmarking ${scenario} scenario:`);
    
    for (const count of counts) {
      const event = {
        httpMethod: 'POST',
        body: JSON.stringify({ scenario, count, iterations: 1 }),
        headers: { 'Content-Type': 'application/json' }
      };
      
      const context = createMockContext('memoryLeakFunction');
      
      const startTime = Date.now();
      const initialMemory = process.memoryUsage();
      
      try {
        const result = await memoryLeakHandler.handler(event, context);
        const finalMemory = process.memoryUsage();
        const duration = Date.now() - startTime;
        
        console.log(`   Count ${count}: ${duration}ms, +${Math.round((finalMemory.heapUsed - initialMemory.heapUsed) / 1024 / 1024)}MB`);
        
      } catch (error) {
        console.log(`   Count ${count}: FAILED - ${error.message}`);
      }
    }
  }
}

// Main test runner
async function runAllTests() {
  console.log('🚀 Starting Local Lambda Function Tests');
  console.log('========================================');
  
  try {
    await testMemoryLeakFunction();
    await testMemoryStats();
    await testMemoryMonitor();
    await testLoadTestFunction();
    await runPerformanceBenchmark();
    
    console.log('\n✅ All tests completed successfully!');
    console.log('\n💡 To deploy to AWS:');
    console.log('   npm run deploy');
    console.log('\n💡 To run load tests against deployed functions:');
    console.log('   npm run load-test');
    
  } catch (error) {
    console.error('\n❌ Test suite failed:', error);
    process.exit(1);
  }
}

// Check if running directly
if (require.main === module) {
  runAllTests();
}

module.exports = {
  testMemoryLeakFunction,
  testMemoryStats,
  testMemoryMonitor,
  testLoadTestFunction,
  runPerformanceBenchmark
};