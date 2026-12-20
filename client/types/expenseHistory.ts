import type { GroupExpense } from "./expenses";

export interface HistoryExpense extends GroupExpense {
  groupName: string;
  groupCategory: string;
  yourSharePaise: number;
  canEdit: boolean;
}

export interface HistoryGroup {
  _id: string;
  name: string;
  category: string;
}

export interface ExpenseHistoryData {
  currency: string;
  expenses: HistoryExpense[];
  groups: HistoryGroup[];
  count: number;
  page: number;
  limit: number;
  totalPages: number;
  summary: {
    totalExpensesPaise: number;
    totalPaidPaise: number;
    totalSharePaise: number;
  };
}
