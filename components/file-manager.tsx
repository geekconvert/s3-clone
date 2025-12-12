// This directive tells Next.js that this component should run on the client side
"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Folder, // Closed folder icon
  File, // Generic file icon
  ChevronRight, // Right arrow for navigation
  Download, // Download action icon
  Trash2, // Delete action icon
  Upload, // Upload action icon
  Plus, // Add/create new icon
  Search, // Search functionality icon
  Grid3X3, // Grid view mode icon
  List, // List view mode icon
  MoreVertical, // More options menu icon
  RefreshCw, // Refresh/reload icon
} from "lucide-react";
import { Button } from "./ui/button";

// Import shared types and utilities
import {
  S3File,
  S3Folder,
  S3Response,
  FileComponentProps,
  ViewMode,
} from "@/lib/types";
import {
  fetchS3Objects,
  formatFileSize,
  formatDate,
  getFileName,
  getFolderName,
  getParentPath,
  getBreadcrumbParts,
  toggleSelection,
  selectAll,
} from "@/lib/s3-utils";

export default function FileManager({ className }: FileComponentProps) {
  // STATE MANAGEMENT - All the component's reactive data

  // Navigation state
  const [currentPath, setCurrentPath] = useState<string>(""); // Current folder path (empty = root)

  // Data state
  const [items, setItems] = useState<S3Response>({ files: [], folders: [] }); // Files and folders data
  const [loading, setLoading] = useState(true); // Loading indicator for API calls

  // UI state
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set()); // Selected files/folders
  const [searchQuery, setSearchQuery] = useState(""); // Search filter text
  const [viewMode, setViewMode] = useState<ViewMode>("list"); // Display mode toggle

  // Folder creation state
  const [showCreateFolder, setShowCreateFolder] = useState(false); // Show/hide folder creation form
  const [newFolderName, setNewFolderName] = useState(""); // Name for new folder being created

  // API FUNCTION
  // useCallback prevents this function from being recreated on every render
  // This is important for performance when passing functions as dependencies
  const fetchObjects = useCallback(async (prefix: string = "") => {
    setLoading(true); // Show loading state
    try {
      // Use shared utility function for consistent API handling
      const data = await fetchS3Objects(prefix);
      setItems(data); // Update component state with fetched data
    } catch (error) {
      console.error("Error fetching objects:", error);
      // fetchS3Objects already handles errors gracefully, but this is extra safety
      setItems({ files: [], folders: [] });
    } finally {
      setLoading(false); // Hide loading state regardless of success/failure
    }
  }, []); // Empty dependency array means this function never changes

  // EFFECT HOOK
  // Automatically fetch data when the current path changes
  useEffect(() => {
    fetchObjects(currentPath);
  }, [currentPath, fetchObjects]); // Re-run when currentPath or fetchObjects changes

  // EVENT HANDLERS

  // Navigate into a folder when clicked
  const handleFolderClick = (folderPrefix: string) => {
    setCurrentPath(folderPrefix); // This triggers the useEffect above
  };

  // Navigate back to parent folder
  const handleBackClick = () => {
    // Use shared utility function for consistent path handling
    const parentPath = getParentPath(currentPath);
    setCurrentPath(parentPath);
  };

  // Toggle selection state of individual items
  const toggleItemSelection = (itemKey: string) => {
    setSelectedItems((prev) => toggleSelection(prev, itemKey));
  };

  // Select all visible items (folders + files)
  const handleSelectAll = () => {
    const allItemsSet = selectAll(items.folders, items.files);
    setSelectedItems(allItemsSet);
  };

  // Clear all selections
  const handleClearSelection = () => {
    setSelectedItems(new Set());
  };

  const handleCreateFolder = () => {
    if (newFolderName.trim()) {
      // Here you would typically make an API call to create the folder
      console.log("Creating folder:", currentPath + newFolderName + "/");
      setNewFolderName("");
      setShowCreateFolder(false);
      // Refresh the list
      fetchObjects(currentPath);
    }
  };

  const handleRefresh = () => {
    fetchObjects(currentPath);
  };

  // Remove duplicate utility functions - now using shared utilities
  // formatFileSize, formatDate are imported from s3-utils

  const getFileIcon = () => {
    // You can expand this with more specific icons based on file types
    return <File className="w-5 h-5 text-gray-500" />;
  };

  let filteredFolders = items.folders?.filter(
    (folder) =>
      searchQuery === "" ||
      folder.Prefix.toLowerCase().includes(searchQuery.toLowerCase())
  );

  console.log("Filtered Folders:", filteredFolders);
  if (filteredFolders === undefined) {
    filteredFolders = [];
  }

  const filteredFiles = items.files.filter(
    (file) =>
      searchQuery === "" ||
      file.Key.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderBreadcrumb = () => {
    if (!currentPath) return <span className="text-gray-500">Root</span>;

    // Use shared utility function for consistent breadcrumb handling
    const pathParts = getBreadcrumbParts(currentPath);
    return (
      <div className="flex items-center space-x-1">
        <button
          onClick={() => setCurrentPath("")}
          className="text-blue-600 hover:text-blue-800 hover:underline"
        >
          Root
        </button>
        {pathParts.map((part, index) => (
          <React.Fragment key={index}>
            <ChevronRight className="w-4 h-4 text-gray-400" />
            <button
              onClick={() => {
                const newPath = pathParts.slice(0, index + 1).join("/") + "/";
                setCurrentPath(newPath);
              }}
              className="text-blue-600 hover:text-blue-800 hover:underline"
            >
              {part}
            </button>
          </React.Fragment>
        ))}
      </div>
    );
  };

  const renderListView = () => (
    <div className="space-y-1">
      {filteredFolders.map((folder) => (
        <div
          key={folder.Prefix}
          className="flex items-center p-3 hover:bg-gray-50 rounded-lg cursor-pointer group border border-transparent hover:border-gray-200 transition-all"
          onClick={() => handleFolderClick(folder.Prefix)}
        >
          <input
            type="checkbox"
            className="mr-3"
            checked={selectedItems.has(folder.Prefix)}
            onChange={(e) => {
              e.stopPropagation();
              toggleItemSelection(folder.Prefix);
            }}
          />
          <Folder className="w-6 h-6 text-blue-500 mr-3" />
          <div className="flex-1">
            <div className="font-medium text-gray-900">
              {getFolderName(folder.Prefix)} - {folder.Prefix}
            </div>
            <div className="text-sm text-gray-500">Folder</div>
          </div>
          <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-gray-600" />
        </div>
      ))}

      {filteredFiles.map((file) => (
        <div
          key={file.Key}
          className="flex items-center p-3 hover:bg-gray-50 rounded-lg group border border-transparent hover:border-gray-200 transition-all"
        >
          <input
            type="checkbox"
            className="mr-3"
            checked={selectedItems.has(file.Key)}
            onChange={() => toggleItemSelection(file.Key)}
          />
          {getFileIcon()}
          <div className="flex-1 ml-3">
            <div className="font-medium text-gray-900">
              {getFileName(file.Key)} - {file.Key}
            </div>
            <div className="text-sm text-gray-500">
              {formatFileSize(file.Size)} • {formatDate(file.LastModified)}
            </div>
          </div>
          <div className="opacity-0 group-hover:opacity-100 flex space-x-1">
            <Button
              size="sm"
              variant="ghost"
              className="h-8 w-8 p-0"
              title="Download"
            >
              <Download className="w-4 h-4" />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-8 w-8 p-0"
              title="More options"
            >
              <MoreVertical className="w-4 h-4" />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-8 w-8 p-0 text-red-600 hover:bg-red-50"
              title="Delete"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </div>
      ))}
    </div>
  );

  const renderGridView = () => (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
      {filteredFolders.map((folder) => (
        <div
          key={folder.Prefix}
          className="p-4 border rounded-lg hover:bg-gray-50 cursor-pointer group transition-all hover:shadow-sm"
          onClick={() => handleFolderClick(folder.Prefix)}
        >
          <div className="flex flex-col items-center text-center">
            <Folder className="w-12 h-12 text-blue-500 mb-2" />
            <div className="text-sm font-medium text-gray-900 truncate w-full">
              {getFolderName(folder.Prefix)}
            </div>
            <div className="text-xs text-gray-500">Folder</div>
          </div>
        </div>
      ))}

      {filteredFiles.map((file) => (
        <div
          key={file.Key}
          className="p-4 border rounded-lg hover:bg-gray-50 cursor-pointer group transition-all hover:shadow-sm"
        >
          <div className="flex flex-col items-center text-center">
            <File className="w-12 h-12 text-gray-500 mb-2" />
            <div
              className="text-sm font-medium text-gray-900 truncate w-full"
              title={getFileName(file.Key)}
            >
              {getFileName(file.Key)}
            </div>
            <div className="text-xs text-gray-500">
              {formatFileSize(file.Size)}
            </div>
          </div>
        </div>
      ))}
    </div>
  );

  if (loading) {
    return (
      <div className={`flex items-center justify-center h-64 ${className}`}>
        <div className="flex items-center space-x-2">
          <RefreshCw className="w-5 h-5 animate-spin text-blue-500" />
          <span className="text-gray-500">Loading files...</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-lg shadow-sm border ${className}`}>
      {/* Header */}
      <div className="p-6 border-b bg-gray-50">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-gray-900">File Manager</h2>
          <div className="flex items-center space-x-2">
            <Button
              onClick={handleRefresh}
              variant="outline"
              size="sm"
              className="h-9"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
            {currentPath && (
              <Button
                onClick={handleBackClick}
                variant="outline"
                size="sm"
                className="h-9"
              >
                ← Back
              </Button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div className="text-sm">{renderBreadcrumb()}</div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="p-4 border-b bg-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search files and folders..."
                className="pl-10 pr-4 py-2 border rounded-lg w-64 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Button
              onClick={() => setShowCreateFolder(true)}
              variant="outline"
              size="sm"
            >
              <Plus className="w-4 h-4 mr-2" />
              New Folder
            </Button>
            <Button variant="outline" size="sm">
              <Upload className="w-4 h-4 mr-2" />
              Upload
            </Button>
          </div>

          <div className="flex items-center space-x-2">
            <div className="text-sm text-gray-500">
              {filteredFolders.length + filteredFiles.length} items
            </div>
            <div className="border-l pl-2 flex">
              <Button
                onClick={() => setViewMode("list")}
                variant={viewMode === "list" ? "default" : "ghost"}
                size="sm"
                className="h-8 w-8 p-0"
              >
                <List className="w-4 h-4" />
              </Button>
              <Button
                onClick={() => setViewMode("grid")}
                variant={viewMode === "grid" ? "default" : "ghost"}
                size="sm"
                className="h-8 w-8 p-0"
              >
                <Grid3X3 className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Create folder input */}
        {showCreateFolder && (
          <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <div className="flex items-center space-x-3">
              <input
                type="text"
                placeholder="Folder name"
                className="flex-1 px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && handleCreateFolder()}
                autoFocus
              />
              <Button onClick={handleCreateFolder} size="sm">
                Create
              </Button>
              <Button
                onClick={() => {
                  setShowCreateFolder(false);
                  setNewFolderName("");
                }}
                variant="outline"
                size="sm"
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-6">
        {filteredFolders.length === 0 && filteredFiles.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <Folder className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p className="text-lg font-medium mb-2">No items found</p>
            <p>This folder is empty or no items match your search.</p>
          </div>
        ) : (
          <>{viewMode === "list" ? renderListView() : renderGridView()}</>
        )}
      </div>

      {/* Footer with selection info */}
      {selectedItems.size > 0 && (
        <div className="border-t p-4 bg-gray-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="text-sm font-medium text-gray-700">
                {selectedItems.size} item{selectedItems.size > 1 ? "s" : ""}{" "}
                selected
              </div>
              <button
                onClick={handleSelectAll}
                className="text-sm text-blue-600 hover:text-blue-800"
              >
                Select all
              </button>
              <button
                onClick={handleClearSelection}
                className="text-sm text-gray-600 hover:text-gray-800"
              >
                Clear selection
              </button>
            </div>
            <div className="flex items-center space-x-2">
              <Button size="sm" variant="outline">
                <Download className="w-4 h-4 mr-2" />
                Download
              </Button>
              <Button size="sm" variant="destructive">
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
