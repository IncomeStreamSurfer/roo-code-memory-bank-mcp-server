import { jest } from '@jest/globals';

// Mock file system operations for testing - melut
export const mockFs = {
  access: jest.fn(),
  mkdir: jest.fn(),
  readFile: jest.fn(),
  writeFile: jest.fn(),
  appendFile: jest.fn(),
  readdir: jest.fn(),
  stat: jest.fn()
};

// Mock process for testing - melut
export const mockProcess = {
  cwd: jest.fn(() => '/test/path'),
  exit: jest.fn(),
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'error'
  }
};

// Global test setup - melut
beforeEach(() => {
  // Clear all mocks before each test
  jest.clearAllMocks();
  
  // Reset mock implementations
  mockFs.access.mockResolvedValue(undefined);
  mockFs.mkdir.mockResolvedValue(undefined);
  mockFs.readFile.mockResolvedValue('test content');
  mockFs.writeFile.mockResolvedValue(undefined);
  mockFs.appendFile.mockResolvedValue(undefined);
  mockFs.readdir.mockResolvedValue(['test.md']);
  mockFs.stat.mockResolvedValue({ mtime: new Date() });
  
  mockProcess.cwd.mockReturnValue('/test/path');
});

// Test utilities - melut
export const testHelpers = {
  createMockFile: (name: string, content: string = 'test content') => ({
    name,
    content,
    path: `/test/path/memory-bank/${name}`,
    lastModified: new Date(),
    size: content.length
  }),
  
  createMockEntry: (id: string, content: string = 'test entry') => ({
    id,
    fileName: 'test.md',
    content,
    timestamp: new Date(),
    tags: ['test'],
    wordCount: content.split(' ').length
  }),
  
  delay: (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
};