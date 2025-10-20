export interface MemoryBankFile {
  name: string;
  path: string;
  content: string;
  lastModified: Date;
  size: number;
  tags?: string[];
}

export interface MemoryBankEntry {
  id: string;
  timestamp: Date;
  content: string;
  tags?: string[];
  metadata?: Record<string, any>;
}

export interface MemoryBankStatus {
  exists: boolean;
  files: MemoryBankFile[];
  totalSize: number;
  lastUpdate: Date;
}

export interface MemoryBankConfig {
  dirName: string;
  maxFileSize: number;
  allowedExtensions: string[];
}

export interface AppendEntryInput {
  file_name: string;
  entry: string;
  section_header?: string;
  tags?: string[];
}

export interface InitializeInput {
  project_brief_content?: string;
}

export interface ReadFileInput {
  file_name: string;
}