const express = require('express');
const { spawn } = require('child_process');

const app = express();
const PORT = 3004;

console.log('🚀 企业级Node.js内存监控演示');
console.log('================================');

// 可用的监控演示模式
const DEMO_MODES = {
  legacy: {
    file: 'legacy-easy-monitor.js',
    port: 3002,
    dashboard: 'http://localhost:12333',
    description: '传统Easy-Monitor，带Web仪表板'
  },
  modern: {
    file: 'xprofiler-demo.js',
    port: 3003,
    dashboard: 'http://localhost:3003/profiler/report',
    description: '现代X-Profiler架构模拟'
  }
};

let runningProcesses = new Map();  // 运行中的进程映射

app.use(express.json());

// 主控制面板接口
app.get('/', (req, res) => {
  res.json({
    message: '🎮 企业级监控演示控制台',
    description: '内存监控方案对比演示',
    可用模式: DEMO_MODES,
    运行中进程: Array.from(runningProcesses.keys()),
    可用接口: {
      '/start/:mode': '启动演示模式 (legacy/modern)',
      '/stop/:mode': '停止演示模式',
      '/status': '检查所有演示状态',
      '/compare': '对比传统vs现代方案'
    }
  });
});

// 启动监控演示
app.post('/start/:mode', (req, res) => {
  const mode = req.params.mode;
  const demoConfig = DEMO_MODES[mode];
  
  if (!demoConfig) {
    return res.status(400).json({
      error: '无效的模式',
      可用模式: Object.keys(DEMO_MODES)
    });
  }
  
  if (runningProcesses.has(mode)) {
    return res.status(409).json({
      error: '演示已在运行',
      模式: mode,
      进程ID: runningProcesses.get(mode).pid
    });
  }
  
  console.log(`🚀 正在启动 ${mode} 演示...`);
  
  // 启动子进程
  const child = spawn('node', [demoConfig.file], {
    cwd: __dirname,
    stdio: ['pipe', 'pipe', 'pipe'],
    detached: false
  });
  
  // 保存进程信息
  runningProcesses.set(mode, {
    process: child,
    pid: child.pid,
    startTime: Date.now(),
    output: []
  });
  
  // 捕获标准输出
  child.stdout.on('data', (data) => {
    const output = data.toString();
    console.log(`[${mode}] ${output}`);
    
    const processInfo = runningProcesses.get(mode);
    if (processInfo) {
      processInfo.output.push({ 
        type: 'stdout', 
        data: output, 
        timestamp: Date.now() 
      });
    }
  });
  
  // 捕获错误输出
  child.stderr.on('data', (data) => {
    const output = data.toString();
    console.error(`[${mode}] 错误: ${output}`);
    
    const processInfo = runningProcesses.get(mode);
    if (processInfo) {
      processInfo.output.push({ 
        type: 'stderr', 
        data: output, 
        timestamp: Date.now() 
      });
    }
  });
  
  // 处理进程退出
  child.on('close', (code) => {
    console.log(`[${mode}] 进程退出，代码: ${code}`);
    runningProcesses.delete(mode);
  });
  
  // 处理进程错误
  child.on('error', (error) => {
    console.error(`[${mode}] 进程错误:`, error);
    runningProcesses.delete(mode);
  });
  
  res.json({
    message: `已启动 ${mode} 演示`,
    模式: mode,
    进程ID: child.pid,
    配置: demoConfig,
    状态: '启动中'
  });
});

// 停止监控演示
app.post('/stop/:mode', (req, res) => {
  const mode = req.params.mode;
  const processInfo = runningProcesses.get(mode);
  
  if (!processInfo) {
    return res.status(404).json({
      error: '演示未运行',
      模式: mode
    });
  }
  
  console.log(`🛑 正在停止 ${mode} 演示...`);
  
  // 优雅停止进程
  processInfo.process.kill('SIGINT');
  runningProcesses.delete(mode);
  
  res.json({
    message: `已停止 ${mode} 演示`,
    模式: mode,
    运行时长: Date.now() - processInfo.startTime + 'ms'
  });
});

