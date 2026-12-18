import { Component, ErrorInfo, ReactNode } from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  error: Error | null;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('CHITRAM runtime error:', error, info);
  }

  render() {
    if (this.state.error) {
      let displayMessage =
        this.state.error.message || 'An unexpected error occurred while loading the reel.';
      try {
        const parsed = JSON.parse(displayMessage) as { error?: string; operationType?: string };
        if (parsed && typeof parsed.error === 'string') {
          displayMessage = `Live room permission or connection error: ${parsed.error}`;
        }
      } catch {
        // non-JSON error message
      }
      return (
        <div
          style={{
            minHeight: '100dvh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            backgroundColor: '#0E0E11',
            color: '#F3EFE6',
            fontFamily: 'system-ui, sans-serif',
            textAlign: 'center',
          }}
        >
          <p style={{ color: '#E2A83B', fontWeight: 600, marginBottom: '8px' }}>
            CHITRAM Projector Interrupted
          </p>
          <p style={{ color: '#96938B', fontSize: '14px', maxWidth: '420px', marginBottom: '16px' }}>
            {displayMessage}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              backgroundColor: '#E2A83B',
              color: '#0E0E11',
              border: 'none',
              borderRadius: '10px',
              padding: '10px 18px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Reload App
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
