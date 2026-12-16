import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'حدث خطأ غير متوقع.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#120710] text-[#f9f1df] p-6" dir="rtl">
          <div className="max-w-md w-full rounded-xl border border-[#d4af37]/40 bg-[#1e0c1b] p-6 text-center space-y-4">
            <h2 className="text-xl font-bold text-[#f3d97d]">حدث خطأ في التطبيق</h2>
            <p className="text-sm text-[#e8d9be]/80 break-words">
              يرجى إعادة تحميل الصفحة أو المحاولة مرة أخرى.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-lg bg-[#d4af37] text-[#1a0918] font-bold text-sm hover:bg-[#e5c14a] transition-colors cursor-pointer"
            >
              إعادة تحميل الصفحة
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
