import React from 'react';
import { RotateCcw, AlertTriangle } from 'lucide-react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error) {
    console.error('Franco Flow ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-cream flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-sand rounded-xl p-8 text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-full bg-crimson-soft text-crimson flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="font-display text-2xl font-semibold text-royal">
              Something went wrong
            </h1>
            <p className="text-sm text-ink-muted leading-relaxed">
              We hit a snag while loading this section. Refreshing usually resolves it right away.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-royal text-white text-sm font-semibold hover:bg-royal-dark transition"
            >
              <RotateCcw className="w-4 h-4" />
              Reload Franco Flow
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
