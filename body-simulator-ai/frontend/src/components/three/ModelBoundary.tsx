/**
 * Keeps a broken or missing asset from taking the app down: if the loader
 * throws, the stage falls back to the placeholder and everything else — engine,
 * timeline, history — keeps running.
 */
import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  fallback: ReactNode;
  children: ReactNode;
  onError?: (message: string) => void;
}

export class ModelBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.warn("Chargement du modèle 3D impossible :", error.message, info.componentStack);
    this.props.onError?.(error.message);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
