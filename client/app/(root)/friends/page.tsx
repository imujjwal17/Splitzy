"use client";
import React from 'react';
import Button from '../../../components/button';
import { UserPlus } from 'lucide-react';

function Friends() {
  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-4xl font-bold font-rubik">Friends</h1>
          <p>Manage your friends and incoming requests</p>
        </div>
        <Button children={undefined}>
          <UserPlus className="w-4 h-4 font-bold" />
          Add friends
        </Button>
      </div>
    </div>
  );
}

export default Friends;
