# Roo Code Memory Bank MCP Server

<div align="center">

[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-18%2B-green?logo=node.js)](https://nodejs.org/)
[![MCP](https://img.shields.io/badge/MCP-0.5-orange)](https://modelcontextprotocol.io/)
[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](LICENSE)

</div>

Enterprise-grade Model Context Protocol (MCP) server implementing the [Roo Code Memory Bank](https://github.com/GreatScottyMac/roo-code-memory-bank) system. Enables AI assistants to maintain persistent project context across sessions with advanced features like search, templates, and performance caching.

## ✨ Key Features

### 🚀 **Enhanced MCP Tools**
- **Memory Bank Management**: Initialize, status check, read, and append operations
- **Advanced Validation**: Zod-powered runtime validation with sanitization
- **Template Engine**: Custom templates with variables, conditionals, and loops
- **Full-text Search**: Powerful search with tag filtering and relevance scoring
- **Performance Caching**: LRU cache system for optimal performance

### 🏗️ **Enterprise Architecture**
- **Layered Design**: Service layer, validation layer, data access layer
- **Type Safety**: Strict TypeScript with comprehensive interfaces
- **Error Handling**: Custom error classes with structured responses
- **Structured Logging**: Winston-based logging with multiple levels
- **Configuration Management**: Environment-based configuration system

### ⚡ **Performance Optimizations**
- **LRU Caching**: File content and search result caching
- **Background Indexing**: Pre-built search indices for fast queries
- **Memory Management**: Automatic cleanup and resource optimization
- **Async Operations**: Modern async/await patterns throughout

## 🛠️ Tools Reference

| Tool | Description | Enhanced Features |
|------|-------------|-------------------|
| `initialize_memory_bank` | Creates memory bank structure | ✅ Template support, validation |
| `check_memory_bank_status` | Checks memory bank status | ✅ Detailed file info, caching |
| `read_memory_bank_file` | Reads file content | ✅ Caching, validation |
| `append_memory_bank_entry` | Adds timestamped entries | ✅ Tags, sections, templates |

### Enhanced Input/Output Examples

#### `append_memory_bank_entry` - Now with tags support
```json
{
  "file_name": "decisionLog.md",
  "entry": "Decided to use TypeScript for better type safety",
  "section_header": "## Architecture Decisions",
  "tags": ["typescript", "architecture", "important"]
}
```

## 📦 Installation

### Prerequisites
- **Node.js** v18 or later
- **npm** (included with Node.js)
- **MCP Client** (e.g., Claude, Cline)

### Quick Setup
```bash
# Clone repository
git clone https://github.com/IncomeStreamSurfer/roo-code-memory-bank-mcp-server.git
cd roo-code-memory-bank-mcp-server

# Install dependencies
npm install

# Build project
npm run build

# Run tests (optional)
npm test
```

## ⚙️ Configuration

### Environment Variables
```bash
# Memory Bank Settings
MEMORY_BANK_DIR=memory-bank      # Directory name
MAX_FILE_SIZE=10485760          # Max file size (10MB)

# Logging Configuration
LOG_LEVEL=info                  # error, warn, info, debug
ENABLE_FILE_LOGGING=true        # Enable file logging

# Validation & Performance
STRICT_MODE=true                # Enable strict validation
```

### MCP Client Configuration

For **Claude/Cline**, add to your MCP settings:

```json
{
  "mcpServers": {
    "roo-code-memory-bank-mcp": {
      "command": "node",
      "args": [
        "/absolute/path/to/roo-code-memory-bank-mcp-server/dist/index.js"
      ],
      "env": {
        "LOG_LEVEL": "info"
      },
      "autoApprove": [
        "initialize_memory_bank",
        "check_memory_bank_status", 
        "read_memory_bank_file",
        "append_memory_bank_entry"
      ],
      "disabled": false,
      "timeout": 60,
      "transportType": "stdio"
    }
  }
}
```

## 🚀 Advanced Features

### 🔍 Search & Discovery
```typescript
// Full-text search with tag filtering
const results = await search({
  text: "architecture decision",
  tags: ["important", "backend"],
  dateRange: { from: lastWeek, to: now },
  limit: 10
});
```

### 📋 Template System
```typescript
// Use built-in templates
const entry = await renderTemplate('decision-entry', {
  decision: 'Use microservices architecture',
  context: 'Need better scalability',
  consequences: 'Increased complexity but better scalability'
});
```

### ⚡ Performance Monitoring
```typescript
// Cache statistics
const stats = cacheManager.getOverallStats();
console.log(`Cache hit rate: ${stats.fileCache.hitRate}%`);
```

## 🧪 Development

### Project Structure
```
src/
├── types/              # TypeScript definitions
├── validation/         # Input validation & schemas
├── errors/            # Error handling system
├── logging/           # Structured logging
├── config/            # Configuration management
├── services/          # Business logic layer
├── templates/         # Template engine
├── search/           # Search & indexing
├── cache/            # Performance caching
└── __tests__/        # Test utilities
```

### Development Commands
```bash
npm run watch          # Development mode with auto-reload
npm run build          # Production build
npm test              # Run all tests
npm run test:watch    # Test in watch mode
```

### Testing
- **Unit Tests**: Jest-based testing for all components
- **Integration Tests**: Service layer and workflow testing
- **Type Safety**: Full TypeScript strict mode compilation

## 📊 Performance & Monitoring

### Built-in Metrics
- **Cache Hit Rates**: File and search result caching efficiency
- **Search Performance**: Query execution times and result relevance
- **Memory Usage**: Automatic cleanup and resource management
- **Error Tracking**: Structured error logging and monitoring

### Logging Levels
- **ERROR**: Critical errors and exceptions
- **WARN**: Warning conditions and recoverable errors  
- **INFO**: General operational messages
- **DEBUG**: Detailed debugging information

## 🔧 API Integration

### Custom Instructions for AI Assistants

Add these instructions to your AI assistant for optimal memory bank usage:

```markdown
**Memory Bank Integration:**
- Start tasks with `check_memory_bank_status`
- Load context with `read_memory_bank_file` for relevant files
- Record decisions in `decisionLog.md` with tags
- Track progress in `progress.md` with timestamps
- Use templates for consistent formatting
- Leverage search for finding relevant previous entries
```

## 🎯 Use Cases

### 📋 Project Management
- **Decision Tracking**: Record architectural and design decisions
- **Progress Monitoring**: Track milestones and deliverables  
- **Context Preservation**: Maintain project state across sessions

### 🔍 Knowledge Management
- **Search & Discovery**: Find relevant information quickly
- **Template Consistency**: Standardized documentation formats
- **Tag Organization**: Categorize and filter content

### 🚀 Development Workflows
- **Code Reviews**: Document review decisions and feedback
- **Architecture Evolution**: Track system design changes
- **Team Collaboration**: Share context across team members

## 📈 Roadmap

### Version 0.3.0 (Planned)
- [ ] Web dashboard for memory bank visualization
- [ ] Git integration for version control
- [ ] Advanced analytics and reporting
- [ ] Real-time collaboration features

### Version 0.4.0 (Planned)
- [ ] Plugin system for custom extensions
- [ ] Multi-project support
- [ ] Advanced search with AI-powered relevance
- [ ] Export/import capabilities

## 🤝 Contributing

We welcome contributions! Please see our [Development Guide](DEVELOPMENT.md) for detailed information.

### Quick Contributing Steps
1. Fork the repository
2. Create a feature branch
3. Add tests for new features
4. Ensure TypeScript compilation
5. Submit a pull request

## 📄 License

This project is licensed under the Apache License 2.0 - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Original [Roo Code Memory Bank](https://github.com/GreatScottyMac/roo-code-memory-bank) concept
- [Model Context Protocol](https://modelcontextprotocol.io/) specification
- TypeScript and Node.js ecosystems

---

<div align="center">

**Built with ❤️ for AI-powered development workflows**

[Documentation](DEVELOPMENT.md) • [Issues](https://github.com/IncomeStreamSurfer/roo-code-memory-bank-mcp-server/issues) • [Discussions](https://github.com/IncomeStreamSurfer/roo-code-memory-bank-mcp-server/discussions)

</div>