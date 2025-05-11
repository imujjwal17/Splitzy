import React from 'react'
import Card from "@/components/card";
import Button from "@/components/button";

function groups() {
  return (
    <div>
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-4xl font-bold font-rubik">Groups</h1>
              <p>Create and manage expense groups with friends</p>
            </div>
            <Button>
              <span className="font-bold">+</span>New Group
            </Button>
          </div>
          {/*  need to fix this  */}
          <div className="grid grid-cols-4 gap-4">
        <Card 
          title="Weekend Trip"
          subtitle="Across all friends and groups"
          amount="₹2,500"
          amountColor="text-transparent bg-purple-500 bg-clip-text"
          footer={
            <span className='text-red-500 '>
              <span className="text-green-400 mr-14">Morgon Lee</span> 
              you own $60
            </span>
          }
          footerColor="text-gray-400"
        />
        <Card
          title="Dinner Club"
          subtitle="Across all friends and groups"
          amount="₹2,500"
          amountColor="text-transparent bg-purple-500 bg-clip-text"
          footer={
            <span className='text-red-500 '>
              <span className="text-green-400 mr-14">Taylor Kim</span> 
              own you $60
            </span>
          }
          footerColor="text-gray-400"
        />

        
      </div>
    </div>
  )
}

export default groups