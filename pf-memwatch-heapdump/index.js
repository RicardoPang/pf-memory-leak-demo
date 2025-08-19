// 尝试加载原生模块，如果不可用则降级处理
let memwatch, heapdump;

// 加载 memwatch-next 用于内存泄漏检测
try {
  memwatch = require('memwatch-next');
  console.log('✅ 内存监控模块加载成功');
} catch (e) {
  console.log('⚠️  内存监控模块不可用，使用手动监控模式');
}

// 加载 heapdump 用于生成堆快照
try {
  heapdump = require('heapdump');
  console.log('✅ 堆快照模块加载成功');
} catch (e) {
  console.log('⚠️  堆快照模块不可用，禁用手动导出');
}
const express = require('express');

const app = express();
const PORT = 3001;

// 内存监控配置
let heapDumpCount = 0;  // 堆快照文件计数器

// 自动内存泄漏检测
if (memwatch) {
  memwatch.on('leak', (info) => {
    console.error('🚨 检测到内存泄漏:', info);
    
    // 自动生成堆快照用于分析
    if (heapdump) {
      const filename = `泄漏检测-${Date.now()}-${++heapDumpCount}.heapsnapshot`;
      heapdump.writeSnapshot(filename, (err, filepath) => {
        if (err) {
          console.error('生成堆快照失败:', err);
        } else {
          console.log('💾 堆快照已保存:', filepath);
        }
      });
    } else {
      console.log('跳过堆快照生成（模块不可用）');
    }
  });
} else {
  // 手动内存泄漏检测备用方案
  setInterval(() => {
    const usage = process.memoryUsage();
    const heapUsed = usage.heapUsed / 1024 / 1024;
    if (heapUsed > 100) { // 堆内存超过100MB时告警
      console.warn(`⚠️  高内存使用检测: ${Math.round(heapUsed)}MB`);
    }
  }, 10000);
}

// 内存统计信息监控
if (memwatch) {
  memwatch.on('stats', (stats) => {
    console.log('📊 内存统计:', {
      完整GC次数: stats.num_full_gc,
      增量GC次数: stats.num_inc_gc,
      堆压缩次数: stats.heap_compactions,
      使用趋势: stats.usage_trend,
      估计基线: Math.round(stats.estimated_base / 1024 / 1024) + 'MB',
      当前基线: Math.round(stats.current_base / 1024 / 1024) + 'MB'
    });
  });
} else {
  // 手动统计日志
  setInterval(() => {
    const usage = process.memoryUsage();
    console.log('📊 手动内存统计:', {
      常驻内存: Math.round(usage.rss / 1024 / 1024) + 'MB',
      堆总大小: Math.round(usage.heapTotal / 1024 / 1024) + 'MB',
      堆使用量: Math.round(usage.heapUsed / 1024 / 1024) + 'MB',
      外部内存: Math.round(usage.external / 1024 / 1024) + 'MB'
    });
  }, 30000);
}

// 获取当前内存使用情况
function getMemoryUsage() {
  const usage = process.memoryUsage();
  return {
    rss: Math.round(usage.rss / 1024 / 1024) + 'MB',      // 常驻内存
    heapTotal: Math.round(usage.heapTotal / 1024 / 1024) + 'MB',  // 堆总大小
    heapUsed: Math.round(usage.heapUsed / 1024 / 1024) + 'MB',    // 堆使用量
    external: Math.round(usage.external / 1024 / 1024) + 'MB'     // 外部内存
  };
}

// 主页接口 - 显示可用功能
app.get('/', (req, res) => {
  res.json({
    message: '🧠 Node.js 内存泄漏监控演示',
    memoryUsage: getMemoryUsage(),
    可用接口: {
      '/memory': '查看当前内存使用',
      '/heap-dump': '手动生成堆快照',
      '/leak/closure': '创建闭包内存泄漏',
      '/leak/event-listener': '创建事件监听器泄漏',
      '/leak/timer': '创建定时器泄漏',
      '/leak/array': '创建数组泄漏',
      '/cleanup': '清理所有泄漏'
    }
  });
});

// 内存使用查询接口
app.get('/memory', (req, res) => {
  res.json({
    memoryUsage: getMemoryUsage(),
    timestamp: new Date().toISOString()
  });
});

// 手动生成堆快照接口
app.get('/heap-dump', (req, res) => {
  if (!heapdump) {
    res.json({
      message: '堆快照功能不可用（heapdump模块未安装）',
      suggestion: '请安装heapdump模块或使用Chrome开发者工具进行分析',
      memoryUsage: getMemoryUsage()
    });
    return;
  }
  
  const filename = `手动导出-${Date.now()}.heapsnapshot`;
  heapdump.writeSnapshot(filename, (err, filepath) => {
    if (err) {
      res.status(500).json({ 
        error: '生成堆快照失败', 
        details: err.message 
      });
    } else {
      res.json({ 
        message: '💾 堆快照生成成功',
        filepath: filepath,
        memoryUsage: getMemoryUsage()
      });
    }
  });
});

