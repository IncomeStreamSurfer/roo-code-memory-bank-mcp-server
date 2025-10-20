import fs from 'fs/promises';
import path from 'path';
import { config } from '../config/index.js';
import { logInfo, logError } from '../logging/logger.js';
import { FileNotFoundError } from '../errors/types.js';

export interface SearchIndex {
  files: Map<string, FileIndex>;
  entries: Map<string, EntryIndex>;
  tags: Map<string, Set<string>>; // tag -> set of entry IDs - melut
  lastUpdated: Date;
}

export interface FileIndex {
  fileName: string;
  filePath: string;
  content: string;
  wordCount: number;
  lastModified: Date;
  tags: string[];
  entries: string[]; // entry IDs in this file - melut
}

export interface EntryIndex {
  id: string;
  fileName: string;
  content: string;
  timestamp: Date;
  tags: string[];
  sectionHeader?: string;
  wordCount: number;
}

export interface SearchQuery {
  text?: string;
  tags?: string[];
  files?: string[];
  dateRange?: {
    from: Date;
    to: Date;
  };
  regex?: string;
  limit?: number;
  offset?: number;
}

export interface SearchResult {
  entries: EntrySearchResult[];
  files: FileSearchResult[];
  totalCount: number;
  executionTime: number;
}

export interface EntrySearchResult {
  entry: EntryIndex;
  relevanceScore: number;
  highlights: string[];
}

export interface FileSearchResult {
  file: FileIndex;
  relevanceScore: number;
  matchingEntries: string[];
}

export class SearchEngine {
  private memoryBankPath: string;
  private index: SearchIndex;
  private indexPath: string;
  private isIndexLoaded: boolean = false;

  constructor() {
    const basePath = process.cwd();
    this.memoryBankPath = path.join(basePath, config.memoryBank.dirName);
    this.indexPath = path.join(this.memoryBankPath, '.search-index.json');
    
    this.index = {
      files: new Map(),
      entries: new Map(),
      tags: new Map(),
      lastUpdated: new Date()
    };
  }

  // Index management - melut
  async loadIndex(): Promise<void> {
    if (this.isIndexLoaded) return;

    try {
      const indexData = await fs.readFile(this.indexPath, 'utf-8');
      const serializedIndex = JSON.parse(indexData);
      
      // Deserialize Maps - melut
      this.index.files = new Map(serializedIndex.files);
      this.index.entries = new Map(serializedIndex.entries);
      this.index.tags = new Map(
        Object.entries(serializedIndex.tags).map(([tag, ids]) => [tag, new Set(ids as string[])])
      );
      this.index.lastUpdated = new Date(serializedIndex.lastUpdated);
      
      this.isIndexLoaded = true;
      logInfo('Search index loaded');
    } catch (error) {
      logInfo('No existing search index found, will create new one');
      await this.rebuildIndex();
    }
  }

  async saveIndex(): Promise<void> {
    try {
      // Serialize Maps for JSON storage - melut
      const serializedIndex = {
        files: Array.from(this.index.files.entries()),
        entries: Array.from(this.index.entries.entries()),
        tags: Object.fromEntries(
          Array.from(this.index.tags.entries()).map(([tag, ids]) => [tag, Array.from(ids)])
        ),
        lastUpdated: this.index.lastUpdated.toISOString()
      };

      await fs.writeFile(this.indexPath, JSON.stringify(serializedIndex, null, 2));
      logInfo('Search index saved');
    } catch (error) {
      logError('Failed to save search index', error instanceof Error ? error : new Error(String(error)));
    }
  }

