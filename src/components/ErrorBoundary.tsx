import { Component, type ReactNode, type ErrorInfo } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ErrorBoundary] Caught:', error, info.componentStack);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      return (
        <div className="flex min-h-[400px] flex-col items-center justify-center gap-4 px-6 py-16 text-center">
          <div
            className="flex h-14 w-14 items-center justify-center rounded-2xl border-2"
            style={{ borderColor: 'rgba(239,68,68,0.3)', background: 'rgba(239,68,68,0.1)' }}
          >
            <AlertTriangle className="h-7 w-7" style={{ color: '#ef4444' }} strokeWidth={1.75} />
          </div>
          <div className="max-w-md space-y-2">
            <h2 className="text-[18px] font-bold tracking-tight" style={{ color: 'var(--color-text-primary)' }}>
              Something went wrong
            </h2>
            <p className="text-[13px] leading-relaxed" style={{ color: 'var(--color-text-secondary)' }}>
              The application encountered an unexpected error. This has been logged to the console.
              Try refreshing, or navigate back to a known working page.
            </p>
            {this.state.error && (
              <pre
                className="mt-2 max-h-20 overflow-auto rounded-md p-2 text-left font-mono text-[11px] leading-relaxed"
                style={{ background: 'var(--color-surface-elevated)', color: 'var(--color-text-tertiary)' }}
              >
                {this.state.error.message}
              </pre>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={this.handleReset}
              className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-semibold text-white transition-colors hover:opacity-90"
              style={{ background: 'var(--color-accent-teal)' }}
            >
              <RefreshCw className="h-3.5 w-3.5" /> Try again
            </button>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-[12px] font-medium transition-colors hover:bg-[var(--color-surface-elevated)]"
              style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-secondary)' }}
            >
              <Home className="h-3.5 w-3.5" /> Reload app
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
