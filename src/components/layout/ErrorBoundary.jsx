import { Component } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '../ui/Primitives';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  handleReload = () => {
    this.setState({ hasError: false });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="mt-5 font-display text-2xl font-bold text-obsidian-900 dark:text-white">
            Something went wrong loading this view
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            A temporary network or rendering issue occurred. Reloading the page usually resolves it.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button variant="primary" size="md" onClick={this.handleReload}>
              <RotateCcw className="h-4 w-4" />
              Reload Page
            </Button>
            <Link to="/">
              <Button variant="secondary" size="md" onClick={() => this.setState({ hasError: false })}>
                Go to Home
              </Button>
            </Link>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