// 内存泄漏场景模拟
const leakyStorage = [];  // 用于存储泄漏数据的全局数组

// 闭包内存泄漏模拟
app.get('/leak/closure', (req, res) => {
  // 创建闭包泄漏：闭包保持对大数据的引用
  function createLeak() {
    const largeData = new Array(100000).fill('泄漏数据');  // 100K 数据
    return function() {
      return largeData.length;  // 闭包保持对 largeData 的引用
    };
  }
  
  // 创建 10 个泄漏闭包
  for (let i = 0; i < 10; i++) {
    leakyStorage.push(createLeak());
  }
  
  res.json({
    message: '🔪 闭包内存泄漏已创建',
    泄漏数量: 10,
    总泄漏数: leakyStorage.length,
    memoryUsage: getMemoryUsage()
  });
});

const eventEmitters = [];  // 事件发射器存储

// 事件监听器内存泄漏模拟
app.get('/leak/event-listener', (req, res) => {
  const EventEmitter = require('events');
  
  // 创建 5 个事件发射器
  for (let i = 0; i < 5; i++) {
    const emitter = new EventEmitter();
    
    // 添加多个监听器但不清理（造成泄漏）
    for (let j = 0; j < 20; j++) {
      emitter.on('data', (data) => {
        // 保持对大数据的引用
        const largeArray = new Array(10000).fill(data);
        console.log('处理数据量:', largeArray.length);
      });
    }
    
    eventEmitters.push(emitter);
  }
  
  res.json({
    message: '🗣️ 事件监听器内存泄漏已创建',
    发射器数量: 5,
    总发射器数: eventEmitters.length,
    memoryUsage: getMemoryUsage()
  });
});

const timers = [];  // 定时器存储

// 定时器内存泄漏模拟
app.get('/leak/timer', (req, res) => {
  // 创建 10 个定时器，每秒生成大量数据
  for (let i = 0; i < 10; i++) {
    const interval = setInterval(() => {
      // 在定时器中不断生成数据（造成泄漏）
      const data = new Array(50000).fill(`定时器数据-${Date.now()}`);
      leakyStorage.push(data);
    }, 1000);
    
    timers.push(interval);
  }
  
  res.json({
    message: '⏰ 定时器内存泄漏已创建',
    定时器数量: 10,
    总定时器数: timers.length,
    memoryUsage: getMemoryUsage()
  });
});

// 数组内存泄漏模拟
app.get('/leak/array', (req, res) => {
  // 简单的数组增长泄漏：不断向全局数组添加数据
  for (let i = 0; i < 1000; i++) {
    leakyStorage.push(new Array(1000).fill(`数组泄漏-${i}`));
  }
  
  res.json({
    message: '📋 数组内存泄漏已创建',
    添加数组数: 1000,
    总数组数: leakyStorage.length,
    memoryUsage: getMemoryUsage()
  });
});

// 清理所有内存泄漏接口
app.get('/cleanup', (req, res) => {
  // 清理泄漏存储
  leakyStorage.length = 0;
  
  // 清理定时器
  timers.forEach(timer => clearInterval(timer));
  timers.length = 0;
  
  // 清理事件监听器
  eventEmitters.forEach(emitter => emitter.removeAllListeners());
  eventEmitters.length = 0;
  
  // 强制执行垃圾回收（如果可用）
  if (global.gc) {
    global.gc();
    console.log('🗑️ 已强制执行垃圾回收');
  }
  
  res.json({
    message: '✨ 内存清理完成',
    memoryUsage: getMemoryUsage()
  });
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`\n🚀 内存监控服务器运行中: http://localhost:${PORT}`);
  
  const features = [];
  if (memwatch) features.push('自动监控');
  if (heapdump) features.push('堆快照');
  console.log(`📊 监控功能: ${features.length ? features.join(', ') : '手动监控'}`);
  console.log('💾 初始内存使用:', getMemoryUsage());
  console.log('\n📚 使用说明:');
  console.log('  - 访问 http://localhost:3001 查看所有可用接口');
  console.log('  - 使用 curl http://localhost:3001/leak/closure 创建泄漏');
  console.log('  - 使用 curl http://localhost:3001/cleanup 清理泄漏\n');
});

// 优雅关闭处理
process.on('SIGINT', () => {
  console.log('\n\n🛑 正在优雅关闭服务器...');
  
  // 生成最终堆快照（如果可用）
  if (heapdump) {
    console.log('💾 正在生成最终堆快照...');
    const filename = `关闭时导出-${Date.now()}.heapsnapshot`;
    heapdump.writeSnapshot(filename, (err, filepath) => {
      if (!err) {
        console.log('🎉 最终堆快照已保存:', filepath);
      }
      console.log('🚀 服务器已关闭');
      process.exit(0);
    });
  } else {
    console.log('📊 最终内存使用:', getMemoryUsage());
    console.log('🚀 服务器已关闭');
    process.exit(0);
  }
});