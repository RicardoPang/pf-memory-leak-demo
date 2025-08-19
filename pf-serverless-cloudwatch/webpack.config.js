const path = require('path');

module.exports = {
  target: 'node',
  mode: 'production',
  entry: {
    'handlers/memoryLeak': './handlers/memoryLeak.js',
    'handlers/memoryMonitor': './handlers/memoryMonitor.js',
    'handlers/loadTest': './handlers/loadTest.js'
  },
  output: {
    libraryTarget: 'commonjs2',
    path: path.resolve(__dirname, '.webpack'),
    filename: '[name].js'
  },
  externals: {
    'aws-sdk': 'aws-sdk'
  },
  resolve: {
    extensions: ['.js', '.json']
  },
  module: {
    rules: [
      {
        test: /\.js$/,
        exclude: /node_modules/,
        use: {
          loader: 'babel-loader',
          options: {
            presets: [
              ['@babel/preset-env', {
                targets: {
                  node: '18'
                }
              }]
            ]
          }
        }
      }
    ]
  },
  optimization: {
    minimize: false // Keep readable for debugging
  }
};