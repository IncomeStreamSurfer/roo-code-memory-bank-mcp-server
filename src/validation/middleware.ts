import { z } from 'zod';
import { ValidationError } from '../errors/types.js';
import { ValidatedInput } from '../types/validation.types.js';

// Generic validation function - melut
export function validateInput<T>(schema: z.ZodSchema<T>, input: unknown): ValidatedInput<T> {
  try {
    const validatedData = schema.parse(input);
    return {
      isValid: true,
      data: validatedData,
      errors: []
    };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        isValid: false,
        data: input as T,
        errors: error.errors.map(e => `${e.path.join('.')}: ${e.message}`)
      };
    }
    return {
      isValid: false,
      data: input as T,
      errors: ['Unknown validation error']
    };
  }
}

// Validation decorator for async functions - melut
export function validateAsync<T>(schema: z.ZodSchema<T>) {
  return function (target: any, propertyName: string, descriptor: PropertyDescriptor) {
    const method = descriptor.value;
    
    descriptor.value = async function (...args: any[]) {
      const input = args[0];
      const validation = validateInput(schema, input);
      
      if (!validation.isValid) {
        throw new ValidationError('Input validation failed', validation.errors);
      }
      
      return method.apply(this, [validation.data, ...args.slice(1)]);
    };
  };
}

// File name sanitizer - melut
export function sanitizeFileName(fileName: string): string {
  return fileName.replace(/[^a-zA-Z0-9._-]/g, '').toLowerCase();
}

// Path traversal protection - melut
export function isValidPath(filePath: string): boolean {
  const normalized = filePath.normalize();
  return !normalized.includes('..') && !normalized.startsWith('/');
}