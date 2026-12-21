import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { errorMessage, safeLog } from '../lib/telemetry';
import { BrandMark } from './BrandMark';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  stack: string;
}

/**
 * Last line of defence for React render errors. The fallback itself depends on
 * no data, map or bridge method other than optional logging/restart calls.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '', stack: '' };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      message: errorMessage(error),
      stack: error instanceof Error ? error.stack ?? '' : '',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    safeLog('error', 'react-boundary', error.message, {
      stack: error.stack ?? null,
      componentStack: info.componentStack ?? null,
    });
  }

  private reloadInterface = (): void => {
    window.location.reload();
  };

  private restartApplication = (): void => {
    try {
      window.historyAtlas?.restartApp();
    } catch (error) {
      safeLog('error', 'react-boundary', 'Restart request from fallback failed', {
        message: errorMessage(error),
      });
    }
  };

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children;
    return (
      <main className="fatal-screen" data-testid="renderer-error-screen" role="alert">
        <div className="fatal-glow" aria-hidden="true" />
        <section className="fatal-card">
          <div className="fatal-top">
            <BrandMark size={48} />
            <div className="eyebrow">
              <span className="eyebrow-line" />
              INTERFACE RECOVERY · 界面保护
            </div>
          </div>
          <div className="fatal-icon" aria-hidden="true">
            <AlertTriangle size={25} strokeWidth={1.6} />
          </div>
          <h1>界面遇到意外错误</h1>
          <p className="fatal-lede">
            地图界面在渲染时出现异常，保护页已接管显示。你可以先重新加载界面；若错误反复出现，请重新启动应用。
            诊断信息已写入日志。
          </p>
          <div className="fatal-detail">
            <span>错误摘要</span>
            <code>{this.state.message || '未知渲染错误'}</code>
          </div>
          <div className="fatal-actions">
            <button
              type="button"
              className="fatal-primary"
              data-testid="boundary-reload-button"
              onClick={this.reloadInterface}
            >
              <RotateCcw size={16} aria-hidden="true" />
              重新加载界面
            </button>
            <button
              type="button"
              className="fatal-secondary"
              data-testid="boundary-restart-button"
              onClick={this.restartApplication}
            >
              重新启动应用
            </button>
          </div>
          <div className="fatal-help">
            <p>诊断日志位置：</p>
            <code>%APPDATA%\AngloAmericanHistoryAtlas\logs\main.log</code>
          </div>
        </section>
      </main>
    );
  }
}
