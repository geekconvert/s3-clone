// File Tree Component - Displays files and folders in a hierarchical tree structure
"use client";

import React, { useState, useEffect } from "react";
import {
  Folder, // Closed folder icon
  FolderOpen, // Open/expanded folder icon
  File, // Generic file icon
  ChevronRight, // Collapsed folder indicator (>)
  ChevronDown, // Expanded folder indicator (v)
  Download, // Download action
  Trash2, // Delete action
  MoreHorizontal, // More options menu
} from "lucide-react";
import { Button } from "./ui/button";

// Import shared types and utilities instead of duplicating them
import { S3Response, TreeItem, FileComponentProps } from "@/lib/types";
import {
  fetchS3Objects,
  formatFileSize,
  getFileName,
  getFolderName,
} from "@/lib/s3-utils";

export default function FileTree({ className }: FileComponentProps) {
  const [treeData, setTreeData] = useState<TreeItem[]>([]); // Hierarchical tree structure
  const [loading, setLoading] = useState(true); // Loading indicator
  const [selectedPath, setSelectedPath] = useState<string>(""); // Currently selected file/folder

  // TREE BUILDING FUNCTION.Convert flat S3 API response into hierarchical tree structure
  const buildTreeStructure = async (
    prefix: string = "",
    depth: number = 0
  ): Promise<TreeItem[]> => {
    // Prevent infinite recursion in case of circular references or deep nesting
    if (depth > 5) return [];

    // Fetch data for current directory level
    const data = await fetchS3Objects(prefix);
    const items: TreeItem[] = [];

    // Process folders first (they appear at top of tree)
    if (data.folders) {
      for (const folder of data.folders) {
        const folderName = getFolderName(folder.Prefix);
        items.push({
          type: "folder",
          name: folderName,
          path: folder.Prefix,
          children: [], // Initially empty, loaded when expanded
          isExpanded: false, // Start collapsed
        });
      }
    }

    // Process files second (they appear after folders)
    if (data.files) {
      for (const file of data.files) {
        const fileName = getFileName(file.Key);
        items.push({
          type: "file",
          name: fileName,
          path: file.Key,
          size: file.Size,
          lastModified: file.LastModified,
        });
      }
    }

    return items;
  };

  const loadTree = async () => {
    setLoading(true);
    const tree = await buildTreeStructure();
    setTreeData(tree);
    setLoading(false);
  };

  // FOLDER TOGGLE FUNCTION. Handles expanding/collapsing folders and lazy-loading their contents
  const toggleFolder = async (path: string) => {
    // Helper function to recursively update the tree structure
    const updateTree = (items: TreeItem[]): TreeItem[] => {
      return items.map((item) => {
        if (item.path === path && item.type === "folder") {
          // Toggle the expansion state of the target folder
          return {
            ...item,
            isExpanded: !item.isExpanded,
          };
        }
        if (item.children) {
          // Recursively update children
          return {
            ...item,
            children: updateTree(item.children),
          };
        }
        return item;
      });
    };

    // Helper function to find a specific item in the tree
    const findItem = (items: TreeItem[]): TreeItem | null => {
      for (const item of items) {
        if (item.path === path) return item;
        if (item.children) {
          const found = findItem(item.children);
          if (found) return found;
        }
      }
      return null;
    };

    const item = findItem(treeData);

    // LAZY LOADING: If folder is being expanded and doesn't have children loaded, load them
    if (
      item &&
      item.type === "folder" &&
      !item.isExpanded &&
      (!item.children || item.children.length === 0)
    ) {
      const children = await buildTreeStructure(item.path); // Fetch children from API

      // Helper function to update tree with the new children
      const updateTreeWithChildren = (items: TreeItem[]): TreeItem[] => {
        return items.map((treeItem) => {
          if (treeItem.path === path && treeItem.type === "folder") {
            return {
              ...treeItem,
              children, // Add the loaded children
              isExpanded: true, // Expand the folder
            };
          }
          if (treeItem.children) {
            return {
              ...treeItem,
              children: updateTreeWithChildren(treeItem.children),
            };
          }
          return treeItem;
        });
      };
      setTreeData(updateTreeWithChildren(treeData));
    } else {
      // Simple toggle without loading new data
      setTreeData(updateTree(treeData));
    }
  };

  useEffect(() => {
    const initTree = async () => {
      setLoading(true);
      const tree = await buildTreeStructure();
      setTreeData(tree);
      setLoading(false);
    };
    initTree();
  }, []);

  // Using shared formatFileSize utility instead of duplicate function

  const renderTreeItem = (item: TreeItem, level: number = 0) => {
    const indentStyle = { paddingLeft: `${level * 20 + 12}px` };

    return (
      <div key={item.path}>
        <div
          className={`flex items-center py-1.5 px-3 hover:bg-gray-100 cursor-pointer group transition-colors ${
            selectedPath === item.path
              ? "bg-blue-50 border-r-2 border-blue-500"
              : ""
          }`}
          style={indentStyle}
          onClick={() => {
            if (item.type === "folder") {
              toggleFolder(item.path);
            } else {
              setSelectedPath(item.path);
            }
          }}
        >
          <div className="flex items-center flex-1 min-w-0">
            {item.type === "folder" ? (
              <>
                {item.children && item.children.length > 0 ? (
                  item.isExpanded ? (
                    <ChevronDown className="w-4 h-4 text-gray-400 mr-1 flex-shrink-0" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-gray-400 mr-1 flex-shrink-0" />
                  )
                ) : (
                  <div className="w-4 h-4 mr-1 flex-shrink-0" />
                )}
                {item.isExpanded ? (
                  <FolderOpen className="w-4 h-4 text-blue-500 mr-2 flex-shrink-0" />
                ) : (
                  <Folder className="w-4 h-4 text-blue-500 mr-2 flex-shrink-0" />
                )}
              </>
            ) : (
              <>
                <div className="w-4 h-4 mr-1 flex-shrink-0" />
                <File className="w-4 h-4 text-gray-500 mr-2 flex-shrink-0" />
              </>
            )}

            <span
              className="text-sm font-medium truncate flex-1"
              title={item.name}
            >
              {item.name}
            </span>

            {item.type === "file" && item.size !== undefined && (
              <span className="text-xs text-gray-500 ml-2 flex-shrink-0">
                {formatFileSize(item.size)}
              </span>
            )}
          </div>

          {item.type === "file" && (
            <div className="opacity-0 group-hover:opacity-100 flex items-center ml-2">
              <Button
                size="sm"
                variant="ghost"
                className="h-6 w-6 p-0"
                title="More options"
                onClick={(e) => {
                  e.stopPropagation();
                  // Handle more options
                }}
              >
                <MoreHorizontal className="w-3 h-3" />
              </Button>
            </div>
          )}
        </div>

        {/* Render children if folder is expanded */}
        {item.type === "folder" && item.isExpanded && item.children && (
          <div>
            {item.children.map((child) => renderTreeItem(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <div className={`flex items-center justify-center h-64 ${className}`}>
        <div className="text-gray-500">Loading file tree...</div>
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-lg shadow-sm border ${className}`}>
      <div className="p-4 border-b bg-gray-50">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-gray-900">File Explorer</h3>
          <Button onClick={loadTree} variant="outline" size="sm">
            Refresh
          </Button>
        </div>
      </div>

      <div className="max-h-96 overflow-y-auto">
        {treeData.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Folder className="w-8 h-8 mx-auto mb-2 text-gray-300" />
            <p>No files or folders found</p>
          </div>
        ) : (
          <div className="py-2">
            {treeData.map((item) => renderTreeItem(item))}
          </div>
        )}
      </div>

      {/* Selected file info */}
      {selectedPath && (
        <div className="border-t p-3 bg-gray-50 text-xs text-gray-600">
          <div className="flex items-center justify-between">
            <span className="truncate">Selected: {selectedPath}</span>
            <div className="flex space-x-1 ml-2">
              <Button size="sm" variant="ghost" className="h-6 px-2">
                <Download className="w-3 h-3 mr-1" />
                Download
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-6 px-2 text-red-600"
              >
                <Trash2 className="w-3 h-3 mr-1" />
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
