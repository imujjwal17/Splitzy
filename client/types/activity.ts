import type { Person } from "./dashboard";

export type ActivityCategory =
  | "expenses"
  | "payments"
  | "groups"
  | "friends";

export type ActivityFilter = "all" | ActivityCategory;

export type ActivityAction =
  | "expense_added"
  | "expense_edited"
  | "expense_deleted"
  | "payment_settled"
  | "payment_reversed"
  | "group_created"
  | "group_updated"
  | "members_added"
  | "friend_request_sent"
  | "friend_request_accepted"
  | "friend_request_declined"
  | "friend_request_cancelled";

export interface ActivityRecord {
  _id: string;
  actor: Person | null;
  group: string | null;
  category: ActivityCategory;
  actionType: ActivityAction;
  entityId: string;
  entityTitle: string;
  groupName: string;
  targetUsers: Person[];
  amountPaise: number | null;
  createdAt: string;
}

export interface ActivitySummary {
  all: number;
  expenses: number;
  payments: number;
  groups: number;
  friends: number;
}

export interface ActivityResponse {
  activities: ActivityRecord[];
  summary: ActivitySummary;
  count: number;
  page: number;
  limit: number;
  totalPages: number;
}
