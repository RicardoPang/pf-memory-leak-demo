// Load testing script for deployed Lambda functions
const https = require('https');
const http = require('http');

// Configuration - Update these after deployment
const CONFIG = {
  // Replace with your actual API Gateway endpoints after deployment
  baseUrl: 'https://your-api-id.execute-api.us-east-1.amazonaws.com/dev',
  endpoints: {
    memoryLeak: '/memory-leak',
    memoryStats: '/memory-stats',
    monitor: '/monitor',
    loadTest: '/load-test'
  },
  region: 'us-east-1',
  stage: 'dev'
};

// HTTP request helper
function makeRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https:') ? https : http;
    const defaultOptions = {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Lambda-Load-Test/1.0'
      }
    };
    
    const finalOptions = { ...defaultOptions, ...options };
    
    const req = client.request(url, finalOptions, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const parsedData = data ? JSON.parse(data) : {};
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            body: parsedData
          });
        } catch (error) {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            body: data
          });
        }
      });
    });
    
    req.on('error', (error) => {
      reject(error);
    });
    
    if (options.body) {
      req.write(typeof options.body === 'string' ? options.body : JSON.stringify(options.body));
    }
    
    req.end();
  });
}

// Load test configuration
class LoadTester {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.results = {
      startTime: Date.now(),
      tests: [],
      summary: {
        totalRequests: 0,
        successfulRequests: 0,
        failedRequests: 0,
        averageResponseTime: 0,
        totalMemoryAllocated: 0
      }
    };
  }
  
  async runSingleRequest(endpoint, payload = null, method = 'GET') {
    const startTime = Date.now();
    const url = `${this.baseUrl}${endpoint}`;
    
    try {
      const options = { method };
      if (payload) {
        options.body = JSON.stringify(payload);
        options.method = 'POST';
      }
      
      const response = await makeRequest(url, options);
      const duration = Date.now() - startTime;
      
      return {
        success: response.statusCode >= 200 && response.statusCode < 300,
        statusCode: response.statusCode,
        duration,
        response: response.body,
        error: null
      };
      
    } catch (error) {
      return {
        success: false,
        statusCode: 0,
        duration: Date.now() - startTime,
        response: null,
        error: error.message
      };
    }
  }
  
  async runConcurrentRequests(endpoint, payload, concurrency, totalRequests) {
    console.log(`🚀 Running ${totalRequests} requests with concurrency ${concurrency}...`);
    
    const results = [];
    const batches = Math.ceil(totalRequests / concurrency);
    
    for (let batch = 0; batch < batches; batch++) {
      const batchSize = Math.min(concurrency, totalRequests - (batch * concurrency));
      const promises = [];
      
      for (let i = 0; i < batchSize; i++) {
        promises.push(this.runSingleRequest(endpoint, payload, payload ? 'POST' : 'GET'));
      }
      
      const batchResults = await Promise.all(promises);
      results.push(...batchResults);
      
      console.log(`   Batch ${batch + 1}/${batches} completed`);
      
      // Small delay between batches to prevent overwhelming
      if (batch < batches - 1) {
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }
    
    return results;
  }
  
  analyzeResults(testName, results) {
    const successful = results.filter(r => r.success);
    const failed = results.filter(r => !r.success);
    
    const analysis = {
      testName,
      totalRequests: results.length,
      successfulRequests: successful.length,
      failedRequests: failed.length,
      successRate: (successful.length / results.length) * 100,
      averageResponseTime: successful.length > 0 ? 
        successful.reduce((sum, r) => sum + r.duration, 0) / successful.length : 0,
      minResponseTime: successful.length > 0 ? Math.min(...successful.map(r => r.duration)) : 0,
      maxResponseTime: successful.length > 0 ? Math.max(...successful.map(r => r.duration)) : 0,
      errors: failed.map(r => r.error || `HTTP ${r.statusCode}`),
      sampleResponses: successful.slice(0, 3).map(r => r.response)
    };
    
    this.results.tests.push(analysis);
    this.results.summary.totalRequests += analysis.totalRequests;
    this.results.summary.successfulRequests += analysis.successfulRequests;
    this.results.summary.failedRequests += analysis.failedRequests;
    
    return analysis;
  }
  
  printResults(analysis) {
    console.log(`\n📊 Results for ${analysis.testName}:`);
    console.log(`   Total Requests: ${analysis.totalRequests}`);
    console.log(`   Success Rate: ${analysis.successRate.toFixed(1)}%`);
    console.log(`   Average Response Time: ${analysis.averageResponseTime.toFixed(0)}ms`);
    console.log(`   Min/Max Response Time: ${analysis.minResponseTime}ms / ${analysis.maxResponseTime}ms`);
    
    if (analysis.failedRequests > 0) {
      console.log(`   ❌ Failed Requests: ${analysis.failedRequests}`);
      console.log(`   Error Samples: ${analysis.errors.slice(0, 3).join(', ')}`);
    }
    
    if (analysis.sampleResponses.length > 0 && analysis.sampleResponses[0].memoryUsage) {
      const memSample = analysis.sampleResponses[0].memoryUsage;
      if (memSample.increase) {
        console.log(`   💾 Memory Increase Sample: +${Math.round(memSample.increase.heapUsed / 1024 / 1024)}MB heap`);
      }
    }
  }
}

