import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

// Performance monitoring setup
if (typeof performance !== 'undefined' && performance.mark) {
  performance.mark('app-start');
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

// Mark app initialization complete
if (typeof performance !== 'undefined' && performance.mark) {
  performance.mark('app-ready');
  performance.measure('app-initialization', 'app-start', 'app-ready');
}