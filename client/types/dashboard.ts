export interface Person {
  _id: string;
  fullname: string;
  username: string;
  avatar?: string;
}

export interface RecentExpense {
  _id: string;
  title: string;
  amountPaise: number;
  expenseDate: string;
  paidBy: Person | null;
  groupId: string;
  groupName: string;
  yourSharePaise: number;
}

export interface CounterpartyBalance {
  userId: string;
  user: Person | null;
  youOwePaise: number;
  youAreOwedPaise: number;
  netBalancePaise: number;
}

export interface GroupBalance {
  groupId: string;
  groupName: string;
  category: string;
  totalExpensesPaise: number;
  expenseCount: number;
  netBalancePaise: number;
}

export interface DashboardData {
  currency: string;
  totalBalancePaise: number;
  youOwePaise: number;
  youAreOwedPaise: number;
  totalPaidPaise: number;
  totalSharePaise: number;
  expenseCount: number;
  groupCount: number;
  settlementSentPaise: number;
  settlementReceivedPaise: number;
  groupBalances: GroupBalance[];
  counterpartyBalances: CounterpartyBalance[];
  recentExpenses: RecentExpense[];
}

