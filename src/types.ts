export type TransactionType = 'debt' | 'payment';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  note?: string;
  createdAt: string;
}

export interface Debtor {
  id: string;
  name: string;
  phone: string;
  note?: string;
  balance: number;
  createdAt: string;
  updatedAt: string;
  settledAt?: string;
  isDemo?: boolean;
  transactions: Transaction[];
}

export type ActiveView = 'active' | 'history' | 'backup';

export type SortOption = 'updated' | 'amount_desc' | 'amount_asc' | 'name_asc';

export interface BackupPayload {
  app: string;
  version: number;
  exportedAt: string;
  debtors: Debtor[];
}

export interface UndoToastState {
  id: string;
  message: string;
  previousDebtors: Debtor[];
}
