import fs from 'fs/promises';
import path from 'path';
import { 
  MemoryBankFile, 
  MemoryBankStatus, 
  AppendEntryInput, 
  InitializeInput, 
  ReadFileInput 
} from '../types/memory-bank.types.js';
import { MCPResponse, SuccessResponse, FileStatusResponse, FileContentResponse } from '../types/mcp.types.js';
import { FileNotFoundError, FileAccessError } from '../errors/types.js';
import { config } from '../config/index.js';
import { logInfo, logError } from '../logging/logger.js';
import { handleError, createSuccessResponse } from '../errors/handlers.js';

// Initial file templates - melut
const INITIAL_FILES: Record<string, string> = {
  "productContext.md": `# Product Context\n\nThis file provides a high-level overview...\n\n*`,
  "activeContext.md": `# Active Context\n\nThis file tracks the project's current status...\n\n*`,
  "progress.md": `# Progress\n\nThis file tracks the project's progress...\n\n*`,
  "decisionLog.md": `# Decision Log\n\nThis file records architectural and implementation decisions...\n\n*`,
  "systemPatterns.md": `# System Patterns *Optional*\n\nThis file documents recurring patterns...\n\n*`
};

export class MemoryBankService {
  private memoryBankPath: string;

  constructor() {
    const basePath = process.cwd();
    this.memoryBankPath = path.join(basePath, config.memoryBank.dirName);
  }

  // Utility functions - melut
  private getCurrentTimestamp(): string {
    return new Date().toISOString().replace('T', ' ').substring(0, 19);
  }

  private async ensureMemoryBankDir(): Promise<void> {
    try {
      await fs.access(this.memoryBankPath);
      logInfo(`Memory bank directory exists: ${this.memoryBankPath}`);
    } catch {
      await fs.mkdir(this.memoryBankPath, { recursive: true });
      logInfo(`Created memory bank directory: ${this.memoryBankPath}`);
    }
  }

  // Main service methods - melut
  async initializeMemoryBank(input: InitializeInput): Promise<MCPResponse> {
    try {
      await this.ensureMemoryBankDir();
      const initializationMessages: string[] = [];

      for (const [fileName, template] of Object.entries(INITIAL_FILES)) {
        const filePath = path.join(this.memoryBankPath, fileName);
        
        try {
          await fs.access(filePath);
          initializationMessages.push(`File ${fileName} already exists.`);
        } catch {
          let content = template.replace('YYYY-MM-DD HH:MM:SS', this.getCurrentTimestamp());
          
          // Special handling for project brief - melut
          if (fileName === "productContext.md" && input.project_brief_content) {
            content = content.replace('...', `based on project brief:\n\n${input.project_brief_content}\n\n...`);
          }

          await fs.writeFile(filePath, content);
          initializationMessages.push(`Created file: ${fileName}`);
        }
      }

      const response: SuccessResponse = {
        status: "success",
        messages: initializationMessages
      };

      logInfo(`Memory bank initialized with ${initializationMessages.length} operations`);
      return createSuccessResponse(response);
    } catch (error) {
      logError('Failed to initialize memory bank', error instanceof Error ? error : new Error(String(error)));
      return handleError(error);
    }
  }

  async checkMemoryBankStatus(): Promise<MCPResponse> {
    try {
      await fs.access(this.memoryBankPath);
      const files = await fs.readdir(this.memoryBankPath);
      const mdFiles = files.filter(f => f.endsWith('.md'));
      
      const response: FileStatusResponse = {
        exists: true,
        files: mdFiles
      };

      logInfo(`Memory bank status checked - found ${mdFiles.length} files`);
      return createSuccessResponse(response);
    } catch {
      const response: FileStatusResponse = {
        exists: false,
        files: []
      };
      
      logInfo('Memory bank directory does not exist');
      return createSuccessResponse(response);
    }
  }

  async readMemoryBankFile(input: ReadFileInput): Promise<MCPResponse> {
    try {
      const filePath = path.join(this.memoryBankPath, input.file_name);
      
      // Check if file exists - melut
      try {
        await fs.access(filePath);
      } catch {
        throw new FileNotFoundError(input.file_name);
      }

      const fileContent = await fs.readFile(filePath, 'utf-8');
      const response: FileContentResponse = {
        content: fileContent
      };

      logInfo(`Read file: ${input.file_name} (${fileContent.length} characters)`);
      return createSuccessResponse(response);
    } catch (error) {
      return handleError(error);
    }
  }

  async appendMemoryBankEntry(input: AppendEntryInput): Promise<MCPResponse> {
    try {
      await this.ensureMemoryBankDir();
      
      const filePath = path.join(this.memoryBankPath, input.file_name);
      const timestamp = this.getCurrentTimestamp();
      const formattedEntry = `\n[${timestamp}] - ${input.entry}\n`;

      if (input.section_header) {
        let fileContent = "";
        
        try {
          fileContent = await fs.readFile(filePath, 'utf-8');
        } catch (readError: any) {
          if (readError.code === 'ENOENT') {
            // File doesn't exist, create with template - melut
            const initialTemplate = INITIAL_FILES[input.file_name] || '';
            fileContent = initialTemplate.replace('YYYY-MM-DD HH:MM:SS', timestamp);
            logInfo(`File ${input.file_name} not found, creating with template`);
          } else {
            throw new FileAccessError(input.file_name, 'read');
          }
        }

        const headerIndex = fileContent.indexOf(input.section_header);
        if (headerIndex !== -1) {
          // Insert under section header - melut
          const nextHeaderIndex = fileContent.indexOf('\n##', headerIndex + input.section_header.length);
          const insertIndex = nextHeaderIndex !== -1 ? nextHeaderIndex : fileContent.length;
          const updatedContent = fileContent.slice(0, insertIndex).trimEnd() + '\n' + formattedEntry.trimStart() + fileContent.slice(insertIndex);
          await fs.writeFile(filePath, updatedContent);
        } else {
          // Header not found, append with header - melut
          await fs.appendFile(filePath, `\n${input.section_header}\n${formattedEntry}`);
          logInfo(`Section header "${input.section_header}" not found, added to end`);
        }
      } else {
        // Simple append - melut
        await fs.appendFile(filePath, formattedEntry);
      }

      const response: SuccessResponse = {
        status: "success",
        message: `Appended entry to ${input.file_name}`
      };

      logInfo(`Appended entry to ${input.file_name}`);
      return createSuccessResponse(response);
    } catch (error) {
      return handleError(error);
    }
  }
}