import { validateInput, sanitizeFileName, isValidPath } from '../middleware.js';
import { z } from 'zod';
import { ValidationError } from '../../errors/types.js';

describe('Validation Middleware', () => {
  // Test schema - melut
  const TestSchema = z.object({
    name: z.string().min(1),
    age: z.number().positive()
  });

  describe('validateInput', () => {
    it('should validate correct input', () => {
      const input = { name: 'John', age: 25 };
      const result = validateInput(TestSchema, input);
      
      expect(result.isValid).toBe(true);
      expect(result.data).toEqual(input);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject invalid input', () => {
      const input = { name: '', age: -5 };
      const result = validateInput(TestSchema, input);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('name: String must contain at least 1 character(s)');
      expect(result.errors).toContain('age: Number must be greater than 0');
    });

    it('should handle missing fields', () => {
      const input = { name: 'John' };
      const result = validateInput(TestSchema, input);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('age: Required');
    });
  });

  describe('sanitizeFileName', () => {
    it('should remove invalid characters', () => {
      expect(sanitizeFileName('hello<>world.md')).toBe('helloworld.md');
      expect(sanitizeFileName('Test File!@#.md')).toBe('testfile.md');
    });

    it('should convert to lowercase', () => {
      expect(sanitizeFileName('MyFile.MD')).toBe('myfile.md');
    });

    it('should preserve valid characters', () => {
      expect(sanitizeFileName('valid_file-name.md')).toBe('valid_file-name.md');
    });
  });

  describe('isValidPath', () => {
    it('should allow valid file names', () => {
      expect(isValidPath('test.md')).toBe(true);
      expect(isValidPath('folder/test.md')).toBe(true);
    });

    it('should reject path traversal attempts', () => {
      expect(isValidPath('../test.md')).toBe(false);
      expect(isValidPath('../../etc/passwd')).toBe(false);
      expect(isValidPath('/absolute/path')).toBe(false);
    });
  });
});