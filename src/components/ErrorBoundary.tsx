import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Something went wrong while loading KLEF Buddy.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('KLEF Buddy ErrorBoundary:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh w-full max-w-[430px] mx-auto bg-[#F5F7FA] flex flex-col items-center justify-center p-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#EAF5FF] text-[#236CA9] flex items-center justify-center mb-4 font-bold text-xl">
            !
          </div>
          <h2 className="font-display text-lg font-bold text-[#202A35] mb-1">
            Unable to load screen
          </h2>
          <p className="text-xs text-[#778391] mb-5 max-w-[280px] break-words">
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 rounded-full bg-[#236CA9] text-white text-sm font-semibold shadow-sm active:scale-[0.98] transition-transform"
          >
            Reload App
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
