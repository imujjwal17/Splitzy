"use client";

import React from "react";
import Card from "../../../components/card";
export default function DashboardPage() {
  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-4xl font-bold font-rubik">Dashboard</h1>
          <p>Manage your expenses and track balances with friends</p>
        </div>
        <button className="flex text-white bg-[#8b5cf6] hover:bg-[#7c3aed] rounded-lg font-bold text-sm gap-1 px-4 py-2">
          <span className="font-bold">+</span>Add Expense
        </button>
      </div>
      {/* Card Components */}
      <div className="grid grid-cols-4 gap-4">
        <Card
          title="Total Balance"
          subtitle="Across all friends and groups"
          amount="₹2,500"
          amountColor="text-transparent bg-gradient-to-r from-purple-400 via-blue-500 to-purple-600 bg-clip-text"
          footer={
            <span>
              <span className="text-green-400">↑ 12%</span> from last month
            </span>
          }
          footerColor="text-gray-400"
        />

        <Card
          title="You Owe"
          subtitle="Total amount you owe to others"
          amount="₹1,200"
          amountColor="text-transparent bg-gradient-to-r from-red-400 via-red-900 to-yellow-600 bg-clip-text"
          footer="from 5 months"
          footerColor="text-gray-400"
        />

        <Card
          title="You Are Owed"
          subtitle="Total amount others owe you"
          amount="₹3,700"
          amountColor="text-transparent bg-gradient-to-r from-blue-400 to-indigo-600 bg-clip-text"
          footer="to 3 friends"
          footerColor="text-gray-400"
        />
        <Card
          title="Recent Activity"
          subtitle="last 30 days"
          amount="12"
          amountColor="text-white text-transparent bg-clip-text"
          footer={
            <span>
              <span className="text-green-300">↑ 3</span> more than previous period
            </span>
          }
          footerColor="text-gray-400"
        />
      </div>
    </div>
  );
}
