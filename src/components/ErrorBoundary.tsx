import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('VEXA ErrorBoundary caught:', error, info);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#17121F] text-[#F1EAF3] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl border border-[#D9B978]/40 bg-[#21182C] p-6 text-center space-y-4">
            <h1 className="font-display text-3xl font-semibold text-[#EFD69F]">
              Something interrupted VEXA
            </h1>
            <p className="text-xs text-[#C7B7D4] break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="h-10 rounded-lg bg-[#D9B978] px-5 text-xs font-semibold text-[#17121F] hover:bg-[#EFD69F] cursor-pointer"
            >
              Reload VEXA
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
