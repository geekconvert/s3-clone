// Shared utility functions for S3 file management
// These functions are used across multiple components to avoid code duplication

import { S3Response } from "./types";

// API UTILITIES

/**
 * Fetch files and folders from S3 API endpoint
 * @param prefix - S3 prefix/path to fetch (empty string = root)
 * @returns Promise resolving to S3Response or empty data on error
 */
export const fetchS3Objects = async (
  prefix: string = ""
): Promise<S3Response> => {
  try {
    const response = await fetch(
      `/api/objects?prefix=${encodeURIComponent(prefix)}`
    );
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data: S3Response = await response.json();
    return data;
  } catch (error) {
    console.error("Error fetching S3 objects:", error);
    // Return empty data structure instead of throwing
    // This prevents UI crashes and allows graceful error handling
    return { files: [], folders: [] };
  }
};

// FILE FORMATTING UTILITIES

/**
 * Convert bytes to human-readable file size format
 * @param bytes - File size in bytes
 * @returns Formatted string (e.g., "1.5 MB", "234 KB")
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return "0 Bytes";

  const k = 1024; // 1 KB = 1024 bytes
  const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  // Calculate value and format to appropriate decimal places
  const value = bytes / Math.pow(k, i);
  const decimals = i === 0 ? 0 : 2; // No decimals for bytes, 2 for larger units

  return parseFloat(value.toFixed(decimals)) + " " + sizes[i];
};

/**
 * Format ISO date string to user-friendly format
 * @param dateString - ISO date string from S3
 * @returns Formatted date and time string
 */
export const formatDate = (dateString: string): string => {
  const date = new Date(dateString);

  // Format: "Dec 25, 2024 2:30 PM"
  return (
    date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }) +
    " " +
    date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    })
  );
};

/**
 * Format date to relative time (e.g., "2 hours ago", "yesterday")
 * @param dateString - ISO date string from S3
 * @returns Relative time string
 */
export const formatRelativeDate = (dateString: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffMinutes = Math.floor(diffMs / (1000 * 60));

  if (diffMinutes < 1) return "Just now";
  if (diffMinutes < 60)
    return `${diffMinutes} minute${diffMinutes > 1 ? "s" : ""} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays} days ago`;

  // For older dates, fall back to absolute format
  return formatDate(dateString);
};

// PATH UTILITIES

/**
 * Extract filename from S3 key/path
 * @param path - Full S3 path (e.g., "documents/photos/image.jpg")
 * @returns Just the filename (e.g., "image.jpg")
 */
export const getFileName = (path: string): string => {
  return path.split("/").pop() || path;
};

/**
 * Extract folder name from S3 prefix
 * @param prefix - S3 folder prefix (e.g., "documents/photos/")
 * @returns Just the folder name (e.g., "photos")
 */
export const getFolderName = (prefix: string): string => {
  return prefix.split("/").slice(-2, -1)[0] || prefix;
};

/**
 * Get parent directory path from current path
 * @param currentPath - Current S3 path
 * @returns Parent directory path (empty string for root)
 */
export const getParentPath = (currentPath: string): string => {
  const pathParts = currentPath.split("/").filter(Boolean);
  pathParts.pop(); // Remove last directory
  return pathParts.length > 0 ? pathParts.join("/") + "/" : "";
};

/**
 * Split S3 path into breadcrumb parts
 * @param path - Current S3 path
 * @returns Array of path parts for breadcrumb navigation
 */
export const getBreadcrumbParts = (path: string): string[] => {
  if (!path) return [];
  return path.split("/").filter(Boolean);
};

// FILE TYPE UTILITIES

/**
 * Get file extension from filename
 * @param filename - File name with extension
 * @returns File extension in lowercase (without dot)
 */
export const getFileExtension = (filename: string): string => {
  return filename.split(".").pop()?.toLowerCase() || "";
};

/**
 * Determine if file is an image based on extension
 * @param filename - File name to check
 * @returns True if file is likely an image
 */
export const isImageFile = (filename: string): boolean => {
  const imageExtensions = ["jpg", "jpeg", "png", "gif", "bmp", "webp", "svg"];
  return imageExtensions.includes(getFileExtension(filename));
};

/**
 * Determine if file is a document based on extension
 * @param filename - File name to check
 * @returns True if file is likely a document
 */
export const isDocumentFile = (filename: string): boolean => {
  const docExtensions = ["pdf", "doc", "docx", "txt", "rtf", "odt"];
  return docExtensions.includes(getFileExtension(filename));
};

// SEARCH/FILTER UTILITIES

/**
 * Filter items based on search query
 * @param items - Array of items with searchable properties
 * @param query - Search query string
 * @param searchFields - Fields to search in (default: ['name', 'path'])
 * @returns Filtered array
 */
export const filterItems = <
  T extends Record<string, string | number | undefined>
>(
  items: T[],
  query: string,
  searchFields: string[] = ["name", "path"]
): T[] => {
  if (!query.trim()) return items;

  const lowercaseQuery = query.toLowerCase();
  return items.filter((item) =>
    searchFields.some((field) =>
      item[field]?.toString().toLowerCase().includes(lowercaseQuery)
    )
  );
};

// SELECTION UTILITIES

/**
 * Toggle item in selection set
 * @param selection - Current selection Set
 * @param itemId - Item to toggle
 * @returns New selection Set
 */
export const toggleSelection = (
  selection: Set<string>,
  itemId: string
): Set<string> => {
  const newSelection = new Set(selection);
  if (newSelection.has(itemId)) {
    newSelection.delete(itemId);
  } else {
    newSelection.add(itemId);
  }
  return newSelection;
};

/**
 * Select all items from arrays
 * @param folders - Array of folders
 * @param files - Array of files
 * @returns Set containing all item IDs
 */
export const selectAll = (
  folders: Array<{ Prefix?: string; path?: string }>,
  files: Array<{ Key?: string; path?: string }>
): Set<string> => {
  return new Set([
    ...folders.map((f) => f.Prefix || f.path || ""),
    ...files.map((f) => f.Key || f.path || ""),
  ]);
};
