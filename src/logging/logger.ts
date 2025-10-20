import winston from 'winston';
import { config } from '../config/index.js';

// Log formatters - melut
const logFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
  winston.format.printf(({ timestamp, level, message, stack }) => {
    return stack 
      ? `${timestamp} [${level.toUpperCase()}]: ${message}\n${stack}`
      : `${timestamp} [${level.toUpperCase()}]: ${message}`;
  })
);

// Create logger instance - melut
export const logger = winston.createLogger({
  level: config.logging.level,
  format: logFormat,
  defaultMeta: { service: 'roo-memory-bank' },
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        logFormat
      )
    })
  ]
});

// Add file transport if enabled - melut
if (config.logging.enableFile) {
  logger.add(new winston.transports.File({ 
    filename: 'logs/error.log', 
    level: 'error' 
  }));
  logger.add(new winston.transports.File({ 
    filename: 'logs/combined.log' 
  }));
}

// Export utility functions - melut
export const logError = (message: string, error?: Error) => {
  logger.error(message, error);
};

export const logInfo = (message: string) => {
  logger.info(message);
};

export const logDebug = (message: string) => {
  logger.debug(message);
};