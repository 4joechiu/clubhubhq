// Error tracking and logging utilities
interface ErrorReport {
  message: string;
  stack?: string;
  url: string;
  lineNumber?: number;
  columnNumber?: number;
  userAgent: string;
  timestamp: string;
  userId?: string;
  sessionId: string;
  buildVersion: string;
  environment: string;
  additionalData?: Record<string, any>;
}

class ErrorTracker {
  private static instance: ErrorTracker;
  private sessionId: string;
  private userId?: string;
  private buildVersion: string;
  private environment: string;
  private errorQueue: ErrorReport[] = [];
  private isOnline: boolean = navigator.onLine;

  constructor() {
    this.sessionId = this.generateSessionId();
    this.buildVersion = import.meta.env.VITE_APP_VERSION || '1.0.0';
    this.environment = import.meta.env.MODE || 'development';
    
    this.setupGlobalErrorHandlers();
    this.setupNetworkMonitoring();
  }

  static getInstance(): ErrorTracker {
    if (!ErrorTracker.instance) {
      ErrorTracker.instance = new ErrorTracker();
    }
    return ErrorTracker.instance;
  }

  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private setupGlobalErrorHandlers() {
    // Handle JavaScript errors
    window.addEventListener('error', (event) => {
      this.captureError({
        message: event.message,
        stack: event.error?.stack,
        url: event.filename || window.location.href,
        lineNumber: event.lineno,
        columnNumber: event.colno,
        type: 'javascript_error'
      });
    });

    // Handle unhandled promise rejections
    window.addEventListener('unhandledrejection', (event) => {
      this.captureError({
        message: `Unhandled Promise Rejection: ${event.reason}`,
        stack: event.reason?.stack,
        url: window.location.href,
        type: 'promise_rejection'
      });
    });

    // Handle React errors (if using error boundary)
    window.addEventListener('react-error', (event: any) => {
      this.captureError({
        message: event.detail.message,
        stack: event.detail.stack,
        url: window.location.href,
        type: 'react_error',
        componentStack: event.detail.componentStack
      });
    });
  }

  private setupNetworkMonitoring() {
    window.addEventListener('online', () => {
      this.isOnline = true;
      this.flushErrorQueue();
    });

    window.addEventListener('offline', () => {
      this.isOnline = false;
    });
  }

  setUserId(userId: string) {
    this.userId = userId;
  }

  captureError(error: {
    message: string;
    stack?: string;
    url?: string;
    lineNumber?: number;
    columnNumber?: number;
    type?: string;
    [key: string]: any;
  }) {
    const errorReport: ErrorReport = {
      message: error.message,
      stack: error.stack,
      url: error.url || window.location.href,
      lineNumber: error.lineNumber,
      columnNumber: error.columnNumber,
      userAgent: navigator.userAgent,
      timestamp: new Date().toISOString(),
      userId: this.userId,
      sessionId: this.sessionId,
      buildVersion: this.buildVersion,
      environment: this.environment,
      additionalData: {
        type: error.type,
        ...Object.fromEntries(
          Object.entries(error).filter(([key]) => 
            !['message', 'stack', 'url', 'lineNumber', 'columnNumber', 'type'].includes(key)
          )
        )
      }
    };

    // Log to console in development
    if (import.meta.env.DEV) {
      console.error('Error captured:', errorReport);
    }

    // Add to queue
    this.errorQueue.push(errorReport);

    // Try to send immediately if online
    if (this.isOnline) {
      this.flushErrorQueue();
    }
  }

  captureException(error: Error, additionalData?: Record<string, any>) {
    this.captureError({
      message: error.message,
      stack: error.stack,
      type: 'exception',
      ...additionalData
    });
  }

  captureMessage(message: string, level: 'info' | 'warning' | 'error' = 'info', additionalData?: Record<string, any>) {
    this.captureError({
      message,
      type: 'message',
      level,
      ...additionalData
    });
  }

  private async flushErrorQueue() {
    if (this.errorQueue.length === 0) return;

    const errorsToSend = [...this.errorQueue];
    this.errorQueue = [];

    try {
      await this.sendErrors(errorsToSend);
    } catch (error) {
      // If sending fails, add errors back to queue
      this.errorQueue.unshift(...errorsToSend);
      console.warn('Failed to send error reports:', error);
    }
  }

  private async sendErrors(errors: ErrorReport[]) {
    // In production, send to your error tracking service
    const endpoint = import.meta.env.VITE_ERROR_ENDPOINT || '/api/errors';
    
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ errors })
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
    } catch (error) {
      // Fallback: store in localStorage for later retry
      this.storeErrorsLocally(errors);
      throw error;
    }
  }

  private storeErrorsLocally(errors: ErrorReport[]) {
    try {
      const stored = localStorage.getItem('pending_errors');
      const existingErrors = stored ? JSON.parse(stored) : [];
      const allErrors = [...existingErrors, ...errors];
      
      // Keep only last 50 errors to prevent localStorage bloat
      const recentErrors = allErrors.slice(-50);
      localStorage.setItem('pending_errors', JSON.stringify(recentErrors));
    } catch (error) {
      console.warn('Failed to store errors locally:', error);
    }
  }

  async retryStoredErrors() {
    try {
      const stored = localStorage.getItem('pending_errors');
      if (!stored) return;

      const errors = JSON.parse(stored);
      if (errors.length === 0) return;

      await this.sendErrors(errors);
      localStorage.removeItem('pending_errors');
    } catch (error) {
      console.warn('Failed to retry stored errors:', error);
    }
  }

  // Performance monitoring
  capturePerformanceMetric(name: string, value: number, additionalData?: Record<string, any>) {
    this.captureMessage(`Performance metric: ${name}`, 'info', {
      metric_name: name,
      metric_value: value,
      type: 'performance',
      ...additionalData
    });
  }

  // User action tracking
  captureUserAction(action: string, additionalData?: Record<string, any>) {
    this.captureMessage(`User action: ${action}`, 'info', {
      action,
      type: 'user_action',
      ...additionalData
    });
  }

  // Network error tracking
  captureNetworkError(url: string, status: number, statusText: string, additionalData?: Record<string, any>) {
    this.captureError({
      message: `Network error: ${status} ${statusText}`,
      url,
      type: 'network_error',
      status,
      statusText,
      ...additionalData
    });
  }
}

// Export singleton instance
export const errorTracker = ErrorTracker.getInstance();

// Convenience functions
export const captureError = (error: Error, additionalData?: Record<string, any>) => {
  errorTracker.captureException(error, additionalData);
};

export const captureMessage = (message: string, level?: 'info' | 'warning' | 'error', additionalData?: Record<string, any>) => {
  errorTracker.captureMessage(message, level, additionalData);
};

export const setUserId = (userId: string) => {
  errorTracker.setUserId(userId);
};

export const captureUserAction = (action: string, additionalData?: Record<string, any>) => {
  errorTracker.captureUserAction(action, additionalData);
};