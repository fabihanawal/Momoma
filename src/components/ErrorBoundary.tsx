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
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('App ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] p-6 text-center">
          <div className="max-w-md rounded-[8px] border border-[#E2E8F0] bg-white p-8 shadow-sm">
            <h1 className="text-[20px] font-bold text-[#0B2239]">
              দুঃখিত, একটি সমস্যা হয়েছে
            </h1>
            <p className="mt-2 text-[14px] text-slate-600">
              পৃষ্ঠাটি রিলোড করে আবার চেষ্টা করুন। সমস্যা চলমান থাকলে কল করুন: 01795-635872
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 rounded-[6px] bg-[#0A7B5C] px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-[#08634A]"
            >
              পুনরায় লোড করুন
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
