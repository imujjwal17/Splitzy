"use client"
import { ChevronLeft, ChevronRight, Filter, Settings2, CalendarDays, Hourglass, Library } from "lucide-react";
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Button  from "@/components/button";

type Transaction = {
  id: string;
  date: Date;
  title: string;
  amount: number;
  type: 'payment' | 'settlement' | 'group' | 'reminder' | 'friend';
  withPerson?: string;
  description: string;
  timeAgo?: string;
};

export default function Activity() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());

  // Sample transactions data
  const transactions: Transaction[] = [
    {
      id: '1',
      date: new Date(2025, 4, 7), // May 7, 2025
      title: 'Dinner at Italian Place',
      amount: 250,
      type: 'payment',
      withPerson: 'Alex',
      description: 'Food bill',
      timeAgo: '2 hours ago'
    },
    {
      id: '2',
      date: new Date(2025, 4, 6),
      title: 'Movie tickets',
      amount: 15.99,
      type: 'settlement',
      withPerson: 'Jordan',
      description: 'Settled expense',
      timeAgo: '1 day ago'
    },
    {
      id: '3',
      date: new Date(2025, 4, 5),
      title: 'Goa Trip',
      amount: 0,
      type: 'group',
      withPerson: 'Taylor',
      description: 'New group created'
    },
    {
      id: '4',
      date: new Date(2025, 4, 4),
      title: 'Reminder: Pay Rent',
      amount: 800,
      type: 'reminder',
      description: 'Due by 7th May',
      timeAgo: '3 days ago'
    },
    {
      id: '5',
      date: new Date(2025, 4, 3),
      title: 'Friend Connection',
      amount: 0,
      type: 'friend',
      withPerson: 'Morgan',
      description: 'Accepted your friend request',
      timeAgo: '4 days ago'
    }
  ];

  // Get days in month
  const daysInMonth = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth() + 1,
    0
  ).getDate();

  // Get first day of month
  const firstDayOfMonth = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth(),
    1
  ).getDay();

  // Generate calendar days
  const renderCalendarDays = () => {
    const days = [];
    const today = new Date();
    
    // Previous month days
    for (let i = 0; i < firstDayOfMonth; i++) {
      days.push(<div key={`prev-${i}`} className="h-10 flex items-center justify-center text-gray-500"></div>);
    }

    // Current month days
    for (let i = 1; i <= daysInMonth; i++) {
      const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), i);
      const hasTransactions = transactions.some(t => 
        t.date.toDateString() === date.toDateString()
      );
      const isToday = date.toDateString() === today.toDateString();
      const isSelected = date.toDateString() === selectedDate.toDateString();

      days.push(
        <button
          key={`day-${i}`}
          onClick={() => setSelectedDate(date)}
          className={`h-10 flex items-center justify-center rounded-full transition-all
            ${isSelected ? 'bg-blue-600 text-white' : ''}
            ${isToday && !isSelected ? 'border border-blue-400' : ''}
            ${hasTransactions ? 'font-bold' : ''}
            hover:bg-gray-700`}
        >
          {i}
        </button>
      );
    }

    return days;
  };

  // Get transactions for selected date
  const selectedTransactions = transactions.filter(
    t => t.date.toDateString() === selectedDate.toDateString()
  );

  // Get transaction type color
  const getTypeColor = (type: string) => {
    switch(type) {
      case 'payment': return 'text-red-400';
      case 'settlement': return 'text-green-400';
      case 'group': return 'text-purple-400';
      case 'reminder': return 'text-yellow-400';
      case 'friend': return 'text-blue-400';
      default: return 'text-gray-400';
    }
  };

  // Get transaction icon
  const getTypeIcon = (type: string) => {
    switch(type) {
      case 'payment': return '💰';
      case 'settlement': return '🤝';
      case 'group': return '👥';
      case 'reminder': return '⏰';
      case 'friend': return '👤';
      default: return '';
    }
  };

  // Change month
  const changeMonth = (increment: number) => {
    setCurrentMonth(new Date(
      currentMonth.getFullYear(),
      currentMonth.getMonth() + increment,
      1
    ));
  };

  return (
    <div className="container mx-auto p-4 max-w-4xl">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Activity</h1>
          <p className="text-gray-400">Keep track of all activities in your account!</p>
        </div>
        <div className="flex gap-2">
          <Button className="gap-2">
            <Filter className="w-4 h-4" />
            Filter
          </Button>
          <Button  className="gap-2">
            <Settings2 className="w-4 h-4" />
            Options
          </Button>
        </div>
      </div>

      <div className="bg-[#1C1C1A] rounded-2xl p-6">
        <Tabs defaultValue="calendar">
          <TabsList className="grid w-full grid-cols-3 bg-gray-800">
            <TabsTrigger value="timeline" className="gap-2">
              <Hourglass className="w-4 h-4" />
              Timeline
            </TabsTrigger>
            <TabsTrigger value="calendar" className="gap-2">
              <CalendarDays className="w-4 h-4" />
              Calendar
            </TabsTrigger>
            <TabsTrigger value="summary" className="gap-2">
              <Library className="w-4 h-4" />
              Summary
            </TabsTrigger>
          </TabsList>

          <TabsContent value="calendar" className="mt-6">
            <div className="space-y-6">
              {/* Calendar Header */}
              <div className="flex justify-between items-center">
                <button 
                  onClick={() => changeMonth(-1)}
                  className="p-2 rounded-full hover:bg-gray-700"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <h2 className="text-xl font-semibold">
                  {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </h2>
                <button 
                  onClick={() => changeMonth(1)}
                  className="p-2 rounded-full hover:bg-gray-700"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>

              {/* Calendar Grid */}
              <div className="grid grid-cols-7 gap-1 text-center">
                {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(day => (
                  <div key={day} className="font-medium py-2 text-gray-400">{day}</div>
                ))}
                {renderCalendarDays()}
              </div>

              {/* Transactions */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">
                  {selectedDate.toLocaleDateString('en-US', { 
                    weekday: 'long', 
                    month: 'long', 
                    day: 'numeric' 
                  })}
                </h3>

                {selectedTransactions.length > 0 ? (
                  selectedTransactions.map(transaction => (
                    <div 
                      key={transaction.id} 
                      className={`p-4 rounded-lg border-l-4 ${getTypeColor(transaction.type)} bg-gray-800`}
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex gap-3">
                          <span className="text-xl">{getTypeIcon(transaction.type)}</span>
                          <div>
                            <h4 className="font-medium">{transaction.title}</h4>
                            <p className="text-sm text-gray-400">
                              {transaction.type === 'payment' && `You paid ${transaction.withPerson}`}
                              {transaction.type === 'settlement' && `${transaction.withPerson} settled with you`}
                              {transaction.type === 'group' && `Added by ${transaction.withPerson}`}
                              {transaction.type === 'reminder' && transaction.description}
                              {transaction.type === 'friend' && `${transaction.withPerson} accepted your request`}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          {transaction.amount > 0 && (
                            <div className={`font-bold ${getTypeColor(transaction.type)}`}>
                              ${transaction.amount.toFixed(2)}
                            </div>
                          )}
                          {transaction.timeAgo && (
                            <div className="text-xs text-gray-500">{transaction.timeAgo}</div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-4 rounded-lg bg-gray-800 text-center text-gray-500">
                    No activities on this date
                  </div>
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="timeline">
            {/* Timeline content would go here */}
          </TabsContent>

          <TabsContent value="summary">
            {/* Summary content would go here */}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}