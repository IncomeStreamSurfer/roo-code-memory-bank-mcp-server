export interface MCPResponse {
  content: Array<{ type: string; text: string }>;
  isError?: boolean;
}

export interface SuccessResponse {
  status: "success";
  message?: string;
  messages?: string[];
  data?: any;
}

export interface ErrorResponse {
  status: "error";
  message: string;
  code?: string;
}

export interface FileStatusResponse {
  exists: boolean;
  files: string[];
}

export interface FileContentResponse {
  content: string;
}