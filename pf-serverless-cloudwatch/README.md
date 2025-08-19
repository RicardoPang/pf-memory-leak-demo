# pf-serverless-cloudwatch

AWS Lambda memory monitoring with CloudWatch integration for serverless memory leak detection and analysis.

## Overview

This project demonstrates memory leak monitoring in serverless environments using:

- **AWS Lambda**: Serverless compute with memory constraints
- **CloudWatch**: Metrics, dashboards, and alerting
- **Custom Metrics**: Application-specific memory tracking
- **Load Testing**: Stress testing Lambda functions for memory leaks
- **Automated Monitoring**: Scheduled memory analysis and reporting

## Architecture

```
├── handlers/
│   ├── memoryLeak.js      # Memory leak simulation function
│   ├── memoryMonitor.js   # Monitoring and analysis function  
│   └── loadTest.js        # Load testing function
├── serverless.yml         # Infrastructure as Code
├── webpack.config.js      # Build configuration
├── test-local.js          # Local testing script
├── load-test.js           # Remote load testing
└── README.md
```

## Features

### Memory Leak Detection
- Multiple leak scenarios (closure, array, object, timer)
- Real-time memory usage tracking
- Custom CloudWatch metrics
- Automatic heap analysis

### Monitoring & Alerting
- CloudWatch dashboard with memory visualizations
- Automated alarms for high memory usage
- Scheduled monitoring every 5 minutes
- Anomaly detection and trend analysis

### Load Testing
- Concurrent Lambda invocations
- Sustained memory pressure testing
- Performance benchmarking
- Memory stress testing within single function

## Installation

1. **Install dependencies:**
```bash
npm install
```

2. **Configure AWS credentials:**
```bash
aws configure
# or set environment variables:
export AWS_ACCESS_KEY_ID=your-access-key
export AWS_SECRET_ACCESS_KEY=your-secret-key
export AWS_DEFAULT_REGION=us-east-1
```

3. **Install Serverless Framework globally (if not already installed):**
```bash
npm install -g serverless
```

## Deployment

### Deploy to Development
```bash
npm run deploy:dev
```

### Deploy to Production
```bash
npm run deploy:prod
```

### Deploy with Custom Configuration
```bash
serverless deploy --stage staging --region us-west-2
```

The deployment will output API Gateway URLs for your endpoints.

## Usage

### Local Testing

Test functions locally before deployment:

```bash
npm test
```

This runs comprehensive local tests for all Lambda functions.

### API Endpoints

After deployment, you'll have these endpoints:

#### Memory Leak Function
```bash
# Trigger memory leaks
POST https://your-api.execute-api.region.amazonaws.com/stage/memory-leak
{
  "scenario": "mixed",     # closure, array, object, timer, mixed
  "count": 50,            # number of leak objects to create
  "iterations": 2         # number of times to run scenario
}

# Get memory statistics
GET https://your-api.execute-api.region.amazonaws.com/stage/memory-stats
```

#### Memory Monitor Function
```bash
# On-demand monitoring
GET https://your-api.execute-api.region.amazonaws.com/stage/monitor
```

#### Load Test Function
```bash
# Start load testing
POST https://your-api.execute-api.region.amazonaws.com/stage/load-test
{
  "testType": "memory_stress",      # memory_stress, concurrent_invocation, sustained_leak
  "duration": 300,                  # test duration in seconds
  "concurrency": 5,                 # concurrent executions
  "scenario": "mixed"               # leak scenario type
}
```

### Load Testing

Run comprehensive load tests against deployed functions:

```bash
# First, update CONFIG.baseUrl in load-test.js with your API Gateway URL
npm run load-test
```

**Specific test types:**
```bash
node load-test.js memory      # Memory leak tests only
node load-test.js monitor     # Monitoring endpoint tests
node load-test.js sustained   # Long-running sustained leak test
```

## CloudWatch Integration

### Dashboards

The deployment creates a CloudWatch dashboard with:

- Memory utilization metrics
- Heap usage trends  
- Error rates and throttles
- Custom memory leak events
- Function duration metrics

**Access:** AWS Console → CloudWatch → Dashboards → `pf-serverless-cloudwatch-{stage}-memory-monitoring`

### Alarms

Automatic alarms are created for:

- **High Memory Usage**: >80% memory utilization
- **Memory Leak Events**: >5 leak events in 10 minutes
- **High Error Rate**: >5 errors in 5 minutes

### Custom Metrics

The application sends custom metrics to CloudWatch:

**Namespace: `Custom/MemoryLeak`**
- `HeapUsed`, `HeapTotal`, `RSS` - Memory usage metrics
- `LeakEvents` - Number of leak scenarios executed
- `ClosureLeaks`, `ArrayLeaks`, `ObjectLeaks`, `TimerLeaks` - Leak type counts

**Namespace: `Custom/MemoryMonitoring`**
- `MemoryAnomaly` - Detected memory anomalies
- `MonitoringExecution` - Monitoring function executions

**Namespace: `Custom/LoadTesting`**
- `TotalInvocations`, `SuccessRate` - Load test metrics
- `AverageExecutionTime`, `TotalMemoryAllocated` - Performance metrics

## Memory Leak Scenarios

### 1. Closure Leaks
Creates functions that maintain references to large arrays, preventing garbage collection.

