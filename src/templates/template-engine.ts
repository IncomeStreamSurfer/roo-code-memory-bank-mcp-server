import fs from 'fs/promises';
import path from 'path';
import { config } from '../config/index.js';
import { logInfo, logError } from '../logging/logger.js';
import { FileNotFoundError, ValidationError } from '../errors/types.js';

export interface TemplateMetadata {
  name: string;
  description: string;
  version: string;
  author?: string;
  category: 'standard' | 'custom';
  variables: TemplateVariable[];
}

export interface TemplateVariable {
  name: string;
  type: 'string' | 'number' | 'date' | 'boolean';
  description: string;
  required: boolean;
  defaultValue?: any;
}

export interface Template {
  metadata: TemplateMetadata;
  content: string;
}

export interface TemplateContext {
  [key: string]: any;
  timestamp: string;
  date: string;
  user?: string;
}

export class TemplateEngine {
  private templatesPath: string;
  private loadedTemplates: Map<string, Template> = new Map();

  constructor() {
    const basePath = process.cwd();
    this.templatesPath = path.join(basePath, 'templates');
    this.initializeDefaultTemplates(); // Initialize with default templates - melut
  }

  // Template loading and management - melut
  async loadTemplate(templateName: string): Promise<Template> {
    if (this.loadedTemplates.has(templateName)) {
      return this.loadedTemplates.get(templateName)!;
    }

    const templatePath = path.join(this.templatesPath, `${templateName}.json`);
    
    try {
      const templateContent = await fs.readFile(templatePath, 'utf-8');
      const template: Template = JSON.parse(templateContent);
      
      // Validate template structure - melut
      this.validateTemplate(template);
      
      this.loadedTemplates.set(templateName, template);
      logInfo(`Loaded template: ${templateName}`);
      return template;
    } catch (error) {
      logError(`Failed to load template: ${templateName}`, error instanceof Error ? error : new Error(String(error)));
      throw new FileNotFoundError(`template: ${templateName}`);
    }
  }

  async saveTemplate(templateName: string, template: Template): Promise<void> {
    this.validateTemplate(template);
    
    await this.ensureTemplatesDir();
    const templatePath = path.join(this.templatesPath, `${templateName}.json`);
    
    try {
      await fs.writeFile(templatePath, JSON.stringify(template, null, 2));
      this.loadedTemplates.set(templateName, template);
      logInfo(`Saved template: ${templateName}`);
    } catch (error) {
      logError(`Failed to save template: ${templateName}`, error instanceof Error ? error : new Error(String(error)));
      throw error;
    }
  }

  async listTemplates(): Promise<TemplateMetadata[]> {
    await this.ensureTemplatesDir();
    
    try {
      const files = await fs.readdir(this.templatesPath);
      const templateFiles = files.filter(f => f.endsWith('.json'));
      
      const templates: TemplateMetadata[] = [];
      
      for (const file of templateFiles) {
        try {
          const templateName = file.replace('.json', '');
          const template = await this.loadTemplate(templateName);
          templates.push(template.metadata);
        } catch (error) {
          logError(`Failed to load template metadata for: ${file}`, error instanceof Error ? error : new Error(String(error)));
        }
      }
      
      return templates;
    } catch (error) {
      logError('Failed to list templates', error instanceof Error ? error : new Error(String(error)));
      return [];
    }
  }

  // Template processing - melut
  async renderTemplate(templateName: string, context: Partial<TemplateContext> = {}): Promise<string> {
    const template = await this.loadTemplate(templateName);
    
    // Build full context with defaults - melut
    const fullContext: TemplateContext = {
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      date: new Date().toISOString().split('T')[0],
      ...context
    };

    // Validate required variables - melut
    for (const variable of template.metadata.variables) {
      if (variable.required && !(variable.name in fullContext)) {
        throw new ValidationError(`Required template variable missing: ${variable.name}`);
      }
      
      // Apply default values - melut
      if (!(variable.name in fullContext) && variable.defaultValue !== undefined) {
        fullContext[variable.name] = variable.defaultValue;
      }
    }

    return this.processTemplate(template.content, fullContext);
  }

