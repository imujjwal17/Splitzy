import React from "react";
import Image from "next/image";
import {
  BookUser,
  LayoutDashboard,
  Clock,
  NotebookText,
  Users,
  UserPlus,
  Settings,
} from "lucide-react";
function Dashboard() {
  return (
    <aside className="w-[250px] h-screen bg-[#121217] flex flex-col justify-between text-white">
      <div>
        <div className="flex items-center px-4 py-6 space-x-1.5">
          <Image src="/logo_.png" width={60} height={60} alt="Splitzy Logo" />
          <h1 className="text-3xl font-semibold bg-gradient-to-r from-[#facc15] to-[#10b981] bg-clip-text text-transparent">
            Splitzy
          </h1>
        </div>

        {/* navigation */}
        <div className="px-4 font-rubik">
          <p className="text-gray-500 mb-2">Main</p>
          <ul className="space-y-4">
            <li className="flex items-center gap-2 text-xl">
              <LayoutDashboard size={18} />
              <span>Dashboard</span>
            </li>
            <li className="flex items-center gap-2 text-xl">
              <BookUser size={18} />
              <span>Friends</span>
            </li>
            <li className="flex items-center gap-2 text-xl">
              <Clock size={18} />
              <span>Activity</span>
            </li>
            <li className="flex items-center gap-2 text-xl">
              <NotebookText size={18} />
              <span>Ledgers</span>
            </li>
          </ul>
          <p className="text-gray-500 mt-6 mb-2">Groups</p>
          <ul className="space-y-4">
            <li className="flex items-center gap-2 text-xl">
              <Users size={18} />
              <span>My Groups</span>
            </li>
            <li className="flex items-center gap-2 text-xl">
              <UserPlus size={18} />
              <span>Create Groups</span>
            </li>
          </ul>
        </div>

        {/* Footer */}
      </div>
      <div className="px-4 py-6">
        <div className="flex items-center space-x-2 mb-3">
          <div className="w-7 h-7 rounded-full bg-gray-300"></div>
          <span>Profile</span>
        </div>
        <div className="flex items-center space-x-2">
          <Settings size={18} />
          <span>Settings</span>
        </div>
      </div>
    </aside>
  );
}

export default Dashboard;
