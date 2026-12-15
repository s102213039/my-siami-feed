"use client";

import React from 'react';

interface FeedErrorBoundaryProps {
  children: React.ReactNode;
}

interface FeedErrorBoundaryState {
  error: Error | null;
}

export default class FeedErrorBoundary extends React.Component<
  FeedErrorBoundaryProps,
  FeedErrorBoundaryState
> {
  state: FeedErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): FeedErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error('Feed section failed:', error);
  }

  render() {
    if (!this.state.error) return this.props.children;

    const offline = typeof navigator !== 'undefined' && !navigator.onLine;

    return (
      <div role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-200">
        <p>{offline ? '沒有網路連線，這一段暫時無法顯示。' : '這一段暫時無法顯示。'}</p>
        <button
          type="button"
          onClick={() => this.setState({ error: null })}
          className="mt-3 text-xs font-semibold text-red-100 underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300/40"
        >
          再試一次
        </button>
      </div>
    );
  }
}
