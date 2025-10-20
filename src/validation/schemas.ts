import { z } from 'zod';

export const FileNameSchema = z.string()
  .min(1, 'File name cannot be empty')
  .max(255, 'File name too long')
  .regex(/^[a-zA-Z0-9._-]+\.md$/, 'Invalid file name format');

export const EntrySchema = z.object({
  file_name: FileNameSchema,
  entry: z.string().min(1, 'Entry cannot be empty'),
  section_header: z.string().optional(),
  tags: z.array(z.string()).optional()
});

export const InitializeSchema = z.object({
  project_brief_content: z.string().optional()
});

export const ReadFileSchema = z.object({
  file_name: FileNameSchema
});

export const TagSchema = z.string()
  .min(1, 'Tag cannot be empty')
  .max(50, 'Tag too long')
  .regex(/^[a-zA-Z0-9_-]+$/, 'Invalid tag format');