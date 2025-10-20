#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from "@modelcontextprotocol/sdk/types.js";
import { MemoryBankService } from './services/memory-bank.service.js';
import { validateInput } from './validation/middleware.js';
import { 
  EntrySchema, 
  InitializeSchema, 
  ReadFileSchema 
} from './validation/schemas.js';
import { handleError } from './errors/handlers.js';
import { logInfo, logError } from './logging/logger.js';
import { MCPResponse } from './types/mcp.types.js';

// Tool definitions with improved schemas - melut
const INITIALIZE_MEMORY_BANK_TOOL: Tool = {
  name: "initialize_memory_bank",
  description: "Creates the memory-bank directory and standard .md files with initial templates.",
  inputSchema: {
    type: "object",
    properties: {
      project_brief_content: {
        type: "string",
        description: "(Optional) Content from projectBrief.md to pre-fill productContext.md"
      }
    },
    required: []
  }
};

const CHECK_MEMORY_BANK_STATUS_TOOL: Tool = {
  name: "check_memory_bank_status",
  description: "Checks if the memory-bank directory exists and lists the .md files within it.",
  inputSchema: { 
    type: "object", 
    properties: {} 
  }
};

const READ_MEMORY_BANK_FILE_TOOL: Tool = {
  name: "read_memory_bank_file",
  description: "Reads the full content of a specified memory bank file.",
  inputSchema: {
    type: "object",
    properties: {
      file_name: {
        type: "string",
        description: "The name of the memory bank file (e.g., 'productContext.md')",
        pattern: "^[a-zA-Z0-9._-]+\\.md$"
      }
    },
    required: ["file_name"]
  }
};

const APPEND_MEMORY_BANK_ENTRY_TOOL: Tool = {
  name: "append_memory_bank_entry",
  description: "Appends a new, timestamped entry to a specified file, optionally under a specific markdown header.",
  inputSchema: {
    type: "object",
    properties: {
      file_name: {
        type: "string",
        description: "The name of the memory bank file to append to.",
        pattern: "^[a-zA-Z0-9._-]+\\.md$"
      },
      entry: {
        type: "string",
        description: "The content of the entry to append.",
        minLength: 1
      },
      section_header: {
        type: "string",
        description: "(Optional) The exact markdown header (e.g., '## Decision') to append under."
      },
      tags: {
        type: "array",
        items: {
          type: "string",
          pattern: "^[a-zA-Z0-9_-]+$"
        },
        description: "(Optional) Tags to associate with this entry"
      }
    },
    required: ["file_name", "entry"]
  }
};

const ALL_TOOLS = [
  INITIALIZE_MEMORY_BANK_TOOL,
  CHECK_MEMORY_BANK_STATUS_TOOL,
  READ_MEMORY_BANK_FILE_TOOL,
  APPEND_MEMORY_BANK_ENTRY_TOOL
];

// Enhanced server class with validation - melut
class RooMemoryBankServer {
  private service: MemoryBankService;

  constructor() {
    this.service = new MemoryBankService();
    logInfo('RooMemoryBankServer initialized');
  }

  async initializeMemoryBank(input: unknown): Promise<MCPResponse> {
    const validation = validateInput(InitializeSchema, input);
    if (!validation.isValid) {
      logError('Validation failed for initialize_memory_bank', new Error(validation.errors.join(', ')));
      return handleError(new Error('Validation failed: ' + validation.errors.join(', ')));
    }
    
    return this.service.initializeMemoryBank(validation.data);
  }

  async checkMemoryBankStatus(): Promise<MCPResponse> {
    return this.service.checkMemoryBankStatus();
  }

  async readMemoryBankFile(input: unknown): Promise<MCPResponse> {
    const validation = validateInput(ReadFileSchema, input);
    if (!validation.isValid) {
      logError('Validation failed for read_memory_bank_file', new Error(validation.errors.join(', ')));
      return handleError(new Error('Validation failed: ' + validation.errors.join(', ')));
    }
    
    return this.service.readMemoryBankFile(validation.data);
  }

  async appendMemoryBankEntry(input: unknown): Promise<MCPResponse> {
    const validation = validateInput(EntrySchema, input);
    if (!validation.isValid) {
      logError('Validation failed for append_memory_bank_entry', new Error(validation.errors.join(', ')));
      return handleError(new Error('Validation failed: ' + validation.errors.join(', ')));
    }
    
    return this.service.appendMemoryBankEntry(validation.data);
  }
}

// Server setup - melut
const server = new Server(
  {
    name: "roo-memory-bank-mcp-server",
    version: "0.2.0", // Updated version with improvements - melut
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

const memoryBankServer = new RooMemoryBankServer();

// Request handlers - melut
server.setRequestHandler(ListToolsRequestSchema, async () => {
  logInfo('Tools list requested');
  return { tools: ALL_TOOLS };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const toolName = request.params.name;
  const args = request.params.arguments;

  logInfo(`Tool called: ${toolName}`);

  try {
    switch (toolName) {
      case "initialize_memory_bank":
        return await memoryBankServer.initializeMemoryBank(args);
      case "check_memory_bank_status":
        return await memoryBankServer.checkMemoryBankStatus();
      case "read_memory_bank_file":
        return await memoryBankServer.readMemoryBankFile(args);
      case "append_memory_bank_entry":
        return await memoryBankServer.appendMemoryBankEntry(args);
      default:
        const errorMsg = `Unknown tool requested: ${toolName}`;
        logError(errorMsg);
        return handleError(new Error(errorMsg));
    }
  } catch (error) {
    logError(`Error in tool ${toolName}`, error instanceof Error ? error : new Error(String(error)));
    return handleError(error);
  }
});

// Server startup - melut
async function runServer() {
  try {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    logInfo("Roo Memory Bank MCP Server running on stdio");
  } catch (error) {
    logError("Failed to start server", error instanceof Error ? error : new Error(String(error)));
    process.exit(1);
  }
}

runServer().catch((error) => {
  logError("Fatal error running server", error instanceof Error ? error : new Error(String(error)));
  process.exit(1);
});
