import { Component, ReactNode } from "react";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: { componentStack: string }) {
    console.error("ZPad ErrorBoundary caught:", error, info);
  }

  reset = () => this.setState({ hasError: false, error: null });

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div
          className="flex flex-col items-center justify-center h-screen p-8 text-center"
          style={{ background: "var(--zp-bg-0)", color: "var(--zp-text-1)", fontFamily: "var(--font-ui)" }}
        >
          <h2 style={{ fontSize: "1.25rem", marginBottom: 12, color: "var(--zp-accent)" }}>
            Something went wrong
          </h2>
          <p style={{ color: "var(--zp-text-2)", maxWidth: 500, marginBottom: 16, fontSize: "0.875rem" }}>
            {this.state.error?.message ?? "An unexpected error occurred."}
          </p>
          <button
            onClick={this.reset}
            className="zp-glass-2 px-4 py-2 rounded text-sm hover:bg-[var(--zp-hover)] transition-colors"
            style={{ border: "1px solid var(--zp-border-strong)", color: "var(--zp-text-1)" }}
          >
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