// Memory leak load test
async function runMemoryLeakLoadTest(loadTester) {
  console.log('\n🔥 Memory Leak Load Test');
  console.log('='.repeat(40));
  
  const scenarios = [
    { name: 'Closure Leak', scenario: 'closure', count: 50 },
    { name: 'Array Leak', scenario: 'array', count: 30 },
    { name: 'Object Leak', scenario: 'object', count: 20 },
    { name: 'Mixed Leak', scenario: 'mixed', count: 40 }
  ];
  
  for (const test of scenarios) {
    console.log(`\n🧪 Testing: ${test.name}`);
    
    const results = await loadTester.runConcurrentRequests(
      CONFIG.endpoints.memoryLeak,
      { scenario: test.scenario, count: test.count, iterations: 1 },
      3, // concurrency
      15  // total requests
    );
    
    const analysis = loadTester.analyzeResults(test.name, results);
    loadTester.printResults(analysis);
    
    // Wait between scenarios
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
}

// Sustained leak test
async function runSustainedLeakTest(loadTester) {
  console.log('\n⏱️ Sustained Memory Leak Test');
  console.log('='.repeat(40));
  
  const duration = 300; // 5 minutes
  const interval = 10;  // 10 seconds between requests
  const totalRequests = duration / interval;
  
  console.log(`Running ${totalRequests} requests over ${duration} seconds...`);
  
  const results = [];
  
  for (let i = 0; i < totalRequests; i++) {
    console.log(`   Request ${i + 1}/${totalRequests}`);
    
    const result = await loadTester.runSingleRequest(
      CONFIG.endpoints.memoryLeak,
      { scenario: 'mixed', count: 30 + i, iterations: 1 }
    );
    
    results.push(result);
    
    if (i < totalRequests - 1) {
      await new Promise(resolve => setTimeout(resolve, interval * 1000));
    }
  }
  
  const analysis = loadTester.analyzeResults('Sustained Leak Test', results);
  loadTester.printResults(analysis);
}

// Monitor endpoint test
async function runMonitoringTest(loadTester) {
  console.log('\n🔍 Monitoring Endpoint Test');
  console.log('='.repeat(40));
  
  const results = await loadTester.runConcurrentRequests(
    CONFIG.endpoints.monitor,
    null,
    5,  // concurrency
    20  // total requests
  );
  
  const analysis = loadTester.analyzeResults('Monitoring Test', results);
  loadTester.printResults(analysis);
}

// Memory stats test
async function runMemoryStatsTest(loadTester) {
  console.log('\n📊 Memory Stats Test');
  console.log('='.repeat(40));
  
  const results = await loadTester.runConcurrentRequests(
    CONFIG.endpoints.memoryStats,
    null,
    8,  // concurrency
    30  // total requests
  );
  
  const analysis = loadTester.analyzeResults('Memory Stats Test', results);
  loadTester.printResults(analysis);
}

// Lambda-based load test
async function runLambdaLoadTest(loadTester) {
  console.log('\n⚡ Lambda-based Load Test');
  console.log('='.repeat(40));
  
  const testConfigs = [
    {
      name: 'Memory Stress Test',
      payload: { testType: 'memory_stress', duration: 180, concurrency: 1 }
    },
    {
      name: 'Concurrent Invocation Test',
      payload: { testType: 'concurrent_invocation', duration: 120, concurrency: 5, scenario: 'mixed' }
    }
  ];
  
  for (const config of testConfigs) {
    console.log(`\n🧪 Running: ${config.name}`);
    
    const results = await loadTester.runConcurrentRequests(
      CONFIG.endpoints.loadTest,
      config.payload,
      2,  // concurrency
      4   // total requests
    );
    
    const analysis = loadTester.analyzeResults(config.name, results);
    loadTester.printResults(analysis);
    
    // Longer wait between intensive tests
    await new Promise(resolve => setTimeout(resolve, 5000));
  }
}

// Generate final report
function generateReport(loadTester) {
  console.log('\n📋 Final Load Test Report');
  console.log('='.repeat(50));
  
  const totalDuration = Date.now() - loadTester.results.startTime;
  const summary = loadTester.results.summary;
  
  // Update summary averages
  summary.averageResponseTime = loadTester.results.tests.reduce((sum, test) => 
    sum + (test.averageResponseTime * test.successfulRequests), 0
  ) / summary.successfulRequests;
  
  console.log(`\n📊 Overall Summary:`);
  console.log(`   Total Duration: ${Math.round(totalDuration / 1000)}s`);
  console.log(`   Total Requests: ${summary.totalRequests}`);
  console.log(`   Success Rate: ${((summary.successfulRequests / summary.totalRequests) * 100).toFixed(1)}%`);
  console.log(`   Average Response Time: ${summary.averageResponseTime.toFixed(0)}ms`);
  console.log(`   Failed Requests: ${summary.failedRequests}`);
  
  console.log(`\n📈 Test Breakdown:`);
  loadTester.results.tests.forEach(test => {
    console.log(`   ${test.testName}: ${test.successRate.toFixed(1)}% (${test.successfulRequests}/${test.totalRequests})`);
  });
  
  console.log(`\n💡 Recommendations:`);
  if (summary.successfulRequests / summary.totalRequests < 0.95) {
    console.log(`   • Investigate high error rate (${summary.failedRequests} failures)`);
  }
  
  if (summary.averageResponseTime > 5000) {
    console.log(`   • Consider increasing Lambda memory allocation (current avg: ${summary.averageResponseTime.toFixed(0)}ms)`);
  }
  
  console.log(`   • Review CloudWatch dashboard for detailed metrics`);
  console.log(`   • Monitor memory usage trends over time`);
  console.log(`   • Set up alerts for error rates and response times`);
}

// Main execution
async function runAllLoadTests() {
  console.log('🚀 Lambda Memory Leak Load Testing Suite');
  console.log('==========================================');
  
  // Check configuration
  if (CONFIG.baseUrl.includes('your-api-id')) {
    console.log('\n⚠️  Configuration Required:');
    console.log('   1. Deploy the serverless application: npm run deploy');
    console.log('   2. Update CONFIG.baseUrl in this file with your API Gateway URL');
    console.log('   3. Run this load test again');
    console.log('\n💡 You can find the API URL in the deployment output or AWS Console');
    return;
  }
  
  const loadTester = new LoadTester(CONFIG.baseUrl);
  
  try {
    // Run all test suites
    await runMemoryLeakLoadTest(loadTester);
    await runMonitoringTest(loadTester);
    await runMemoryStatsTest(loadTester);
    await runLambdaLoadTest(loadTester);
    await runSustainedLeakTest(loadTester);
    
    // Generate final report
    generateReport(loadTester);
    
    console.log('\n✅ Load testing completed successfully!');
    console.log('\n🔗 Useful Links:');
    console.log(`   CloudWatch Dashboard: https://console.aws.amazon.com/cloudwatch/home?region=${CONFIG.region}#dashboards:`);
    console.log(`   Lambda Functions: https://console.aws.amazon.com/lambda/home?region=${CONFIG.region}#/functions`);
    
  } catch (error) {
    console.error('\n❌ Load testing failed:', error);
    process.exit(1);
  }
}

// Command line interface
if (require.main === module) {
  const command = process.argv[2];
  const loadTester = new LoadTester(CONFIG.baseUrl);
  
  switch (command) {
    case 'memory':
      runMemoryLeakLoadTest(loadTester);
      break;
    case 'monitor':
      runMonitoringTest(loadTester);
      break;
    case 'stats':
      runMemoryStatsTest(loadTester);
      break;
    case 'lambda':
      runLambdaLoadTest(loadTester);
      break;
    case 'sustained':
      runSustainedLeakTest(loadTester);
      break;
    default:
      runAllLoadTests();
  }
}

module.exports = {
  LoadTester,
  runMemoryLeakLoadTest,
  runSustainedLeakTest,
  runMonitoringTest,
  runMemoryStatsTest,
  runLambdaLoadTest
};