```javascript
const largeData = new Array(50000).fill('leak-data');
return function() { return largeData.length; };
```

### 2. Array Leaks
Continuously grows arrays with complex objects without bounds checking.

```javascript
globalArray.push(new Array(30000).fill(complexObject));
```

### 3. Object Leaks
Creates circular references between objects containing large data.

```javascript
objA.child = objB;
objB.child = objC;  
objC.child = objA; // Circular reference
```

### 4. Timer Leaks
Sets intervals that keep adding data without cleanup.

```javascript
setInterval(() => {
  globalStorage.push(new Array(5000).fill('timer-data'));
}, 100);
```

## Monitoring & Analysis

### Scheduled Monitoring

The `memoryMonitorFunction` runs every 5 minutes to:

- Collect CloudWatch metrics from the last hour
- Analyze memory usage trends
- Detect anomalies and generate alerts
- Provide recommendations for optimization

### Anomaly Detection

The system automatically detects:

- **Memory Growth**: Heap usage increasing >10% over time
- **High Utilization**: Average memory usage >80%
- **Frequent Leaks**: >10 leak events in 1 hour
- **Slow Execution**: Average response time >10 seconds

### Recommendations

Based on analysis, the system provides recommendations:

- Increase Lambda memory allocation
- Investigate memory leaks in code
- Implement garbage collection monitoring
- Optimize function performance
- Set up additional alerts

## Performance Optimization

### Memory Configuration

Lambda functions are configured with:

- **Memory Leak Function**: 512MB (adjustable based on load)
- **Monitor Function**: 256MB (lightweight monitoring)
- **Load Test Function**: 1024MB (intensive operations)

### Timeout Configuration

- **Memory Leak Function**: 30 seconds
- **Monitor Function**: 15 seconds  
- **Load Test Function**: 15 minutes (for sustained testing)

### Best Practices

1. **Monitor Container Reuse**: Lambda containers may be reused, causing memory to accumulate across invocations
2. **Clean Up Resources**: Always clean up timers, event listeners, and references
3. **Use Appropriate Memory Allocation**: Balance cost vs performance
4. **Implement Circuit Breakers**: Prevent cascade failures from memory issues
5. **Regular Monitoring**: Review CloudWatch dashboards weekly

## Troubleshooting

### Common Issues

**Deployment Fails:**
```bash
# Check AWS credentials
aws sts get-caller-identity

# Check region configuration
serverless info
```

**Function Timeouts:**
```bash
# Increase timeout in serverless.yml
timeout: 60  # seconds
```

**Memory Limits:**
```bash
# Increase memory in serverless.yml
memorySize: 1024  # MB
```

**CloudWatch Permissions:**
```bash
# Verify IAM permissions in serverless.yml
- Effect: Allow
  Action:
    - cloudwatch:PutMetricData
  Resource: '*'
```

### Debugging

**View Function Logs:**
```bash
serverless logs --function memoryLeakFunction --tail
```

**Invoke Function Directly:**
```bash
serverless invoke --function memoryLeakFunction --data '{"scenario":"closure","count":10}'
```

**Local Development:**
```bash
serverless invoke local --function memoryLeakFunction --data '{"scenario":"test"}'
```

## Cost Optimization

### Monitoring Costs

- **CloudWatch Metrics**: ~$0.30 per metric per month
- **CloudWatch Alarms**: $0.10 per alarm per month
- **Dashboard**: $3.00 per month
- **Log Storage**: ~$0.50 per GB per month

### Lambda Costs

- **Requests**: $0.20 per 1M requests
- **Duration**: Based on memory allocation and execution time
- **Memory**: 512MB function costs ~$0.0000008 per 100ms

### Cost Reduction Tips

1. Use appropriate memory allocation (don't over-provision)
2. Implement efficient algorithms to reduce execution time
3. Use reserved concurrency to control costs
4. Archive old CloudWatch logs
5. Use metric filters to reduce custom metrics

## Security Considerations

- IAM roles follow least privilege principle
- No secrets stored in code
- CloudWatch logs contain no sensitive data
- API endpoints use CORS for web access
- Lambda functions run in VPC if needed

## Cleanup

Remove all AWS resources:

```bash
npm run remove
# or
serverless remove
```

This will delete:
- Lambda functions
- API Gateway
- CloudWatch dashboard
- CloudWatch alarms
- IAM roles and policies

## Extensions

### Adding New Metrics

1. Modify handlers to collect new metrics
2. Update `sendMetrics()` functions
3. Add new CloudWatch alarms in `serverless.yml`
4. Update dashboard configuration

### Custom Leak Scenarios

Add new scenarios to `handlers/memoryLeak.js`:

```javascript
const leakScenarios = {
  yourScenario: (count) => {
    // Implement your leak scenario
    return { type: 'yourScenario', count, total: storage.length };
  }
};
```

### Integration with Other Services

- **SNS**: Add notifications for critical alerts
- **SQS**: Queue memory analysis tasks
- **DynamoDB**: Store historical metrics
- **Step Functions**: Orchestrate complex testing workflows

## Contributing

1. Fork the repository
2. Create feature branch
3. Test locally with `npm test`
4. Deploy to development environment
5. Run load tests
6. Submit pull request

## License

MIT License - see LICENSE file for details.