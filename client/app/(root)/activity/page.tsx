import Button from "@/components/button";
import {
  CalendarDays,
  Filter,
  Hourglass,
  Library,
  Settings2,
} from "lucide-react";
import React from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

function Activity() {
  return (
    <div className="container mx-auto p-4">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-4xl font-bold">Activity</h1>
          <p className="text-gray-400">
            Keep track of all activities in your account
          </p>
        </div>
        <div className="flex gap-4">
          <Button className="bg-transparent border border-gray-400 hover:border-0">
            <Filter className="w-6 h-6 mr-2" />
            Filter
          </Button>
          <Button className="bg-transparent border border-gray-400 hover:border-0">
            <Settings2 className="w-6 h-6 mr-2" />
            Options
          </Button>
        </div>
      </div>
      <div className="bg-[#1C1C1A] w-full min-h-screen rounded-2xl">
        <Tabs defaultValue="timeline" className="flex flex-col">
          <TabsList className="mb-4 text-white h-10 border border-[#3b3b3e] bg-[#1C1C1A]">
            <TabsTrigger
              value="timeline"
              className="data-[state=active]:bg-black flex items-center gap-2"
            >
              <Hourglass className="w-4 h-4" />
              Timeline
            </TabsTrigger>
            <TabsTrigger
              value="calendar"
              className="data-[state=active]:bg-black flex items-center gap-2"
            >
              <CalendarDays className="w-4 h-4" />
              Calendar
            </TabsTrigger>
            <TabsTrigger
              value="summary"
              className="data-[state=active]:bg-black flex items-center gap-2"
            >
              <Library className="w-4 h-4" />
              Summary
            </TabsTrigger>
          </TabsList>

          <TabsContent value="timeline">
            <p>Your activity timeline will be displayed here.</p>
          </TabsContent>
          <TabsContent value="calendar">
            <p>Your calendar will be displayed here.</p>
          </TabsContent>
          <TabsContent value="summary">
            <p>Your summary of activities will be displayed here.</p>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

export default Activity;
