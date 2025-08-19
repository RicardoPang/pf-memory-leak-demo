const http = require('http');

async function pressureTest() {
  console.log('🔥 开始压力测试...');

  const tests = [
    { path: '/leak/closure', name: '闭包泄漏' },
    { path: '/leak/array', name: '数组泄漏' },
    { path: '/leak/timer', name: '定时器泄漏' },
    { path: '/leak/event-listener', name: '事件监听器泄漏' },
  ];

  for (let round = 1; round <= 5; round++) {
    console.log(`\n=== 第 ${round} 轮压测 ===`);

    for (const test of tests) {
      console.log(`执行 ${test.name} 测试...`);

      // 并发请求
      const promises = [];
      for (let i = 0; i < 10; i++) {
        promises.push(makeRequest(test.path));
      }

      await Promise.all(promises);

      // 检查内存使用
      const memoryStats = await makeRequest('/memory');
      console.log(`内存使用: ${JSON.stringify(memoryStats.memoryUsage)}`);

      // 等待一秒
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }

  console.log('\n✅ 压力测试完成');
}

function makeRequest(path) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3001,
      path: path,
      method: path === '/memory' ? 'GET' : 'POST',
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          resolve(data);
        }
      });
    });

    req.on('error', reject);
    req.end();
  });
}

// 运行压测
pressureTest().catch(console.error);