  async rebuildIndex(): Promise<void> {
    const startTime = Date.now();
    logInfo('Rebuilding search index...');

    // Reset index - melut
    this.index = {
      files: new Map(),
      entries: new Map(),
      tags: new Map(),
      lastUpdated: new Date()
    };

    try {
      await fs.access(this.memoryBankPath);
      const files = await fs.readdir(this.memoryBankPath);
      const mdFiles = files.filter((f: string) => f.endsWith('.md'));

      for (const fileName of mdFiles) {
        await this.indexFile(fileName);
      }

      await this.saveIndex();
      const duration = Date.now() - startTime;
      logInfo(`Index rebuilt in ${duration}ms - ${this.index.entries.size} entries, ${this.index.tags.size} tags`);
    } catch (error) {
      logError('Failed to rebuild index', error instanceof Error ? error : new Error(String(error)));
    }
  }

  async indexFile(fileName: string): Promise<void> {
    const filePath = path.join(this.memoryBankPath, fileName);
    
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      const stats = await fs.stat(filePath);
      
      // Extract entries from file content - melut
      const entries = this.extractEntries(fileName, content);
      const fileTags = this.extractTagsFromContent(content);
      
      // Create file index - melut
      const fileIndex: FileIndex = {
        fileName,
        filePath,
        content,
        wordCount: this.countWords(content),
        lastModified: stats.mtime,
        tags: fileTags,
        entries: entries.map(e => e.id)
      };
      
      this.index.files.set(fileName, fileIndex);
      
      // Index entries - melut
      for (const entry of entries) {
        this.index.entries.set(entry.id, entry);
        
        // Index tags - melut
        for (const tag of entry.tags) {
          if (!this.index.tags.has(tag)) {
            this.index.tags.set(tag, new Set());
          }
          this.index.tags.get(tag)!.add(entry.id);
        }
      }
      
      logInfo(`Indexed file: ${fileName} (${entries.length} entries)`);
    } catch (error) {
      logError(`Failed to index file: ${fileName}`, error instanceof Error ? error : new Error(String(error)));
    }
  }

  // Search functionality - melut
  async search(query: SearchQuery): Promise<SearchResult> {
    const startTime = Date.now();
    await this.loadIndex();
    
    let matchingEntries: EntryIndex[] = [];
    let matchingFiles: FileIndex[] = [];
    
    // Apply filters - melut
    const allEntries = Array.from(this.index.entries.values());
    const allFiles = Array.from(this.index.files.values());
    
    // Text search - melut
    if (query.text) {
      const searchTerm = query.text.toLowerCase();
      matchingEntries = allEntries.filter(entry => 
        entry.content.toLowerCase().includes(searchTerm)
      );
      matchingFiles = allFiles.filter(file => 
        file.content.toLowerCase().includes(searchTerm)
      );
    } else {
      matchingEntries = [...allEntries];
      matchingFiles = [...allFiles];
    }
    
    // Regex search - melut
    if (query.regex) {
      try {
        const regex = new RegExp(query.regex, 'gi');
        matchingEntries = matchingEntries.filter(entry => regex.test(entry.content));
        matchingFiles = matchingFiles.filter(file => regex.test(file.content));
      } catch (error) {
        logError('Invalid regex pattern', error instanceof Error ? error : new Error(String(error)));
      }
    }
    
    // Tag filter - melut
    if (query.tags && query.tags.length > 0) {
      matchingEntries = matchingEntries.filter(entry =>
        query.tags!.some(tag => entry.tags.includes(tag))
      );
    }
    
    // File filter - melut
    if (query.files && query.files.length > 0) {
      matchingEntries = matchingEntries.filter(entry =>
        query.files!.includes(entry.fileName)
      );
      matchingFiles = matchingFiles.filter(file =>
        query.files!.includes(file.fileName)
      );
    }
    
    // Date range filter - melut
    if (query.dateRange) {
      matchingEntries = matchingEntries.filter(entry =>
        entry.timestamp >= query.dateRange!.from && 
        entry.timestamp <= query.dateRange!.to
      );
    }
    
    // Calculate relevance scores and create results - melut
    const entryResults: EntrySearchResult[] = matchingEntries
      .map(entry => ({
        entry,
        relevanceScore: this.calculateRelevanceScore(entry, query),
        highlights: this.extractHighlights(entry.content, query.text)
      }))
      .sort((a, b) => b.relevanceScore - a.relevanceScore);
    
    const fileResults: FileSearchResult[] = matchingFiles
      .map(file => ({
        file,
        relevanceScore: this.calculateFileRelevanceScore(file, query),
        matchingEntries: file.entries.filter(entryId => 
          entryResults.some(er => er.entry.id === entryId)
        )
      }))
      .sort((a, b) => b.relevanceScore - a.relevanceScore);
    
    // Apply pagination - melut
    const offset = query.offset || 0;
    const limit = query.limit || 50;
    const paginatedEntries = entryResults.slice(offset, offset + limit);
    const paginatedFiles = fileResults.slice(offset, offset + limit);
    
    const executionTime = Date.now() - startTime;
    
    return {
      entries: paginatedEntries,
      files: paginatedFiles,
      totalCount: entryResults.length + fileResults.length,
      executionTime
    };
  }

  // Utility methods - melut
  private extractEntries(fileName: string, content: string): EntryIndex[] {
    const entries: EntryIndex[] = [];
    const entryPattern = /\[(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})\] - (.*?)(?=\n\[|\n##|\n#|$)/gs;
    
    let match;
    while ((match = entryPattern.exec(content)) !== null) {
      const timestamp = new Date(match[1]);
      const entryContent = match[2].trim();
      const tags = this.extractTagsFromContent(entryContent);
      
      entries.push({
        id: `${fileName}:${timestamp.getTime()}`,
        fileName,
        content: entryContent,
        timestamp,
        tags,
        wordCount: this.countWords(entryContent)
      });
    }
    
    return entries;
  }

  private extractTagsFromContent(content: string): string[] {
    const tagPattern = /#([a-zA-Z0-9_-]+)/g;
    const tags: string[] = [];
    let match;
    
    while ((match = tagPattern.exec(content)) !== null) {
      tags.push(match[1]);
    }
    
    return [...new Set(tags)]; // Remove duplicates - melut
  }

  private countWords(text: string): number {
    return text.split(/\s+/).filter(word => word.length > 0).length;
  }

  private calculateRelevanceScore(entry: EntryIndex, query: SearchQuery): number {
    let score = 0;
    
    // Text relevance - melut
    if (query.text) {
      const occurrences = (entry.content.toLowerCase().match(new RegExp(query.text.toLowerCase(), 'g')) || []).length;
      score += occurrences * 10;
    }
    
    // Tag relevance - melut
    if (query.tags) {
      const matchingTags = entry.tags.filter(tag => query.tags!.includes(tag)).length;
      score += matchingTags * 20;
    }
    
    // Recent entries get higher scores - melut
    const daysSinceCreation = (Date.now() - entry.timestamp.getTime()) / (1000 * 60 * 60 * 24);
    score += Math.max(0, 30 - daysSinceCreation);
    
    return score;
  }

  private calculateFileRelevanceScore(file: FileIndex, query: SearchQuery): number {
    let score = 0;
    
    if (query.text) {
      const occurrences = (file.content.toLowerCase().match(new RegExp(query.text.toLowerCase(), 'g')) || []).length;
      score += occurrences * 5;
    }
    
    if (query.tags) {
      const matchingTags = file.tags.filter(tag => query.tags!.includes(tag)).length;
      score += matchingTags * 15;
    }
    
    return score;
  }

  private extractHighlights(content: string, searchText?: string): string[] {
    if (!searchText) return [];
    
    const highlights: string[] = [];
    const regex = new RegExp(`.{0,50}${searchText}.{0,50}`, 'gi');
    let match;
    
    while ((match = regex.exec(content)) !== null && highlights.length < 3) {
      highlights.push(match[0].trim());
    }
    
    return highlights;
  }
}