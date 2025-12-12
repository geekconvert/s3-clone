// This directive tells Next.js that this component should run on the client side
// (in the browser) rather than being server-side rendered
"use client";

import React, { useState, useEffect } from "react";
// Import icons from lucide-react - a popular icon library
import { Folder, File, ChevronRight, Download, Trash2 } from "lucide-react";
import { Button } from "./ui/button";

// Import shared types and utilities instead of duplicating them
import { S3Response, FileComponentProps } from "@/lib/types";
import {
  fetchS3Objects,
  formatFileSize,
  formatDate,
  getFileName,
  getFolderName,
  getParentPath,
  getBreadcrumbParts,
  toggleSelection,
} from "@/lib/s3-utils";

export default function FileExplorer({ className }: FileComponentProps) {
  // STATE MANAGEMENT
  // currentPath tracks which folder we're currently viewing (empty string = root)
  const [currentPath, setCurrentPath] = useState<string>("");

  // items holds the files and folders data fetched from the API
  const [items, setItems] = useState<S3Response>({ files: [], folders: [] });

  // loading indicates whether we're currently fetching data from the API
  const [loading, setLoading] = useState(true);

  // selectedItems tracks which files/folders the user has selected (using a Set for performance)
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());

  // FETCH FUNCTION
  // This function calls our Next.js API route to get files and folders
  const fetchObjects = async (prefix: string = "") => {
    setLoading(true); // Show loading state while fetching
    try {
      // Make HTTP request to our API endpoint with the current folder prefix
      const response = await fetch(
        `/api/objects?prefix=${encodeURIComponent(prefix)}`
      );
      const data: S3Response = await response.json();
      setItems(data); // Update state with the received data
    } catch (error) {
      console.error("Error fetching objects:", error);
      // In a production app, you might want to show an error message to the user
    } finally {
      setLoading(false); // Hide loading state whether success or failure
    }
  };

  // EFFECT HOOK
  // This runs whenever currentPath changes - it fetches the contents of the new folder
  useEffect(() => {
    fetchObjects(currentPath);
  }, [currentPath]); // Dependency array: only re-run when currentPath changes

  // EVENT HANDLERS
  // Handle clicking on a folder - navigate into it
  const handleFolderClick = (folderPrefix: string) => {
    setCurrentPath(folderPrefix); // This will trigger the useEffect above
  };

  // Handle clicking the back button - navigate to parent folder
  const handleBackClick = () => {
    // Split the current path and remove the last folder to go up one level
    const pathParts = currentPath.split("/").filter(Boolean); // filter(Boolean) removes empty strings
    pathParts.pop(); // Remove the last folder name
    // Reconstruct the parent path (or empty string for root)
    const parentPath = pathParts.length > 0 ? pathParts.join("/") + "/" : "";
    setCurrentPath(parentPath);
  };

  // Handle selecting/deselecting files and folders
  const toggleItemSelection = (itemKey: string) => {
    setSelectedItems((prev) => {
      const newSet = new Set(prev); // Create a new Set to maintain immutability
      if (newSet.has(itemKey)) {
        newSet.delete(itemKey); // Deselect if already selected
      } else {
        newSet.add(itemKey); // Select if not selected
      }
      return newSet;
    });
  };

  // UTILITY FUNCTIONS
  // Convert bytes to human-readable format (e.g., 1024 bytes → 1 KB)
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024; // 1 KB = 1024 bytes
    const sizes = ["Bytes", "KB", "MB", "GB"];
    // Math.log calculates which unit to use (0=Bytes, 1=KB, 2=MB, etc.)
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    // Calculate the value and format to 2 decimal places
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  // Convert ISO date string to user-friendly format
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString(); // Uses user's locale settings
  };

  // BREADCRUMB COMPONENT
  // Renders the current path as clickable breadcrumbs (e.g., Root > Folder1 > Folder2)
  const renderBreadcrumb = () => {
    // If we're at root, just show "Root"
    if (!currentPath) return <div className="text-sm text-gray-500">Root</div>;

    // Split the path into individual folder names
    const pathParts = currentPath.split("/").filter(Boolean);
    return (
      <div className="flex items-center space-x-1 text-sm">
        {/* Root button - always clickable to go back to top level */}
        <button
          onClick={() => setCurrentPath("")}
          className="text-blue-600 hover:text-blue-800"
        >
          Root
        </button>
        {/* Render each folder in the path as a clickable breadcrumb */}
        {pathParts.map((part, index) => (
          <React.Fragment key={index}>
            {/* Chevron separator between breadcrumb items */}
            <ChevronRight className="w-4 h-4 text-gray-400" />
            <button
              onClick={() => {
                // When clicked, navigate to this specific level in the path
                const newPath = pathParts.slice(0, index + 1).join("/") + "/";
                setCurrentPath(newPath);
              }}
              className="text-blue-600 hover:text-blue-800"
            >
              {part}
            </button>
          </React.Fragment>
        ))}
      </div>
    );
  };

  // LOADING STATE
  // Show a loading spinner while data is being fetched
  if (loading) {
    return (
      <div className={`flex items-center justify-center h-64 ${className}`}>
        <div className="text-gray-500">Loading...</div>
      </div>
    );
  }

  // MAIN RENDER
  return (
    <div className={`bg-white rounded-lg shadow-sm border ${className}`}>
      {/* HEADER SECTION */}
      <div className="p-4 border-b">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">File Explorer</h2>
          {/* Only show back button if we're not at root level */}
          {currentPath && (
            <Button onClick={handleBackClick} variant="outline" size="sm">
              ← Back
            </Button>
          )}
        </div>
        {/* Show current location as breadcrumbs */}
        <div className="mt-2">{renderBreadcrumb()}</div>
      </div>

      {/* CONTENT SECTION */}
      <div className="p-4">
        {/* Check if current folder is empty */}
        {items.folders.length === 0 && items.files.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            This folder is empty
          </div>
        ) : (
          <div className="space-y-1">
            {/* RENDER FOLDERS FIRST */}
            {items.folders.map((folder) => (
              <div
                key={folder.Prefix} // Use Prefix as unique key
                className="flex items-center p-2 hover:bg-gray-50 rounded-md cursor-pointer group"
                onClick={() => handleFolderClick(folder.Prefix)}
              >
                {/* Checkbox for selecting folders */}
                <input
                  type="checkbox"
                  className="mr-3"
                  checked={selectedItems.has(folder.Prefix)}
                  onChange={(e) => {
                    e.stopPropagation(); // Prevent triggering folder navigation
                    toggleItemSelection(folder.Prefix);
                  }}
                />
                {/* Folder icon */}
                <Folder className="w-5 h-5 text-blue-500 mr-3" />
                <div className="flex-1">
                  <div className="font-medium">
                    {/* Extract just the folder name from the full prefix */}
                    {/* e.g., "my folder a/" becomes "my folder a" */}
                    {folder.Prefix.split("/").slice(-2, -1)[0] || folder.Prefix}
                  </div>
                  <div className="text-sm text-gray-500">Folder</div>
                </div>
                {/* Chevron indicates this item is clickable/navigable */}
                <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-gray-600" />
              </div>
            ))}

            {/* RENDER FILES AFTER FOLDERS */}
            {items.files.map((file) => (
              <div
                key={file.Key} // Use Key as unique identifier
                className="flex items-center p-2 hover:bg-gray-50 rounded-md group"
              >
                {/* Checkbox for selecting files */}
                <input
                  type="checkbox"
                  className="mr-3"
                  checked={selectedItems.has(file.Key)}
                  onChange={() => toggleItemSelection(file.Key)}
                />
                {/* Generic file icon */}
                <File className="w-5 h-5 text-gray-500 mr-3" />
                <div className="flex-1">
                  <div className="font-medium">
                    {/* Extract just the filename from the full path */}
                    {/* e.g., "folder/subfolder/file.txt" becomes "file.txt" */}
                    {file.Key.split("/").pop()}
                  </div>
                  <div className="text-sm text-gray-500">
                    {/* Show file size and last modified date */}
                    {formatFileSize(file.Size)} • Modified{" "}
                    {formatDate(file.LastModified)}
                  </div>
                </div>
                {/* Action buttons - only visible on hover */}
                <div className="opacity-0 group-hover:opacity-100 flex space-x-1">
                  <Button size="sm" variant="ghost" className="h-8 w-8 p-0">
                    <Download className="w-4 h-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 p-0 text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* FOOTER SECTION - only shown when items are selected */}
      {selectedItems.size > 0 && (
        <div className="border-t p-4 bg-gray-50">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-600">
              {/* Display count of selected items with proper pluralization */}
              {selectedItems.size} item{selectedItems.size > 1 ? "s" : ""}{" "}
              selected
            </div>
            <div className="space-x-2">
              {/* Clear selection button */}
              <Button
                size="sm"
                variant="outline"
                onClick={() => setSelectedItems(new Set())} // Reset to empty Set
              >
                Clear Selection
              </Button>
              {/* Bulk delete button for selected items */}
              <Button size="sm" variant="destructive">
                Delete Selected
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
