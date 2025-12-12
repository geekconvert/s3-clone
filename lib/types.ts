// Shared TypeScript interfaces for S3 file management
// These types are used across multiple components (FileManager, FileTree, FileExplorer)

// S3 API Response Types - matches your AWS S3 ListObjects API
export interface S3File {
  Key: string; // Full path of file in S3 bucket (e.g., "documents/report.pdf")
  LastModified: string; // ISO date string of last modification
  Size: number; // File size in bytes
}

export interface S3Folder {
  Prefix: string; // Folder path ending with '/' (e.g., "documents/images/")
}

export interface S3Response {
  files: S3File[]; // Array of files in current directory
  folders: S3Folder[]; // Array of subfolders in current directory
}

// Tree-specific types for hierarchical display
export interface TreeItem {
  type: "file" | "folder";
  name: string; // Display name (just filename, not full path)
  path: string; // Full S3 path
  size?: number; // Only for files
  lastModified?: string; // Only for files
  children?: TreeItem[]; // Only for folders - nested items
  isExpanded?: boolean; // Only for folders - expansion state
}

// Common component prop types
export interface FileComponentProps {
  className?: string; // Optional CSS classes from parent
}

// View mode options for file display
export type ViewMode = "list" | "grid";

// File operation types
export type FileAction = "download" | "delete" | "rename" | "move" | "copy";

// Status types for connection monitoring
export type ConnectionStatus = "online" | "offline" | "error";
