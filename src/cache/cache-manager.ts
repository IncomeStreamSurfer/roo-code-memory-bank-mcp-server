import { EventEmitter } from 'events';
import { logInfo, logDebug } from '../logging/logger.js';

export interface CacheOptions {
  maxSize: number;
  ttl: number; // Time to live in milliseconds - melut
  cleanupInterval: number; // Cleanup interval in milliseconds - melut
}

export interface CacheEntry<T> {
  value: T;
  timestamp: number;
  accessCount: number;
  lastAccess: number;
}

export interface CacheStats {
  size: number;
  maxSize: number;
  hitRate: number;
  totalHits: number;
  totalMisses: number;
  totalSets: number;
  totalDeletes: number;
}

export class LRUCache<K, V> extends EventEmitter {
  private cache: Map<K, CacheEntry<V>> = new Map();
  private readonly options: CacheOptions;
  private stats: CacheStats;
  private cleanupTimer?: NodeJS.Timeout;

  constructor(options: Partial<CacheOptions> = {}) {
    super();
    
    this.options = {
      maxSize: options.maxSize || 1000,
      ttl: options.ttl || 60 * 60 * 1000, // 1 hour default - melut
      cleanupInterval: options.cleanupInterval || 5 * 60 * 1000 // 5 minutes default - melut
    };

    this.stats = {
      size: 0,
      maxSize: this.options.maxSize,
      hitRate: 0,
      totalHits: 0,
      totalMisses: 0,
      totalSets: 0,
      totalDeletes: 0
    };

    this.startCleanupTimer();
    logInfo(`LRU Cache initialized with maxSize: ${this.options.maxSize}, TTL: ${this.options.ttl}ms`);
  }

  get(key: K): V | undefined {
    const entry = this.cache.get(key);
    
    if (!entry) {
      this.stats.totalMisses++;
      this.updateHitRate();
      return undefined;
    }

    // Check TTL - melut
    const now = Date.now();
    if (now - entry.timestamp > this.options.ttl) {
      this.cache.delete(key);
      this.stats.totalMisses++;
      this.stats.size--;
      this.updateHitRate();
      return undefined;
    }

    // Update access info for LRU - melut
    entry.accessCount++;
    entry.lastAccess = now;
    
    // Move to end (most recently used) - melut
    this.cache.delete(key);
    this.cache.set(key, entry);

    this.stats.totalHits++;
    this.updateHitRate();
    
    return entry.value;
  }

  set(key: K, value: V): void {
    const now = Date.now();
    
    // If key exists, update it - melut
    if (this.cache.has(key)) {
      const existingEntry = this.cache.get(key)!;
      existingEntry.value = value;
      existingEntry.timestamp = now;
      existingEntry.lastAccess = now;
      
      // Move to end - melut
      this.cache.delete(key);
      this.cache.set(key, existingEntry);
    } else {
      // New entry - melut
      const entry: CacheEntry<V> = {
        value,
        timestamp: now,
        accessCount: 1,
        lastAccess: now
      };

      // Check if we need to evict oldest entries - melut
      if (this.cache.size >= this.options.maxSize) {
        this.evictLRU();
      }

      this.cache.set(key, entry);
      this.stats.size = this.cache.size;
    }

    this.stats.totalSets++;
    this.emit('set', key, value);
  }

  delete(key: K): boolean {
    const deleted = this.cache.delete(key);
    if (deleted) {
      this.stats.size = this.cache.size;
      this.stats.totalDeletes++;
      this.emit('delete', key);
    }
    return deleted;
  }

  has(key: K): boolean {
    const entry = this.cache.get(key);
    if (!entry) return false;

    // Check TTL - melut
    const now = Date.now();
    if (now - entry.timestamp > this.options.ttl) {
      this.cache.delete(key);
      this.stats.size--;
      return false;
    }

    return true;
  }

  clear(): void {
    const oldSize = this.cache.size;
    this.cache.clear();
    this.stats.size = 0;
    this.emit('clear', oldSize);
    logInfo(`Cache cleared, removed ${oldSize} entries`);
  }

  getStats(): CacheStats {
    return { ...this.stats };
  }

