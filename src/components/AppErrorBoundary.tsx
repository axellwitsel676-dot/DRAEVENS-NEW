import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string | null;
}

export class AppErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    errorMessage: null,
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'Terjadi gangguan tak terduga.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('DRAEVEN App ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#080B09] text-[#E7ECE8] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl border border-[#2A7A53]/55 bg-[#0D1310] p-6 space-y-4 text-center">
            <p className="font-mono text-xs tracking-[0.2em] text-[#6EE7B7]">
              RESONANCE INTERRUPTED
            </p>
            <h1 className="font-serif text-3xl text-[#E7ECE8]">Gangguan Jalur Dimensi</h1>
            <p className="text-xs leading-relaxed text-[#BFC8C1]/85">
              Terjadi kendala saat memuat bagian ini. Muat ulang halaman untuk memulihkan sesi Anda.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-[#2A7A53] bg-[#1D563A] px-5 py-2 text-xs font-medium tracking-[0.14em] text-[#E7ECE8] hover:bg-[#2A7A53]"
            >
              MUAT ULANG PORTAL
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
