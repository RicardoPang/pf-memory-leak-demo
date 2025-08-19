const AWS = require('aws-sdk');

// AWS服务初始化
const cloudWatch = new AWS.CloudWatch({ region: process.env.REGION });
const lambda = new AWS.Lambda({ region: process.env.REGION });

/**
 * 📊 内存监控函数
 * 用于定时执行和按需监控Lambda函数的内存使用情况
 */
exports.handler = async (event, context) => {
  console.log('📊 内存监控函数被调用:', JSON.stringify(event, null, 2));
  
  try {
    const isScheduled = event.source === 'aws.events';  // 是否为定时调用
    const memoryUsage = process.memoryUsage();           // 获取当前内存使用
    
    // 收集系统指标
    const systemMetrics = {
      时间戳: new Date().toISOString(),
      内存使用: memoryUsage,
      Lambda信息: {
        函数名: context.functionName,
        函数版本: context.functionVersion,
        内存限制MB: context.memoryLimitInMB,
        剩余时间ms: context.getRemainingTimeInMillis()
      }
    };
    
    // 获取CloudWatch指标数据用于分析
    const metricsData = await getCloudWatchMetrics();
    
    // 分析内存趋势
    const analysis = analyzeMemoryTrends(metricsData);
    
    // 发送监控指标
    const monitoringMetrics = [
      { name: '监控执行次数', value: 1, unit: 'Count' },
      { name: '监控器堆使用', value: memoryUsage.heapUsed, unit: 'Bytes' },
      { name: '监控器RSS', value: memoryUsage.rss, unit: 'Bytes' }
    ];
    
    // 如果检测到异常，添加异常指标
    if (analysis.anomalyDetected) {
      monitoringMetrics.push({ name: '内存异常', value: 1, unit: 'Count' });
    }
    
    await sendMetrics(monitoringMetrics);
    
    // 构建响应数据
    const response = {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        message: isScheduled ? '✅ 定时监控完成' : '✅ 按需监控完成',
        系统指标: systemMetrics,
        CloudWatch数据: metricsData,
        分析结果: analysis,
        优化建议: generateRecommendations(analysis)
      })
    };
    
    if (isScheduled) {
      console.log('✅ 定时监控完成:', analysis);
    }
    
    return response;
    
  } catch (error) {
    console.error('❌ 内存监控函数错误:', error);
    
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        error: '内存监控失败',
        message: error.message
      })
    };
  }
};

/**
 * 获取CloudWatch指标数据用于分析
 */
async function getCloudWatchMetrics() {
  const endTime = new Date();
  const startTime = new Date(endTime.getTime() - 60 * 60 * 1000); // 过去一小时
  const functionName = process.env.AWS_LAMBDA_FUNCTION_NAME?.replace('-memoryMonitorFunction', '-memoryLeakFunction');
  
  // 定义需要查询的指标
  const metricQueries = [
    {
      MetricName: 'Duration',
      Namespace: 'AWS/Lambda',
      Dimensions: [{ Name: 'FunctionName', Value: functionName }]
    },
    {
      MetricName: 'MemoryUtilization', 
      Namespace: 'AWS/Lambda',
      Dimensions: [{ Name: 'FunctionName', Value: functionName }]
    },
    {
      MetricName: 'HeapUsed',
      Namespace: 'Custom/MemoryLeak',
      Dimensions: [{ Name: 'FunctionName', Value: functionName }]
    },
    {
      MetricName: 'LeakEvents',
      Namespace: 'Custom/MemoryLeak',
      Dimensions: [{ Name: 'FunctionName', Value: functionName }]
    }
  ];
  
  const results = {};
  
  // 逐个查询指标数据
  for (const metricQuery of metricQueries) {
    try {
      const params = {
        MetricName: metricQuery.MetricName,
        Namespace: metricQuery.Namespace,
        StartTime: startTime,
        EndTime: endTime,
        Period: 300, // 5分钟间隔
        Statistics: ['Average', 'Maximum', 'Sum'],
        Dimensions: metricQuery.Dimensions
      };
      
      const data = await cloudWatch.getMetricStatistics(params).promise();
      results[metricQuery.MetricName] = data.Datapoints.sort((a, b) => a.Timestamp - b.Timestamp);
      
    } catch (error) {
      console.warn(`获取指标 ${metricQuery.MetricName} 失败:`, error.message);
      results[metricQuery.MetricName] = [];
    }
  }
  
  return results;
}

/**
 * 分析内存趋势并检测异常
 */
