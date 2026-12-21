import type { Person } from "./dashboard";

export interface SettlementRecord {
  _id: string;
  groupId: string;
  fromUserId: Person | null;
  toUserId: Person | null;
  amountPaise: number;
  currency: string;
  note: string;
  paymentDate: string;
  createdBy: Person | null;
  status: "recorded" | "reversed";
  reversedAt: string | null;
  reversedBy: Person | null;
  createdAt: string;
  updatedAt: string;
}

export interface SettlementHistoryData {
  currency: string;
  settlements: SettlementRecord[];
  count: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CreateSettlementPayload {
  groupId: string;
  toUserId: string;
  amountPaise: number;
  note?: string;
  paymentDate?: string;
  idempotencyKey: string;
}
