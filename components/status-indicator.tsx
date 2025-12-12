// Status Indicator Component - Shows the connection status to S3 API
// This helps users understand if their file operations will work
"use client";

import React, { useState, useEffect } from "react";
import { Wifi, WifiOff, AlertCircle } from "lucide-react";

interface StatusIndicatorProps {
  className?: string;
}

export default function StatusIndicator({ className }: StatusIndicatorProps) {
  // Track connection status with three possible states
  const [status, setStatus] = useState<"online" | "offline" | "error">(
    "offline"
  );
  // Track when we last checked the connection for user info
  const [lastChecked, setLastChecked] = useState<Date>(new Date());

  // CONNECTION CHECKING FUNCTION.Makes a lightweight request to test API availability
  const checkConnection = async () => {
    try {
      // Use HEAD request - gets response headers only, no body data.This is more efficient than a full GET request for status checking
      const response = await fetch("/api/objects?prefix=", { method: "HEAD" });
      if (response.ok) {
        setStatus("online");
      } else {
        setStatus("error");
      }
    } catch (error) {
      setStatus("offline");
      console.error("Connection check failed:", error);
    }
    setLastChecked(new Date()); // Update timestamp regardless of result
  };

  // EFFECT HOOK - Set up automatic connection monitoring
  useEffect(() => {
    // Check connection immediately when component mounts
    checkConnection();

    // Set up interval to check connection every 30 seconds (30000 milliseconds)
    const interval = setInterval(checkConnection, 30000);

    // Cleanup function - runs when component unmounts.This prevents memory leaks by clearing the interval
    return () => clearInterval(interval);
  }, []); // Empty dependency array means this effect runs once on mount

  // These functions return appropriate icons based on current status
  const getStatusIcon = () => {
    switch (status) {
      case "online":
        return <Wifi className="w-4 h-4 text-green-500" />; // Connected icon
      case "offline":
        return <WifiOff className="w-4 h-4 text-red-500" />; // Disconnected icon
      case "error":
        return <AlertCircle className="w-4 h-4 text-yellow-500" />; // Warning icon
    }
  };

  // Return user-friendly status text
  const getStatusText = () => {
    switch (status) {
      case "online":
        return "Connected"; // API is working
      case "offline":
        return "Offline"; // Cannot reach API
      case "error":
        return "Error"; // API reachable but returning errors
    }
  };

  // Return appropriate CSS classes for styling based on status
  const getStatusColor = () => {
    switch (status) {
      case "online":
        return "text-green-600 bg-green-50 border-green-200"; // Green theme
      case "offline":
        return "text-red-600 bg-red-50 border-red-200"; // Red theme
      case "error":
        return "text-yellow-600 bg-yellow-50 border-yellow-200"; // Yellow theme
    }
  };

  // RENDER THE STATUS INDICATOR
  return (
    <div
      className={`inline-flex items-center space-x-2 px-3 py-1.5 rounded-full border text-sm font-medium ${getStatusColor()} ${className}`}
    >
      {/* Status icon (changes based on connection state) */}
      {getStatusIcon()}

      {/* Status text */}
      <span>{getStatusText()}</span>

      {/* Last checked timestamp - helps user understand data freshness */}
      <span className="text-xs opacity-75">
        •{" "}
        {lastChecked.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })}
      </span>
    </div>
  );
}
