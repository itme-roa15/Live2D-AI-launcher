import type { CorrelationId, TurnId } from '../types/common.js'

export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

export interface LogContext {
  readonly component: string
  readonly correlationId?: CorrelationId
  readonly turnId?: TurnId
  readonly [key: string]: unknown
}

export interface Logger {
  debug(message: string, context?: Partial<LogContext>): void
  info(message: string, context?: Partial<LogContext>): void
  warn(message: string, context?: Partial<LogContext>): void
  error(message: string, context?: Partial<LogContext>): void
  child(defaultContext: Partial<LogContext>): Logger
}

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
}

export function createLogger(
  component: string,
  minLevel: LogLevel = 'debug',
): Logger {
  const baseContext: LogContext = { component }

  function log(level: LogLevel, message: string, context?: Partial<LogContext>): void {
    if (LOG_LEVELS[level] < LOG_LEVELS[minLevel]) return

    const entry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      ...baseContext,
      ...context,
    }

    const method = level === 'error' ? console.error
      : level === 'warn' ? console.warn
      : level === 'debug' ? console.debug
      : console.info

    method(`[${entry.timestamp}] [${level.toUpperCase()}] [${component}]`, message, context ?? '')
  }

  const logger: Logger = {
    debug: (msg, ctx) => log('debug', msg, ctx),
    info: (msg, ctx) => log('info', msg, ctx),
    warn: (msg, ctx) => log('warn', msg, ctx),
    error: (msg, ctx) => log('error', msg, ctx),
    child(defaultContext) {
      const childComponent = defaultContext.component
        ? `${component}:${defaultContext.component}`
        : component
      return createLogger(childComponent, minLevel)
    },
  }

  return logger
}
