import { createSampleDebtors } from '../data/sampleDebtors';
import { BackupPayload, Debtor, Transaction } from '../types';
import { createId, recalculateDebtor } from './ledger';

const STORAGE_KEY = 'dokon_qarzdorlik_daftari_v1';

interface StoredState {
  debtors: Debtor[];
  demoCleared: boolean;
}

export function loadLedgerState(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createSampleDebtors();
      saveLedgerState(initial, false);
      return { debtors: initial, demoCleared: false };
    }

    const parsed = JSON.parse(raw) as Partial<StoredState>;
    if (!Array.isArray(parsed.debtors)) {
      const initial = createSampleDebtors();
      return { debtors: initial, demoCleared: false };
    }

    return {
      debtors: parsed.debtors.map((d) => recalculateDebtor(d)),
      demoCleared: Boolean(parsed.demoCleared),
    };
  } catch {
    const initial = createSampleDebtors();
    return { debtors: initial, demoCleared: false };
  }
}

export function saveLedgerState(debtors: Debtor[], demoCleared: boolean): void {
  try {
    const payload: StoredState = { debtors, demoCleared };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function exportLedgerJson(debtors: Debtor[]): void {
  const payload: BackupPayload = {
    app: "Do'kon Qarzdorlik Daftari",
    version: 1,
    exportedAt: new Date().toISOString(),
    debtors,
  };

  const jsonString = JSON.stringify(payload, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const today = new Date().toISOString().slice(0, 10);
  const link = document.createElement('a');
  link.href = url;
  link.download = `dokon-qarzdorlik-${today}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function isValidTransaction(raw: unknown): raw is Transaction {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  return (
    (obj.type === 'debt' || obj.type === 'payment') &&
    typeof obj.amount === 'number' &&
    Number.isFinite(obj.amount) &&
    obj.amount > 0 &&
    typeof obj.createdAt === 'string'
  );
}

export function parseBackupJson(rawText: string): Debtor[] {
  const parsed = JSON.parse(rawText) as unknown;

  let list: unknown[] | null = null;
  if (Array.isArray(parsed)) {
    list = parsed;
  } else if (
    parsed &&
    typeof parsed === 'object' &&
    Array.isArray((parsed as { debtors?: unknown }).debtors)
  ) {
    list = (parsed as { debtors: unknown[] }).debtors;
  }

  if (!list) {
    throw new Error("Fayl formati noto'g'ri. Zaxira JSON faylini tanlang.");
  }

  const normalized: Debtor[] = [];

  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    if (typeof obj.name !== 'string' || !obj.name.trim()) continue;

    const rawTxs = Array.isArray(obj.transactions)
      ? obj.transactions.filter(isValidTransaction).map((tx) => ({
          id: typeof tx.id === 'string' && tx.id ? tx.id : createId(),
          type: tx.type,
          amount: Math.round(tx.amount),
          note: typeof tx.note === 'string' ? tx.note : undefined,
          createdAt: tx.createdAt,
        }))
      : [];

    const now = new Date().toISOString();
    const fallbackAmount =
      typeof obj.balance === 'number' && obj.balance > 0
        ? Math.round(obj.balance)
        : 0;

    const transactions: Transaction[] =
      rawTxs.length > 0
        ? rawTxs
        : fallbackAmount > 0
          ? [
              {
                id: createId(),
                type: 'debt',
                amount: fallbackAmount,
                note: typeof obj.note === 'string' ? obj.note : undefined,
                createdAt:
                  typeof obj.updatedAt === 'string' ? obj.updatedAt : now,
              },
            ]
          : [];

    const debtor: Debtor = recalculateDebtor({
      id: typeof obj.id === 'string' && obj.id ? obj.id : createId(),
      name: obj.name.trim(),
      phone: typeof obj.phone === 'string' ? obj.phone.trim() : '',
      note: typeof obj.note === 'string' ? obj.note.trim() : undefined,
      balance: 0,
      createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : now,
      updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : now,
      settledAt: typeof obj.settledAt === 'string' ? obj.settledAt : undefined,
      isDemo: Boolean(obj.isDemo),
      transactions,
    });

    normalized.push(debtor);
  }

  if (normalized.length === 0 && list.length > 0) {
    throw new Error("Faylda yaroqli qarzdorlar ma'lumoti topilmadi.");
  }

  return normalized;
}
