import type { Person } from "./dashboard";

export interface MemberBalance {
  userId: string;
  totalPaidPaise: number;
  totalSharePaise: number;
  netBalancePaise: number;
  settlementSentPaise: number;
  settlementReceivedPaise: number;
  user: Person | null;
}

export interface SuggestedSettlement {
  fromUserId: string;
  toUserId: string;
  amountPaise: number;
  fromUser: Person | null;
  toUser: Person | null;
}

export interface GroupFinancialData {
  groupId: string;
  groupName: string;
  currency: string;
  totalExpensesPaise: number;
  expenseCount: number;
  memberCount: number;
  totalSettledPaise: number;
  settlementCount: number;
  yourBalance: MemberBalance;
  balances: MemberBalance[];
  settlements: SuggestedSettlement[];
}

export interface ExpenseSplit {
  userId: Person | string | null;
  amountPaise: number;
  percentageBps?: number;
}

export interface GroupExpense {
  _id: string;
  title: string;
  description: string;
  amountPaise: number;
  paidBy: Person | null;
  createdBy: Person | null;
  groupId: string;
  splitType: "equal" | "exact" | "percentage";
  splits: ExpenseSplit[];
  expenseDate: string;
}

