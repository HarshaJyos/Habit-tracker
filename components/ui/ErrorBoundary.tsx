import React, { ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error inside ErrorBoundary:', error, errorInfo);
  }

  private handleReset = () => {
    (this as any).setState({ hasError: false, error: null });
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex items-center justify-center p-6 w-full h-full min-h-[300px]">
          <div className="bg-white p-8 rounded-loah-lg border border-[#E5E7EB] shadow-md max-w-md w-full text-center flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-[#DDEBE8] flex items-center justify-center border border-[#5FA8A3] shadow-sm animate-pulse">
              <span className="text-2xl font-black text-[#5FA8A3]">L</span>
            </div>
            
            <h3 className="text-xl font-bold text-[#2F4858]">Something went wrong in this section.</h3>
            
            <p className="text-sm text-gray-600">
              Your data is safe, but an unexpected error occurred while loading this view.
            </p>

            {this.state.error && (
              <div className="w-full text-left bg-red-50 border border-red-200 rounded-loah p-3 font-mono text-xs text-red-700 overflow-x-auto max-h-24">
                {this.state.error.message}
              </div>
            )}

            <div className="flex flex-col gap-2 w-full mt-2">
              <button
                onClick={this.handleReset}
                className="bg-[#2F4858] text-white rounded-loah px-5 py-2.5 text-sm font-semibold hover:bg-[#5FA8A3] active:scale-95 transition-all w-full"
              >
                Refresh this section
              </button>
              
              <a
                href={`mailto:support@loah.app?subject=Bug%20Report&body=Error%20Details:%20${encodeURIComponent(this.state.error?.stack || '')}`}
                className="text-xs text-[#5FA8A3] hover:underline"
              >
                Report this issue to support
              </a>
            </div>
          </div>
        </div>
      );
    }

    return (this as any).props.children;
  }
}
export default ErrorBoundary;
