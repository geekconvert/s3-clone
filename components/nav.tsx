import { UserButton } from "@clerk/nextjs";
import * as React from "react";
import StatusIndicator from "./status-indicator";

const NavBar: React.FC = () => {
  return (
    <nav className="bg-white border-b border-gray-200 px-6 py-4">
      <div className="flex justify-between items-center">
        <div className="flex items-center space-x-4">
          <h1 className="text-xl font-bold text-gray-900">S3 File Manager</h1>
          <StatusIndicator />
        </div>
        <div>
          <UserButton />
        </div>
      </div>
    </nav>
  );
};

export default NavBar;
