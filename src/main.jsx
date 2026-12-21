import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './styles.css';

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unknown rendering error' };
  }

  componentDidCatch(error) {
    console.error('UCVERSE render error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ minHeight: '100vh', display: 'grid', placeContent: 'center', padding: 24, background: '#090b12', color: '#f4f3fa', fontFamily: 'Arial, sans-serif', textAlign: 'center' }}>
          <h1>UCVERSE hit a problem</h1>
          <p style={{ color: '#aaa6bb' }}>The page started, but something stopped the dashboard from rendering.</p>
          <pre style={{ maxWidth: 600, whiteSpace: 'pre-wrap', color: '#ffb4c4' }}>{this.state.message}</pre>
          <button onClick={() => window.location.reload()} style={{ padding: '12px 18px', border: 0, borderRadius: 10, background: '#a78bfa', color: '#171323', fontWeight: 700 }}>Reload UCVERSE</button>
        </div>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppErrorBoundary><App /></AppErrorBoundary>
  </React.StrictMode>
);