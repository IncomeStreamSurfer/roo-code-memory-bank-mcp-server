export interface ValidationResult {
  success: boolean;
  errors: string[];
  data?: any;
}

export interface ValidatedInput<T> {
  isValid: boolean;
  data: T;
  errors: string[];
}

export interface SchemaValidation {
  type: 'string' | 'object' | 'array';
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
}