  private processTemplate(content: string, context: TemplateContext): string {
    // Simple template engine with {{variable}} syntax - melut
    let result = content;
    
    Object.entries(context).forEach(([key, value]) => {
      const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
      result = result.replace(regex, String(value));
    });

    // Handle conditional blocks {{#if condition}} content {{/if}} - melut
    result = result.replace(/{{#if\s+(\w+)}}([\s\S]*?){{\/if}}/g, (match, condition, content) => {
      return context[condition] ? content : '';
    });

    // Handle loops {{#each items}} content {{/each}} - melut
    result = result.replace(/{{#each\s+(\w+)}}([\s\S]*?){{\/each}}/g, (match, arrayName, content) => {
      const items = context[arrayName];
      if (Array.isArray(items)) {
        return items.map((item, index) => {
          let itemContent = content;
          itemContent = itemContent.replace(/{{this}}/g, String(item));
          itemContent = itemContent.replace(/{{@index}}/g, String(index));
          return itemContent;
        }).join('');
      }
      return '';
    });

    return result;
  }

  // Validation and utilities - melut
  private validateTemplate(template: Template): void {
    if (!template.metadata || !template.content) {
      throw new ValidationError('Template must have metadata and content');
    }
    
    if (!template.metadata.name || !template.metadata.description) {
      throw new ValidationError('Template metadata must have name and description');
    }
    
    if (!Array.isArray(template.metadata.variables)) {
      throw new ValidationError('Template metadata must have variables array');
    }
  }

  private async ensureTemplatesDir(): Promise<void> {
    try {
      await fs.access(this.templatesPath);
    } catch {
      await fs.mkdir(this.templatesPath, { recursive: true });
      logInfo(`Created templates directory: ${this.templatesPath}`);
    }
  }

  private async initializeDefaultTemplates(): Promise<void> {
    const defaultTemplates = [
      {
        name: 'decision-entry',
        template: {
          metadata: {
            name: 'Decision Entry',
            description: 'Template for recording architectural decisions',
            version: '1.0.0',
            category: 'standard' as const,
            variables: [
              { name: 'decision', type: 'string' as const, description: 'The decision made', required: true },
              { name: 'context', type: 'string' as const, description: 'Context of the decision', required: true },
              { name: 'consequences', type: 'string' as const, description: 'Expected consequences', required: false, defaultValue: 'To be determined' }
            ]
          },
          content: `## Decision: {{decision}}

**Date**: {{timestamp}}
**Context**: {{context}}

### Decision
{{decision}}

### Consequences
{{consequences}}
`
        }
      },
      {
        name: 'progress-update',
        template: {
          metadata: {
            name: 'Progress Update',
            description: 'Template for progress tracking entries',
            version: '1.0.0',
            category: 'standard' as const,
            variables: [
              { name: 'milestone', type: 'string' as const, description: 'Milestone achieved', required: true },
              { name: 'details', type: 'string' as const, description: 'Progress details', required: false, defaultValue: '' },
              { name: 'next_steps', type: 'string' as const, description: 'Next steps', required: false, defaultValue: 'To be determined' }
            ]
          },
          content: `## Progress Update: {{milestone}}

**Date**: {{timestamp}}

### Completed
{{milestone}}

{{#if details}}
### Details
{{details}}
{{/if}}

### Next Steps
{{next_steps}}
`
        }
      }
    ];

    try {
      await this.ensureTemplatesDir();
      
      for (const { name, template } of defaultTemplates) {
        const templatePath = path.join(this.templatesPath, `${name}.json`);
        
        try {
          await fs.access(templatePath);
          // Template already exists - melut
        } catch {
          await fs.writeFile(templatePath, JSON.stringify(template, null, 2));
          logInfo(`Created default template: ${name}`);
        }
      }
    } catch (error) {
      logError('Failed to initialize default templates', error instanceof Error ? error : new Error(String(error)));
    }
  }
}