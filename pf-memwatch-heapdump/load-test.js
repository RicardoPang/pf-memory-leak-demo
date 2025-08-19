const autocannon = require('autocannon');

console.log('🚀 Starting Load Test for Memory Leak Detection...');

const url = 'http://localhost:3001';

async function runLoadTest() {
  console.log('\n📊 Testing memory endpoints under load...\n');

  // Test 1: Basic memory endpoint
  console.log('1️⃣ Testing /memory endpoint...');
  const memoryTest = await autocannon({
    url: `${url}/memory`,
    connections: 10,
    duration: 10,
    title: 'Memory Usage Endpoint'
  });
  console.log('Memory endpoint test completed\n');

  // Wait between tests
  await new Promise(resolve => setTimeout(resolve, 2000));

  // Test 2: Closure leak endpoint
  console.log('2️⃣ Testing closure leak endpoint...');
  const closureTest = await autocannon({
    url: `${url}/leak/closure`,
    connections: 5,
    duration: 15,
    title: 'Closure Leak Test'
  });
  console.log('Closure leak test completed\n');

  await new Promise(resolve => setTimeout(resolve, 2000));

  // Test 3: Array leak endpoint
  console.log('3️⃣ Testing array leak endpoint...');
  const arrayTest = await autocannon({
    url: `${url}/leak/array`,
    connections: 8,
    duration: 10,
    title: 'Array Leak Test'
  });
  console.log('Array leak test completed\n');

  await new Promise(resolve => setTimeout(resolve, 2000));

  // Test 4: Event listener leak endpoint
  console.log('4️⃣ Testing event listener leak endpoint...');
  const eventTest = await autocannon({
    url: `${url}/leak/event-listener`,
    connections: 3,
    duration: 8,
    title: 'Event Listener Leak Test'
  });
  console.log('Event listener leak test completed\n');

  await new Promise(resolve => setTimeout(resolve, 2000));

  // Test 5: Timer leak endpoint
  console.log('5️⃣ Testing timer leak endpoint...');
  const timerTest = await autocannon({
    url: `${url}/leak/timer`,
    connections: 2,
    duration: 5,
    title: 'Timer Leak Test'
  });
  console.log('Timer leak test completed\n');

  // Generate heap dump after load testing
  console.log('💾 Generating heap dump after load test...');
  const response = await fetch(`${url}/heap-dump`);
  const result = await response.json();
  console.log('Heap dump result:', result);

  // Summary
  console.log('\n📋 Load Test Summary:');
  console.log('='.repeat(50));
  console.log(`Memory endpoint - Requests: ${memoryTest.requests.total}, Errors: ${memoryTest.errors}`);
  console.log(`Closure leak - Requests: ${closureTest.requests.total}, Errors: ${closureTest.errors}`);
  console.log(`Array leak - Requests: ${arrayTest.requests.total}, Errors: ${arrayTest.errors}`);
  console.log(`Event leak - Requests: ${eventTest.requests.total}, Errors: ${eventTest.errors}`);
  console.log(`Timer leak - Requests: ${timerTest.requests.total}, Errors: ${timerTest.errors}`);

  console.log('\n🧹 Running cleanup...');
  const cleanupResponse = await fetch(`${url}/cleanup`);
  const cleanupResult = await cleanupResponse.json();
  console.log('Cleanup result:', cleanupResult);

  console.log('\n✅ Load testing completed!');
  console.log('Check the generated heap dumps for memory analysis.');
}

// Custom load test for sustained memory pressure
async function runSustainedTest() {
  console.log('\n🔥 Running sustained memory pressure test...');
  
  const sustainedTest = await autocannon({
    url: `${url}/leak/array`,
    connections: 15,
    duration: 30,
    requests: [
      {
        method: 'GET',
        path: '/leak/array'
      },
      {
        method: 'GET', 
        path: '/leak/closure'
      },
      {
        method: 'GET',
        path: '/memory'
      }
    ],
    title: 'Sustained Memory Pressure Test'
  });

  console.log('\n🎯 Sustained test results:');
  console.log(`Total requests: ${sustainedTest.requests.total}`);
  console.log(`Average latency: ${sustainedTest.latency.mean}ms`);
  console.log(`Errors: ${sustainedTest.errors}`);
}

// Run tests
(async () => {
  try {
    // Check if server is running
    const healthCheck = await fetch(`${url}/`);
    if (!healthCheck.ok) {
      throw new Error('Server not responding');
    }

    console.log('✅ Server is running, starting load tests...');
    
    await runLoadTest();
    await new Promise(resolve => setTimeout(resolve, 5000));
    await runSustainedTest();

  } catch (error) {
    console.error('❌ Error running load test:', error.message);
    console.log('\n💡 Make sure to start the server first:');
    console.log('   npm start');
    console.log('   then run: npm run load-test');
  }
})();

// Export for programmatic use
module.exports = { runLoadTest, runSustainedTest };