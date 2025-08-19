const autocannon = require('autocannon');

console.log('🚀 Easy-Monitor Load Testing Suite');
console.log('===================================');

// Test configurations
const TEST_CONFIGS = {
  legacy: {
    url: 'http://localhost:3002',
    name: 'Legacy Easy-Monitor'
  },
  modern: {
    url: 'http://localhost:3003',
    name: 'Modern X-Profiler'
  },
  controller: {
    url: 'http://localhost:3004',
    name: 'Demo Controller'
  }
};

async function testEndpoint(url, path, options = {}) {
  const defaultOptions = {
    url: `${url}${path}`,
    connections: 10,
    duration: 10,
    ...options
  };

  try {
    console.log(`📊 Testing ${url}${path}...`);
    const result = await autocannon(defaultOptions);
    
    return {
      path: path,
      success: true,
      requests: result.requests.total,
      latency: result.latency.mean,
      throughput: result.throughput.mean,
      errors: result.errors
    };
  } catch (error) {
    console.error(`❌ Failed to test ${url}${path}:`, error.message);
    return {
      path: path,
      success: false,
      error: error.message
    };
  }
}

async function testLegacyEasyMonitor() {
  console.log('\n🔍 Testing Legacy Easy-Monitor Endpoints...');
  const { url } = TEST_CONFIGS.legacy;
  
  const tests = [
    await testEndpoint(url, '/', { duration: 5 }),
    await testEndpoint(url, '/memory', { duration: 8 }),
    await testEndpoint(url, '/monitor/process', { duration: 5 }),
  ];

  // Test POST endpoints
  console.log('🔥 Testing memory leak endpoints...');
  const leakTests = [
    await testEndpoint(url, '/leak/closure', { 
      method: 'POST',
      duration: 10,
      connections: 5,
      body: JSON.stringify({ count: 10 }),
      headers: { 'content-type': 'application/json' }
    }),
    await testEndpoint(url, '/leak/array', { 
      method: 'POST',
      duration: 8,
      connections: 3,
      body: JSON.stringify({ count: 5 }),
      headers: { 'content-type': 'application/json' }
    }),
  ];

  return { tests: [...tests, ...leakTests], service: 'legacy' };
}

async function testModernXProfiler() {
  console.log('\n🔍 Testing Modern X-Profiler Endpoints...');
  const { url } = TEST_CONFIGS.modern;
  
  const tests = [
    await testEndpoint(url, '/', { duration: 5 }),
    await testEndpoint(url, '/profiler/memory', { duration: 10 }),
    await testEndpoint(url, '/profiler/gc', { duration: 8 }),
    await testEndpoint(url, '/profiler/http', { duration: 5 }),
    await testEndpoint(url, '/profiler/cpu', { duration: 7 }),
    await testEndpoint(url, '/profiler/report', { duration: 5 }),
  ];

  // Test leak simulation
  console.log('🔥 Testing leak simulation...');
  const leakTest = await testEndpoint(url, '/leak/simulate', {
    method: 'POST',
    duration: 15,
    connections: 3,
    body: JSON.stringify({ 
      type: 'mixed', 
      intensity: 'medium',
      duration: 10000 
    }),
    headers: { 'content-type': 'application/json' }
  });

  return { tests: [...tests, leakTest], service: 'modern' };
}

async function runComparisonTest() {
  console.log('\n⚡ Running Performance Comparison...');
  
  const memoryEndpoints = [
    { name: 'Legacy /memory', url: TEST_CONFIGS.legacy.url + '/memory' },
    { name: 'Modern /profiler/memory', url: TEST_CONFIGS.modern.url + '/profiler/memory' }
  ];

  const comparisonResults = [];
  
  for (const endpoint of memoryEndpoints) {
    try {
      console.log(`📈 Testing ${endpoint.name}...`);
      const result = await autocannon({
        url: endpoint.url,
        connections: 20,
        duration: 15,
        title: endpoint.name
      });
      
      comparisonResults.push({
        name: endpoint.name,
        requests: result.requests.total,
        latency: result.latency.mean,
        throughput: result.throughput.mean,
        errors: result.errors,
        success: true
      });
    } catch (error) {
      comparisonResults.push({
        name: endpoint.name,
        success: false,
        error: error.message
      });
    }
  }

  return comparisonResults;
}

