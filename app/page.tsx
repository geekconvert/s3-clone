// Main Home Page Component - The entry point of our S3 File Manager application
// This component orchestrates the overall layout and combines our various UI components

import NavBar from "@/components/nav"; // Top navigation bar
import FileManager from "@/components/file-manager"; // Main file management interface
import FileTree from "@/components/file-tree"; // Sidebar tree navigation

export default function Home() {
  return (
    // Main container - full height with light gray background
    <div className="min-h-screen bg-gray-50">
      {/* Navigation bar at the top */}
      <NavBar />

      {/* Main content area with responsive container and padding */}
      <main className="container mx-auto px-4 py-8">
        {/* Two-column responsive grid layout */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* LEFT SIDEBAR - File tree navigation (1/4 width on large screens) */}
          <div className="lg:col-span-1">
            <FileTree className="h-fit" />
          </div>

          {/* MAIN CONTENT AREA - Detailed file manager (3/4 width on large screens) */}
          <div className="lg:col-span-3">
            <FileManager />
          </div>
        </div>
      </main>
    </div>
  );
}
