import React from "react";
import CardWrapper from "./ui/cardWrapper";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";

const transactions = [
  {
    name: "Ujjwal",
    desc: "Medicine Products",
    amount: 4000,
    type: "you",
    date: "Today",
  },
  {
    name: "Anubhav",
    desc: "Movie Ticket",
    amount: 1030,
    type: "they",
    date: "Yesterday",
  },
  { name: "ANSHU", desc: "Pizza", amount: 100, type: "you", date: "Apr 19" },
  {
    name: "Shivam",
    desc: "Grocery",
    amount: 220,
    type: "they",
    date: "Apr 20",
  },
  {
    name: "Sumit",
    desc: "Metro",
    amount: 100,
    type: "you",
    date: "Apr 23",
  },
];

function RecentTransactions() {
  return (
    <div className="relative p-5 rounded-2xl border border-white/10 bg-gradient-to-br from-white/10 via-white/5 to-white/10 backdrop-blur-xl before:absolute before:inset-0 before:rounded-2xl before:border before:border-white/20 before:opacity-10 before:pointer-events-none transition-shadow duration-300 flex-1">
      <h2 className="text-2xl font-bold mb-2 font-rubik">Recent Transactions</h2>
      <p className="mb-6 text-sm text-gray-400 font-rubik">
        Your latest expense activities
      </p>
      <ul className="space-y-6 font-rubik">
        {transactions.map((txn, idx) => (
          <li
            key={idx}
            className="flex items-center justify-between hover:scale-[1.02] transition-transform duration-200 font-rubik"
          >
            {/* Left side */}
            <div className="flex items-center gap-3 font-rubik">
              {/* Avatar circle */}
              <div className="h-10 w-10 rounded-full bg-white/20 backdrop-blur-md font-rubik" />
              <div>
                <p className="font-medium">{txn.name}</p>
                <p className="text-sm text-gray-400">{txn.desc}</p>
              </div>
            </div>

            {/* Right side */}
            <div className="flex flex-col items-end gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`flex items-center gap-1 text-xs px-2 py-1 rounded-full border ${
                    txn.type === "you"
                      ? "border-green-400 text-green-400"
                      : "border-red-400 text-red-400"
                  }`}
                >
                  {txn.type === "you" ? (
                    <ArrowUpRight size={14} />
                  ) : (
                    <ArrowDownRight size={14} />
                  )}
                  {txn.type === "you" ? "You paid" : "They paid"}
                </span>
                <span className="text-white font-semibold">₹{txn.amount}</span>
              </div>
              <p className="text-xs text-gray-400">{txn.date}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default RecentTransactions;
