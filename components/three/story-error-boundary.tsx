'use client';

import React from 'react';

interface StoryErrorBoundaryProps {
  fallback: React.ReactNode;
  children: React.ReactNode;
}

interface StoryErrorBoundaryState {
  hasError: boolean;
}

export class StoryErrorBoundary extends React.Component<
  StoryErrorBoundaryProps,
  StoryErrorBoundaryState
> {
  constructor(props: StoryErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): StoryErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(): void {
    // Gracefully show the accessible 2D fallback if WebGL fails.
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}
