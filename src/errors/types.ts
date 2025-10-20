export class MemoryBankError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500
  ) {
    super(message);
    this.name = 'MemoryBankError';
  }
}

export class ValidationError extends MemoryBankError {
  constructor(message: string, public details?: string[]) {
    super(message, 'VALIDATION_ERROR', 400);
    this.name = 'ValidationError';
  }
}

export class FileNotFoundError extends MemoryBankError {
  constructor(fileName: string) {
    super(`File not found: ${fileName}`, 'FILE_NOT_FOUND', 404);
    this.name = 'FileNotFoundError';
  }
}

export class FileAccessError extends MemoryBankError {
  constructor(fileName: string, operation: string) {
    super(`Cannot ${operation} file: ${fileName}`, 'FILE_ACCESS_ERROR', 403);
    this.name = 'FileAccessError';
  }
}

export class ConfigError extends MemoryBankError {
  constructor(message: string) {
    super(message, 'CONFIG_ERROR', 500);
    this.name = 'ConfigError';
  }
}