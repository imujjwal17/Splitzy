import React from "react";
import CardWrapper from "./ui/cardWrapper";
import { MessageSquare, RefreshCw } from "lucide-react";
const balance = [
    { name: "Ujjwal", balance: 4000, type: "owes you" },
    { name: "Anubhav", balance: 4000, type: "owes you" },
    { name: "Anshu", balance: 4000, type: "owes you" },
    { name: "Mihir", balance: -3009, type: "You owe" },
];
const FriendBalances = () => {
  return (
    <CardWrapper classname="relative p-5 rounded-2xl border border-white/10 bg-gradient-to-br from-white/10 via-white/5 to-white/10 backdrop-blur-xl before:absolute before:inset-0 before:rounded-2xl before:border before:border-white/20 before:opacity-10 before:pointer-events-none transition-shadow duration-300 flex-1">
      <h2 className="text-2xl font-semibold font-rubik mb-2">
        Friend Balances
      </h2>
      <p className="text-sm text-gray-400 font-rubik mb-6 ">
        Current balances with your friends
      </p>
      <ul className="space-y-6 font-rubik">
        {balance.map((bal, idx) => (
          <li key={idx} className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-white/50" />
              <div>
                <p className="font-medium">{bal.name}</p>
                <span
                  className={`text-sm ${
                    bal.balance > 0 ? "text-green-400" : "text-red-400"
                  }`}
                >
                  {bal.balance > 0
                    ? `Owes you ₹${bal.balance.toFixed(2)}`
                    : `You owe ₹${Math.abs(bal.balance).toFixed(2)}`}
                </span>
              </div>
            </div>
            <div className="flex gap-2">
              <div className="p-2 rounded-full hover:bg-purple-600/80 transition">
                <MessageSquare
                  size={18}
                  className="text-white cursor-pointer"
                />
              </div>
              <div className="p-2 rounded-full  hover:bg-purple-600/80 transition">
                <RefreshCw size={18} className="text-white cursor-pointer" />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </CardWrapper>
  );
};

export default FriendBalances;
