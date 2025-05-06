import React from "react";
import CardWrapper from "./ui/cardWrapper";
import { UserPlus, RefreshCw, PlusCircle, MessageSquare } from "lucide-react";
const notifications = [
  {
    icon: <UserPlus className="text-purple-400" />,
    text: "Ujjwal sent you a friend request",
    time: "2 hours ago",
    actions: true,
  },
  {
    icon: <PlusCircle className="text-blue-400" />,
    text: "Alex added a new expense: 'Groceries'",
    time: "1 hour ago",
  },
  {
    icon: <RefreshCw className="text-green-400" />,
    text: "Morgan wants to settle up $120.75",
    time: "3 hours ago",
  },
  {
    icon: <MessageSquare className="text-yellow-400" />,
    text: "Taylor commented on 'Weekend trip'",
    time: "Yesterday",
  },
];

function Notification() {
  return (
    <CardWrapper classname="w-full relative p-5 rounded-2xl border border-white/10 bg-gradient-to-br from-white/10 via-white/5 to-white/10 backdrop-blur-xl before:absolute before:inset-0 before:rounded-2xl before:border before:border-white/20 before:opacity-10 before:pointer-events-none transition-shadow duration-300">
      <h2 className="text-2xl mb-2 font-semibold font-rubik">Notifications</h2>
      <p className="text-sm mb-6 text-gray-400 font-rubik">
        Recent Updates & Request
      </p>
      <ul className="space-y-3">
        {notifications.map((note, idx) => (
          <li key={idx} className="flex justify-between items-center rounded-md px-3 py-2 bg-[#2c2c2e]">
            <div className="flex items-center gap-2">
              {note.icon}
              <div>
                <p className="text-sm">{note.text}</p>
                <p className="text-xs text-gray-400">{note.time}</p>
              </div>
            </div>
            {note.actions && (
              <div className="flex gap-2">
                <button className="text-green-400 p-2 bg-transparent border border-green-600 rounded-xl">✔</button>
                <button className="text-red-400 p-2 bg-transparent border border-red-600 rounded-xl">✖</button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </CardWrapper>
  );
}

export default Notification;
