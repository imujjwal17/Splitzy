"use client";
import React, { useState } from "react";
import Button from "../../../components/button";
import {
  UserPlus,
  Users,
  Bell,
  BanknoteArrowDown,
  BanknoteArrowUp,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

function Friends() {
  const [searchQuery, setSearchQuery] = useState("");

  // Updated friend data to include amounts
  const friends = [
    { id: 1, name: "Alex Chan", amount: 42.5 },
    { id: 2, name: "Taylor Kim", amount: 23.0 },
    { id: 3, name: "Jordan Smith", amount: -15.99 },
    { id: 4, name: "Morgan Lee", amount: -120.75 },
  ];

  const friendRequests = [];
  const pendingRequests = [];

  return (
    <div className="container mx-auto p-4">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-4xl font-bold">Friends</h1>
          <p className="text-gray-400">
            Manage your friends and incoming requests
          </p>
        </div>
        <Button>
          <UserPlus className="w-4 h-4 mr-2" />
          Add Friend
        </Button>
      </div>

      <div className="mb-6">
        <input
          type="text"
          placeholder="Search Friends..."
          className="w-full p-2 bg-[#1C1C1A] border border-[#3b3b3e] rounded-lg text-white"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <Tabs defaultValue="all-friends" className="w-full">
        <TabsList className="mb-4 text-white h-10 border border-[#3b3b3e] bg-[#1C1C1A]">
          <TabsTrigger
            value="all-friends"
            className="data-[state=active]:bg-black"
          >
            <Users className="w-4 h-4" />
            All Friends
          </TabsTrigger>
          <TabsTrigger value="GET" className="data-[state=active]:black">
            <BanknoteArrowUp className="w-4 h-4" />
            Over You
          </TabsTrigger>
          <TabsTrigger value="GIVE" className="data-[state=active]:bg-black">
            <BanknoteArrowDown className="w-4 h-4" />
            You Owe
          </TabsTrigger>
          <TabsTrigger
            value="requests"
            className="data-[state=active]:bg-black"
          >
            <Bell className="w-4 h-4" />
            Requests
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all-friends">
          <div className="bg-[#1C1C1A] rounded-lg p-4 shadow">
            <h2 className="text-2xl font-bold">All Friends</h2>
            <p className="mb-6 text-sm text-gray-400">
              Your current connections
            </p>
            {friends.length > 0 ? (
              <div className="space-y-3">
                {friends
                  .filter((friend) =>
                    friend.name
                      .toLowerCase()
                      .includes(searchQuery.toLowerCase())
                  )
                  .map((friend) => (
                    <div
                      key={friend.id}
                      className="flex items-center justify-between p-3 hover:bg-[#2A2A28] rounded-lg"
                    >
                      <div>
                        <p className="font-medium">{friend.name}</p>
                        <p className="text-sm">
                          {friend.amount > 0 ? (
                            <span className="text-green-400">
                              {friend.name.split(" ")[0]} owes you $
                              {friend.amount.toFixed(2)}
                            </span>
                          ) : (
                            <span className="text-red-400">
                              You owe {friend.name.split(" ")[0]} $
                              {Math.abs(friend.amount).toFixed(2)}
                            </span>
                          )}
                        </p>
                      </div>
                      <Button className="border-gray-600 hover:bg-[#2A2A28]">
                        Message
                      </Button>
                    </div>
                  ))}
              </div>
            ) : (
              <p className="text-center text-gray-400 py-8">No friends found</p>
            )}
          </div>
        </TabsContent>

        <TabsContent value="GET">
          <div className="bg-[#1C1C1A] rounded-lg p-4 shadow">
            <h2 className="text-2xl font-bold">Over You</h2>
            <p className="mb-6 text-sm text-gray-400">
              People who owe you money
            </p>
            {friends.filter((f) => f.amount > 0).length > 0 ? (
              <div className="space-y-2">
                {friends
                  .filter(
                    (friend) =>
                      friend.amount > 0 &&
                      friend.name
                        .toLowerCase()
                        .includes(searchQuery.toLowerCase())
                  )
                  .map((friend) => (
                    <div
                      key={friend.id}
                      className="flex items-center justify-between p-3 hover:bg-[#2A2A28] rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <div>
                          <p className="font-medium">{friend.name}</p>
                          <p className="text-sm text-gray-400">
                            <span className="text-green-400">
                              {friend.name.split(" ")[0]} owes you $
                              {friend.amount.toFixed(2)}
                            </span>
                          </p>
                        </div>
                      </div>
                      <Button className="border-gray-600 hover:bg-[#2A2A28]">
                        Message
                      </Button>
                    </div>
                  ))}
              </div>
            ) : (
              <p className="text-center text-gray-400 py-8">
                No debts owed to you
              </p>
            )}
          </div>
        </TabsContent>

        <TabsContent value="GIVE">
          <div className="bg-[#1C1C1A] rounded-lg p-4 shadow">
            <h2 className="text-2xl font-bold">You Owe</h2>
            <p className="mb-6 text-sm text-gray-400">
              People you owe money to
            </p>
            {friends.filter((f) => f.amount < 0).length > 0 ? (
              <div className="space-y-2">
                {friends
                  .filter(
                    (friend) =>
                      friend.amount < 0 &&
                      friend.name
                        .toLowerCase()
                        .includes(searchQuery.toLowerCase())
                  )
                  .map((friend) => (
                    <div
                      key={friend.id}
                      className="flex items-center justify-between p-3 hover:bg-[#2A2A28] rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <div>
                          <p className="font-medium">{friend.name}</p>
                          <p className="text-sm text-gray-400">
                            <span className="text-red-400">
                              You owe {friend.name.split(" ")[0]} $
                              {Math.abs(friend.amount).toFixed(2)}
                            </span>
                          </p>
                        </div>
                      </div>
                      <Button className="border-gray-600 hover:bg-[#2A2A28]">
                        Message
                      </Button>
                    </div>
                  ))}
              </div>
            ) : (
              <p className="text-center text-gray-400 py-8">No debts you owe</p>
            )}
          </div>
        </TabsContent>

        <TabsContent value="requests">
          <div className="bg-[#1C1C1A] rounded-lg p-4 shadow">
            <h2 className="text-2xl font-bold">Requests</h2>
            <p className="mb-6 text-sm text-gray-400">
              Pending friend requests
            </p>
            {friendRequests.length > 0 ? (
              <div className="space-y-2">
                {friendRequests
                  .filter((request) =>
                    request.name
                      .toLowerCase()
                      .includes(searchQuery.toLowerCase())
                  )
                  .map((request) => (
                    <div
                      key={request.id}
                      className="flex items-center justify-between p-3 hover:bg-[#2A2A28] rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <div>
                          <p className="font-medium">{request.name}</p>
                          <p className="text-sm text-gray-400">
                            Wants to be friends
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button>Accept</Button>
                        <Button className="border-gray-600 hover:bg-[#2A2A28]">
                          Decline
                        </Button>
                      </div>
                    </div>
                  ))}
              </div>
            ) : (
              <p className="text-center text-gray-400 py-8">
                No friend requests
              </p>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default Friends;
