import { Debtor, Transaction, TransactionType } from '../types';
import { normalizePhoneDigits, normalizeSearchText } from './format';

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function sortTransactionsNewest(transactions: Transaction[]): Transaction[] {
  return [...transactions].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function recalculateDebtor(debtor: Debtor, touchUpdatedAt?: string): Debtor {
  const sortedTx = sortTransactionsNewest(debtor.transactions);

  let totalDebt = 0;
  let totalPaid = 0;
  for (const tx of sortedTx) {
    if (tx.type === 'debt') {
      totalDebt += tx.amount;
    } else {
      totalPaid += tx.amount;
    }
  }

  const balance = Math.max(0, totalDebt - totalPaid);
  const latestTx = sortedTx[0];
  const updatedAt = touchUpdatedAt ?? latestTx?.createdAt ?? debtor.updatedAt;

  // Keep the most recent non-empty note or existing debtor note
  const latestNoteTx = sortedTx.find((t) => t.note && t.note.trim().length > 0);
  const note = debtor.note?.trim() ? debtor.note : latestNoteTx?.note;

  return {
    ...debtor,
    balance,
    note,
    updatedAt,
    settledAt: balance === 0 ? debtor.settledAt ?? updatedAt : undefined,
    transactions: sortedTx,
  };
}

export function addTransactionToDebtor(
  debtor: Debtor,
  type: TransactionType,
  amount: number,
  note?: string
): Debtor {
  const now = new Date().toISOString();
  const cleanNote = note?.trim() || undefined;
  const newTx: Transaction = {
    id: createId(),
    type,
    amount,
    note: cleanNote,
    createdAt: now,
  };

  const nextNote =
    type === 'debt' && cleanNote ? cleanNote : debtor.note;

  const updated = recalculateDebtor(
    {
      ...debtor,
      note: nextNote,
      isDemo: false, // Once real activity happens, treat record as user data
      transactions: [newTx, ...debtor.transactions],
    },
    now
  );

  return updated;
}

export function findMatchingDebtor(
  debtors: Debtor[],
  name: string,
  phone: string
): Debtor | undefined {
  const normName = normalizeSearchText(name);
  const normPhone = normalizePhoneDigits(phone);

  if (!normName && !normPhone) return undefined;

  // First try exact phone match (at least 7 digits)
  if (normPhone.length >= 7) {
    const phoneMatch = debtors.find((d) => {
      const dDigits = normalizePhoneDigits(d.phone);
      return (
        dDigits.length >= 7 &&
        (dDigits === normPhone ||
          dDigits.endsWith(normPhone.slice(-9)) &&
            normPhone.length >= 9 &&
            dDigits.length >= 9)
      );
    });
    if (phoneMatch) return phoneMatch;
  }

  // Then exact normalized full name match
  if (normName.length >= 2) {
    return debtors.find((d) => normalizeSearchText(d.name) === normName);
  }

  return undefined;
}

export function getDebtorTotals(debtor: Debtor): {
  totalDebt: number;
  totalPaid: number;
} {
  let totalDebt = 0;
  let totalPaid = 0;
  for (const tx of debtor.transactions) {
    if (tx.type === 'debt') totalDebt += tx.amount;
    else totalPaid += tx.amount;
  }
  return { totalDebt, totalPaid };
}
