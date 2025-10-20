import { MemoryBankError } from './types.js';
import { MCPResponse } from '../types/mcp.types.js';
import { logError } from '../logging/logger.js';

// Global error handler - melut
export function handleError(error: unknown): MCPResponse {
  logError('Error occurred', error instanceof Error ? error : new Error(String(error)));

  if (error instanceof MemoryBankError) {
    return {
      content: [{ 
        type: "text", 
        text: JSON.stringify({ 
          status: "error", 
          message: error.message,
          code: error.code 
        }, null, 2) 
      }],
      isError: true
    };
  }

  // Unknown error - melut
  return {
    content: [{ 
      type: "text", 
      text: JSON.stringify({ 
        status: "error", 
        message: "Internal server error",
        code: "INTERNAL_ERROR" 
      }, null, 2) 
    }],
    isError: true
  };
}

// Success response helper - melut
export function createSuccessResponse(data: any): MCPResponse {
  return {
    content: [{ 
      type: "text", 
      text: JSON.stringify(data, null, 2) 
    }]
  };
}

// Async error wrapper - melut
export function asyncErrorHandler<T extends any[], R>(
  fn: (...args: T) => Promise<R>
) {
  return async (...args: T): Promise<R | MCPResponse> => {
    try {
      return await fn(...args);
    } catch (error) {
      return handleError(error);
    }
  };
}