async function runSustainedLeakTest() {
  console.log('\n🔥 Running Sustained Memory Leak Test...');
  
  const sustainedTests = [];
  
  // Test legacy continuous leak
  try {
    console.log('Testing legacy continuous leak...');
    
    // Start continuous leak
    await fetch(TEST_CONFIGS.legacy.url + '/leak/start', { method: 'POST' });
    
    // Load test while leak is running
    const legacyResult = await autocannon({
      url: TEST_CONFIGS.legacy.url + '/memory',
      connections: 10,
      duration: 20,
      title: 'Legacy with Active Leak'
    });
    
    // Stop leak
    await fetch(TEST_CONFIGS.legacy.url + '/leak/stop', { method: 'POST' });
    
    sustainedTests.push({
      service: 'legacy',
      scenario: 'continuous_leak',
      result: legacyResult,
      success: true
    });
    
  } catch (error) {
    sustainedTests.push({
      service: 'legacy',
      scenario: 'continuous_leak',
      success: false,
      error: error.message
    });
  }

  // Test modern leak simulation
  try {
    console.log('Testing modern leak simulation...');
    
    // Start leak simulation
    await fetch(TEST_CONFIGS.modern.url + '/leak/simulate', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ type: 'mixed', intensity: 'high', duration: 25000 })
    });
    
    // Load test while simulation is running
    const modernResult = await autocannon({
      url: TEST_CONFIGS.modern.url + '/profiler/memory',
      connections: 10,
      duration: 20,
      title: 'Modern with Active Leak'
    });
    
    sustainedTests.push({
      service: 'modern',
      scenario: 'leak_simulation',
      result: modernResult,
      success: true
    });
    
  } catch (error) {
    sustainedTests.push({
      service: 'modern',
      scenario: 'leak_simulation',
      success: false,
      error: error.message
    });
  }

  return sustainedTests;
}

function generateReport(results) {
  console.log('\n📋 Load Testing Report');
  console.log('='.repeat(50));
  
  const { legacyResults, modernResults, comparisonResults, sustainedResults } = results;
  
  // Legacy results
  if (legacyResults && legacyResults.tests) {
    console.log('\n🔍 Legacy Easy-Monitor Results:');
    legacyResults.tests.forEach(test => {
      if (test.success) {
        console.log(`  ${test.path}: ${test.requests} requests, ${test.latency.toFixed(2)}ms avg latency`);
      } else {
        console.log(`  ${test.path}: FAILED - ${test.error}`);
      }
    });
  }
  
  // Modern results
  if (modernResults && modernResults.tests) {
    console.log('\n🚀 Modern X-Profiler Results:');
    modernResults.tests.forEach(test => {
      if (test.success) {
        console.log(`  ${test.path}: ${test.requests} requests, ${test.latency.toFixed(2)}ms avg latency`);
      } else {
        console.log(`  ${test.path}: FAILED - ${test.error}`);
      }
    });
  }
  
  // Comparison results
  if (comparisonResults && comparisonResults.length > 0) {
    console.log('\n⚡ Performance Comparison:');
    comparisonResults.forEach(result => {
      if (result.success) {
        console.log(`  ${result.name}:`);
        console.log(`    Requests: ${result.requests}`);
        console.log(`    Avg Latency: ${result.latency.toFixed(2)}ms`);
        console.log(`    Throughput: ${result.throughput.toFixed(2)} bytes/sec`);
      } else {
        console.log(`  ${result.name}: FAILED - ${result.error}`);
      }
    });
  }
  
  // Sustained test results
  if (sustainedResults && sustainedResults.length > 0) {
    console.log('\n🔥 Sustained Leak Test Results:');
    sustainedResults.forEach(result => {
      if (result.success) {
        console.log(`  ${result.service} (${result.scenario}): ${result.result.requests.total} requests`);
      } else {
        console.log(`  ${result.service} (${result.scenario}): FAILED - ${result.error}`);
      }
    });
  }
  
  console.log('\n✅ Load testing completed!');
  console.log('💡 Check the monitoring dashboards for detailed memory analysis during tests');
}

async function runFullTestSuite() {
  console.log('🎯 Starting comprehensive load testing...\n');
  
  const results = {};
  
  try {
    // Test legacy easy-monitor
    results.legacyResults = await testLegacyEasyMonitor();
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Test modern x-profiler
    results.modernResults = await testModernXProfiler();
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Run comparison tests
    results.comparisonResults = await runComparisonTest();
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Run sustained leak tests
    results.sustainedResults = await runSustainedLeakTest();
    
    // Generate comprehensive report
    generateReport(results);
    
  } catch (error) {
    console.error('❌ Error during testing:', error);
  }
}

// Run specific test based on command line argument
const testType = process.argv[2];

if (testType === 'legacy') {
  testLegacyEasyMonitor().then(results => {
    console.log('\n📊 Legacy Test Results:', JSON.stringify(results, null, 2));
  });
} else if (testType === 'modern') {
  testModernXProfiler().then(results => {
    console.log('\n📊 Modern Test Results:', JSON.stringify(results, null, 2));
  });
} else if (testType === 'comparison') {
  runComparisonTest().then(results => {
    console.log('\n📊 Comparison Results:', JSON.stringify(results, null, 2));
  });
} else if (testType === 'sustained') {
  runSustainedLeakTest().then(results => {
    console.log('\n📊 Sustained Test Results:', JSON.stringify(results, null, 2));
  });
} else {
  // Run full suite by default
  runFullTestSuite();
}

module.exports = {
  testLegacyEasyMonitor,
  testModernXProfiler,
  runComparisonTest,
  runSustainedLeakTest,
  runFullTestSuite
};