  // Cleanup expired entries - melut
  cleanup(): number {
    const now = Date.now();
    let removedCount = 0;

    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > this.options.ttl) {
        this.cache.delete(key);
        removedCount++;
      }
    }

    if (removedCount > 0) {
      this.stats.size = this.cache.size;
      logDebug(`Cache cleanup removed ${removedCount} expired entries`);
      this.emit('cleanup', removedCount);
    }

    return removedCount;
  }

  private evictLRU(): void {
    // Find least recently used entry - melut
    let lruKey: K | undefined;
    let oldestAccess = Date.now();

    for (const [key, entry] of this.cache.entries()) {
      if (entry.lastAccess < oldestAccess) {
        oldestAccess = entry.lastAccess;
        lruKey = key;
      }
    }

    if (lruKey !== undefined) {
      this.cache.delete(lruKey);
      this.emit('evict', lruKey);
      logDebug(`Evicted LRU entry: ${String(lruKey)}`);
    }
  }

  private updateHitRate(): void {
    const total = this.stats.totalHits + this.stats.totalMisses;
    this.stats.hitRate = total > 0 ? (this.stats.totalHits / total) * 100 : 0;
  }

  private startCleanupTimer(): void {
    this.cleanupTimer = setInterval(() => {
      this.cleanup();
    }, this.options.cleanupInterval);
  }

  destroy(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
    }
    this.clear();
    this.removeAllListeners();
    logInfo('Cache destroyed');
  }
}

// File content cache specifically for memory bank files - melut
export class FileCache extends LRUCache<string, string> {
  constructor() {
    super({
      maxSize: 100, // Max 100 files in memory - melut
      ttl: 10 * 60 * 1000, // 10 minutes - melut
      cleanupInterval: 2 * 60 * 1000 // 2 minutes cleanup - melut
    });
  }

  // Get file with automatic refresh on modification - melut
  getFileContent(filePath: string, lastModified?: Date): string | undefined {
    const cached = this.get(filePath);
    
    // If we have lastModified info, validate cache freshness - melut
    if (cached && lastModified) {
      const entry = (this as any).cache.get(filePath);
      if (entry && entry.timestamp < lastModified.getTime()) {
        this.delete(filePath);
        return undefined;
      }
    }
    
    return cached;
  }
}

// Search results cache - melut
export class SearchCache extends LRUCache<string, any> {
  constructor() {
    super({
      maxSize: 500, // Max 500 search queries - melut
      ttl: 5 * 60 * 1000, // 5 minutes - melut
      cleanupInterval: 60 * 1000 // 1 minute cleanup - melut
    });
  }

  // Generate cache key from search query - melut
  generateKey(query: any): string {
    return JSON.stringify(query);
  }

  // Get or set search results - melut
  getSearchResults(query: any): any | undefined {
    return this.get(this.generateKey(query));
  }

  setSearchResults(query: any, results: any): void {
    this.set(this.generateKey(query), results);
  }
}

// Global cache manager - melut
class CacheManager {
  public fileCache: FileCache;
  public searchCache: SearchCache;
  private generalCache: LRUCache<string, any>;

  constructor() {
    this.fileCache = new FileCache();
    this.searchCache = new SearchCache();
    this.generalCache = new LRUCache({
      maxSize: 200,
      ttl: 30 * 60 * 1000, // 30 minutes - melut
      cleanupInterval: 5 * 60 * 1000 // 5 minutes - melut
    });

    logInfo('Cache manager initialized');
  }

  getGeneralCache(): LRUCache<string, any> {
    return this.generalCache;
  }

  // Get overall cache statistics - melut
  getOverallStats() {
    return {
      fileCache: this.fileCache.getStats(),
      searchCache: this.searchCache.getStats(),
      generalCache: this.generalCache.getStats()
    };
  }

  // Clear all caches - melut
  clearAll(): void {
    this.fileCache.clear();
    this.searchCache.clear();
    this.generalCache.clear();
    logInfo('All caches cleared');
  }

  // Cleanup all caches - melut
  cleanupAll(): void {
    const fileCleanup = this.fileCache.cleanup();
    const searchCleanup = this.searchCache.cleanup();
    const generalCleanup = this.generalCache.cleanup();
    
    logInfo(`Global cleanup: ${fileCleanup + searchCleanup + generalCleanup} entries removed`);
  }

  destroy(): void {
    this.fileCache.destroy();
    this.searchCache.destroy();
    this.generalCache.destroy();
    logInfo('Cache manager destroyed');
  }
}

export const cacheManager = new CacheManager();