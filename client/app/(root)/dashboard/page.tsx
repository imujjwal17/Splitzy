"use client";

import React from "react";
import Card from "@/components/card";
import Button from "@/components/button";
import RecentTransactions from "@/components/recentTransactions";
import Notification from "@/components/notification";
import FriendBalances from "@/components/FriendBalances";
export default function DashboardPage() {
  return (
    <div className="container mx-auto p-4">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-4xl font-bold font-rubik">Dashboard</h1>
          <p>Manage your expenses and track balances with friends</p>
        </div>
        <Button>
          <span className="font-bold">+</span>Add Expense
        </Button>
      </div>
      {/* Card Components */}
      <div className="grid grid-cols-4 gap-4">
        <Card
          title="Total Balance"
          subtitle="Across all friends and groups"
          amount="₹2,500"
          amountColor="text-transparent bg-purple-500 bg-clip-text"
          footer={
            <span>
              <span className="text-green-400">↑ 12%</span> from last month
            </span>
          }
          footerColor="text-gray-400"
        />

        <Card
          title="You will give"
          subtitle="Total amount you have taken from others"
          amount="₹1,200"
          amountColor="text-transparent bg-red-600 bg-clip-text"
          footer="from 5 months"
          footerColor="text-gray-400"
        />

        <Card
          title="You will get"
          subtitle="Total amount you will get "
          amount="₹3,700"
          amountColor="text-transparent bg-green-600 bg-clip-text"
          footer="from 3 friends"
          footerColor="text-gray-400"
        />
        <Card
          title="Recent Activity"
          subtitle="last 30 days"
          amount="12"
          amountColor="text-white text-transparent bg-clip-text"
          footer={
            <span>
              <span className="text-green-300">↑ 3</span> more than previous
              period
            </span>
          }
          footerColor="text-gray-400"
        />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-4 min-h-[70vh] ">
        <div className="flex flex-col gap-6">
          <RecentTransactions />
        </div>
        <div className="flex flex-col gap-6">
          <FriendBalances />
          <Notification/>
        </div>
      </div>
    </div>
  );
}
