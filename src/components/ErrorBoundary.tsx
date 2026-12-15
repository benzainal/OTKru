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
      message: error?.message || 'Ralat tidak dijangka berlaku.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-surface text-on-surface flex items-center justify-center px-4">
          <div className="max-w-md w-full bg-surface-container border border-outline-variant rounded-xl p-6 space-y-4">
            <h1 className="text-lg font-bold text-on-surface">
              Sambungan Tergendala
            </h1>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              Aplikasi mengalami ralat semasa memproses data. Sila muat semula halaman untuk meneruskan.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full h-11 rounded-lg bg-primary-container text-on-primary-container font-semibold text-sm active:scale-95 transition-transform"
            >
              Muat Semula
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