// 检查演示状态
app.get('/status', (req, res) => {
  const status = {};
  
  // 收集所有运行中进程的状态
  for (const [mode, processInfo] of runningProcesses.entries()) {
    status[mode] = {
      进程ID: processInfo.pid,
      启动时间: new Date(processInfo.startTime).toISOString(),
      运行时长: Date.now() - processInfo.startTime + 'ms',
      配置: DEMO_MODES[mode],
      最近输出: processInfo.output.slice(-5) // 最近5条输出
    };
  }
  
  res.json({
    运行中: Object.keys(status),
    详细信息: status,
    可用模式: DEMO_MODES
  });
});

// 对比不同监控方案
app.get('/compare', (req, res) => {
  res.json({
    方案对比: {
      传统_easy_monitor: {
        优点: [
          '集成简单（一行require语句）',
          '内置Web仪表板',
          '实时监控',
          '自动生成堆快照',
          '适合开发和测试'
        ],
        缺点: [
          '不再积极维护',
          '定制选项有限',
          '固定仪表板端口（12333）',
          '基础性能分析能力',
          '不适合大规模生产环境'
        ],
        配置方法: 'const easyMonitor = require("easy-monitor"); easyMonitor("应用名");',
        仪表板: 'http://localhost:12333'
      },
      
      现代_xprofiler: {
        优点: [
          '微服务架构',
          '高度可定制',
          '更好的性能分析',
          '生产环境就绪',
          '高级分析和报告',
          '插件系统可扩展'
        ],
        缺点: [
          '配置更复杂',
          '需要额外配置',
          '高级功能学习曲线',
          '可能需要独立收集器服务'
        ],
        配置方法: '需要 @xprofiler/collector 和 @xprofiler/console 包',
        仪表板: '自定义Web界面或API端点'
      }
    },
    
    使用建议: {
      开发环境: '使用传统easy-monitor快速搭建和测试',
      生产环境: '使用X-Profiler进行全面生产监控',
      迁移策略: '从easy-monitor开始，随需求增长迁移到X-Profiler'
    },
    
    替代方案: [
      'Node.js内置--inspect标志配合Chrome开发工具',
      'PM2配合监控插件',
      'New Relic、DataDog等APM解决方案',
      '使用memwatch-next + heapdump自定义监控'
    ]
  });
});

// 获取演示日志
app.get('/logs/:mode', (req, res) => {
  const mode = req.params.mode;
  const processInfo = runningProcesses.get(mode);
  
  if (!processInfo) {
    return res.status(404).json({
      error: '演示未运行',
      模式: mode
    });
  }
  
  res.json({
    模式: mode,
    进程ID: processInfo.pid,
    日志: processInfo.output,
    日志总数: processInfo.output.length
  });
});

// 清理函数
function cleanup() {
  console.log('\n🧹 正在清理运行中的进程...');
  
  for (const [mode, processInfo] of runningProcesses.entries()) {
    console.log(`停止 ${mode} 演示 (进程ID: ${processInfo.pid})`);
    processInfo.process.kill('SIGINT');
  }
  
  runningProcesses.clear();
  console.log('✅ 所有进程已清理完成');
}

app.listen(PORT, () => {
  console.log(`\n✅ 企业监控演示控制台运行中: http://localhost:${PORT}`);
  console.log('🎮 可用命令:');
  console.log(`   POST http://localhost:${PORT}/start/legacy  - 启动Easy-Monitor演示`);
  console.log(`   POST http://localhost:${PORT}/start/modern  - 启动X-Profiler演示`);
  console.log(`   GET  http://localhost:${PORT}/status        - 检查演示状态`);
  console.log(`   GET  http://localhost:${PORT}/compare       - 对比监控方案`);
  console.log('\n📊 仪表板地址:');
  console.log('   传统Easy-Monitor: http://localhost:12333 (运行时可用)');
  console.log('   现代X-Profiler: http://localhost:3003/profiler/report (运行时可用)');
  console.log('\n💡 使用提示:');
  console.log('   - 访问主页查看所有可用接口');
  console.log('   - 使用 /compare 了解两种方案的区别');
  console.log('   - 先启动一个演示，再访问对应的仪表板\n');
});

// 优雅关闭处理
process.on('SIGINT', () => {
  console.log('\n🛑 收到关闭信号，正在优雅退出...');
  cleanup();
  console.log('👋 企业监控演示控制台已关闭');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 收到终止信号，正在优雅退出...');
  cleanup();
  console.log('👋 企业监控演示控制台已关闭');
  process.exit(0);
});