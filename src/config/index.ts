export interface AppConfig {
  memoryBank: {
    dirName: string;
    maxFileSize: number;
    allowedExtensions: string[];
  };
  logging: {
    level: string;
    enableFile: boolean;
  };
  validation: {
    strictMode: boolean;
  };
}

// Default configuration - melut
export const config: AppConfig = {
  memoryBank: {
    dirName: process.env.MEMORY_BANK_DIR || 'memory-bank',
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760'), // 10MB default - melut
    allowedExtensions: ['.md', '.txt']
  },
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    enableFile: process.env.ENABLE_FILE_LOGGING === 'true'
  },
  validation: {
    strictMode: process.env.STRICT_MODE !== 'false'
  }
};