function analyzeMemoryTrends(metricsData) {
  const analysis = {
    anomalyDetected: false,  // 是否检测到异常
    trends: {},              // 趋势分析
    alerts: [],              // 告警信息
    summary: {}              // 摘要信息
  };
  
  // 分析每个指标
  Object.keys(metricsData).forEach(metricName => {
    const datapoints = metricsData[metricName];
    
    if (datapoints.length === 0) {
      analysis.trends[metricName] = '无数据';
      return;
    }
    
    // 计算趋势
    const values = datapoints.map(dp => dp.Average || dp.Maximum || dp.Sum);
    const trend = calculateTrend(values);
    analysis.trends[metricName] = trend;
    
    // 根据指标类型检测异常
    switch (metricName) {
      case 'MemoryUtilization':
        const avgMemoryUtil = values.reduce((a, b) => a + b, 0) / values.length;
        analysis.summary.平均内存利用率 = avgMemoryUtil;
        
        if (avgMemoryUtil > 80) {
          analysis.anomalyDetected = true;
          analysis.alerts.push({
            type: '高内存使用',
            message: `平均内存利用率为 ${avgMemoryUtil.toFixed(2)}%`,
            severity: '警告'
          });
        }
        break;
        
      case 'HeapUsed':
        const maxHeapUsed = Math.max(...values);
        const avgHeapUsed = values.reduce((a, b) => a + b, 0) / values.length;
        analysis.summary.最大堆使用 = maxHeapUsed;
        analysis.summary.平均堆使用 = avgHeapUsed;
        
        if (trend === '上升' && maxHeapUsed > 100 * 1024 * 1024) { // 100MB
          analysis.anomalyDetected = true;
          analysis.alerts.push({
            type: '堆内存增长',
            message: `堆内存使用持续增长，最大值: ${Math.round(maxHeapUsed / 1024 / 1024)}MB`,
            severity: '警告'
          });
        }
        break;
        
      case 'LeakEvents':
        const totalLeakEvents = values.reduce((a, b) => a + b, 0);
        analysis.summary.总泄漏事件 = totalLeakEvents;
        
        if (totalLeakEvents > 10) {
          analysis.anomalyDetected = true;
          analysis.alerts.push({
            type: '多重泄漏事件',
            message: `过去一小时检测到 ${totalLeakEvents} 个泄漏事件`,
            severity: '严重'
          });
        }
        break;
        
      case 'Duration':
        const avgDuration = values.reduce((a, b) => a + b, 0) / values.length;
        const maxDuration = Math.max(...values);
        analysis.summary.平均执行时间 = avgDuration;
        analysis.summary.最大执行时间 = maxDuration;
        
        if (avgDuration > 10000) { // 10秒
          analysis.alerts.push({
            type: '执行缓慢',
            message: `平均执行时间为 ${avgDuration.toFixed(0)}ms`,
            severity: '警告'
          });
        }
        break;
    }
  });
  
  return analysis;
}

/**
 * 从数值数组中计算趋势
 */
function calculateTrend(values) {
  if (values.length < 2) return '数据不足';
  
  // 将数据分为前后两半部分
  const firstHalf = values.slice(0, Math.floor(values.length / 2));
  const secondHalf = values.slice(Math.floor(values.length / 2));
  
  // 计算各自平均值
  const firstAvg = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
  const secondAvg = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;
  
  // 计算百分比变化
  const percentChange = ((secondAvg - firstAvg) / firstAvg) * 100;
  
  if (percentChange > 10) return '上升';
  if (percentChange < -10) return '下降';
  return '稳定';
}

/**
 * 根据分析结果生成优化建议
 */
function generateRecommendations(analysis) {
  const recommendations = [];
  
  // 根据告警类型生成具体建议
  analysis.alerts.forEach(alert => {
    switch (alert.type) {
      case '高内存使用':
        recommendations.push('建议增加Lambda内存分配或优化内存使用');
        break;
      case '堆内存增长':
        recommendations.push('调查应用代码中的潜在内存泄漏');
        recommendations.push('考虑实现垃圾回收监控');
        break;
      case '多重泄漏事件':
        recommendations.push('紧急：检测到多个内存泄漏事件 - 请检查应用逻辑');
        recommendations.push('考虑在finally块中实现内存清理');
        break;
      case '执行缓慢':
        recommendations.push('优化函数性能以减少执行时间');
        break;
    }
  });
  
  // 通用建议
  if (!analysis.anomalyDetected) {
    recommendations.push('✅ 内存使用显示正常 - 继续监控');
  }
  
  recommendations.push('查看CloudWatch仪表板获取详细指标可视化');
  recommendations.push('为关键内存阈值设置告警');
  
  return recommendations;
}

/**
 * 发送指标数据到CloudWatch
 */
async function sendMetrics(metrics) {
  const params = {
    Namespace: 'Custom/MemoryMonitoring',  // 自定义指标命名空间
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
    console.log('✅ 监控指标已发送到CloudWatch');
  } catch (error) {
    console.error('❌ 发送监控指标失败:', error);
  }
}