import React, { useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  Pencil,
  Phone,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { Debtor, Transaction, TransactionType } from '../types';
import {
  formatAmountInput,
  formatFullDateTimeUz,
  formatNumberSpaces,
  formatPhoneInput,
  formatSom,
  parseAmountInput,
} from '../utils/format';
import { getDebtorTotals } from '../utils/ledger';

interface DebtorDetailDrawerProps {
  debtor: Debtor | null;
  onClose: () => void;
  onOpenPayment: (debtor: Debtor) => void;
  onOpenAddDebt: (debtor: Debtor) => void;
  onUpdateDebtorInfo: (
    debtorId: string,
    updates: { name: string; phone: string; note?: string }
  ) => void;
  onDeleteDebtor: (debtorId: string) => void;
  onUpdateTransaction: (
    debtorId: string,
    txId: string,
    updates: { type: TransactionType; amount: number; note?: string }
  ) => void;
  onDeleteTransaction: (debtorId: string, txId: string) => void;
}

export const DebtorDetailDrawer: React.FC<DebtorDetailDrawerProps> = ({
  debtor,
  onClose,
  onOpenPayment,
  onOpenAddDebt,
  onUpdateDebtorInfo,
  onDeleteDebtor,
  onUpdateTransaction,
  onDeleteTransaction,
}) => {
  const [editingInfo, setEditingInfo] = useState(false);
  const [infoName, setInfoName] = useState('');
  const [infoPhone, setInfoPhone] = useState('');
  const [infoNote, setInfoNote] = useState('');
  const [confirmDeleteDebtor, setConfirmDeleteDebtor] = useState(false);

  const [editingTxId, setEditingTxId] = useState<string | null>(null);
  const [txType, setTxType] = useState<TransactionType>('debt');
  const [txAmountStr, setTxAmountStr] = useState('');
  const [txNote, setTxNote] = useState('');
  const [deletingTxId, setDeletingTxId] = useState<string | null>(null);

  useEffect(() => {
    if (!debtor) return;
    setEditingInfo(false);
    setConfirmDeleteDebtor(false);
    setEditingTxId(null);
    setDeletingTxId(null);
    setInfoName(debtor.name);
    setInfoPhone(debtor.phone);
    setInfoNote(debtor.note ?? '');
  }, [debtor?.id]);

  useEffect(() => {
    if (!debtor) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [debtor, onClose]);

  if (!debtor) return null;

  const { totalDebt, totalPaid } = getDebtorTotals(debtor);
  const isSettled = debtor.balance === 0;

  const handleSaveInfo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!infoName.trim()) return;
    onUpdateDebtorInfo(debtor.id, {
      name: infoName.trim(),
      phone: infoPhone.trim(),
      note: infoNote.trim() || undefined,
    });
    setEditingInfo(false);
  };

  const startEditTx = (tx: Transaction) => {
    setEditingTxId(tx.id);
    setDeletingTxId(null);
    setTxType(tx.type);
    setTxAmountStr(formatNumberSpaces(tx.amount));
    setTxNote(tx.note ?? '');
  };

  const handleSaveTx = (txId: string) => {
    const amount = parseAmountInput(txAmountStr);
    if (amount <= 0) return;
    onUpdateTransaction(debtor.id, txId, {
      type: txType,
      amount,
      note: txNote.trim() || undefined,
    });
    setEditingTxId(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-debtor-name"
    >
      <div
        className="w-full sm:max-w-lg bg-white h-full border-l border-slate-200 shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2
              id="drawer-debtor-name"
              className="text-lg font-bold text-slate-900 truncate"
            >
              {debtor.name}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              {debtor.phone ? (
                <a
                  href={`tel:${debtor.phone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-1 font-mono text-teal-700 hover:underline"
                >
                  <Phone className="w-3.5 h-3.5" />
                  {debtor.phone}
                </a>
              ) : (
                <span>Telefon kiritilmagan</span>
              )}
              <span aria-hidden="true">·</span>
              <span>{debtor.transactions.length} ta amal</span>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                setInfoName(debtor.name);
                setInfoPhone(debtor.phone);
                setInfoNote(debtor.note ?? '');
                setEditingInfo((v) => !v);
                setConfirmDeleteDebtor(false);
              }}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              title="Ma'lumotlarni tahrirlash"
              aria-label="Ma'lumotlarni tahrirlash"
            >
              <Pencil className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setConfirmDeleteDebtor((v) => !v)}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 transition-colors"
              title="Mijozni o'chirish"
              aria-label="Mijozni o'chirish"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              aria-label="Yopish"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {confirmDeleteDebtor && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-3">
              <p className="text-xs font-medium text-rose-900">
                Ushbu mijoz va uning barcha tarixi butunlay o&apos;chirilsinmi?
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteDebtor(false)}
                  className="px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50"
                >
                  Yo&apos;q
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteDebtor(debtor.id);
                    onClose();
                  }}
                  className="px-2.5 py-1.5 rounded-md text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800"
                >
                  Ha, o&apos;chirish
                </button>
              </div>
            </div>
          )}

          {editingInfo && (
            <form
              onSubmit={handleSaveInfo}
              className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
            >
              <div className="text-xs font-semibold text-slate-700">
                Mijoz ma&apos;lumotlarini tahrirlash
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={infoName}
                  onChange={(e) => setInfoName(e.target.value)}
                  placeholder="Ism-familiya"
                  className="h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-teal-700"
                />
                <input
                  type="tel"
                  value={infoPhone}
                  onChange={(e) => setInfoPhone(formatPhoneInput(e.target.value))}
                  placeholder="+998 90 123 45 67"
                  className="h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm font-mono text-slate-900 focus:outline-none focus:border-teal-700"
                />
              </div>
              <input
                type="text"
                value={infoNote}
                onChange={(e) => setInfoNote(e.target.value)}
                placeholder="Umumiy izoh (masalan: mahalla, doimiy mijoz)"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-teal-700"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingInfo(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-200/70"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800"
                >
                  Saqlash
                </button>
              </div>
            </form>
          )}

          {/* Balance Summary Box */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-xs font-medium text-slate-600">
                {isSettled ? 'Holat' : 'Qolgan qarz'}
              </span>
              <span
                className={`text-2xl font-bold font-mono tabular-nums ${
                  isSettled ? 'text-emerald-700' : 'text-slate-900'
                }`}
              >
                {isSettled ? "To'liq to'langan" : formatSom(debtor.balance)}
              </span>
            </div>

            {debtor.note && (
              <p className="mt-2 text-xs text-slate-600">{debtor.note}</p>
            )}

            <div className="mt-3 pt-3 border-t border-slate-200 grid grid-cols-2 gap-3 text-xs tabular-nums">
              <div>
                <span className="text-slate-500">Jami olgan qarzi:</span>
                <div className="mt-0.5 font-mono font-semibold text-slate-800">
                  {formatSom(totalDebt)}
                </div>
              </div>
              <div>
                <span className="text-slate-500">Jami to&apos;lagani:</span>
                <div className="mt-0.5 font-mono font-semibold text-emerald-700">
                  {formatSom(totalPaid)}
                </div>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-2 gap-3">
            {!isSettled && (
              <button
                type="button"
                onClick={() => onOpenPayment(debtor)}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-sm font-semibold text-white transition-colors whitespace-nowrap"
              >
                To&apos;lov kiritish
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenAddDebt(debtor)}
              className={`min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-900 inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                isSettled ? 'col-span-2' : ''
              }`}
            >
              <Plus className="w-4 h-4" />
              Yana qarz qo&apos;shish
            </button>
          </div>

          {/* Transaction History */}
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-3">
              Amallar tarixi
            </h3>

            {debtor.transactions.length === 0 ? (
              <div className="p-6 text-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
                Hali hech qanday amal qayd etilmagan.
              </div>
            ) : (
              <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 bg-white overflow-hidden">
                {debtor.transactions.map((tx) => {
                  const isEditing = editingTxId === tx.id;
                  const isDeleting = deletingTxId === tx.id;
                  const isDebt = tx.type === 'debt';

                  if (isEditing) {
                    return (
                      <div key={tx.id} className="p-3.5 bg-slate-50 space-y-2.5">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setTxType('debt')}
                            className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors ${
                              txType === 'debt'
                                ? 'bg-rose-50 border-rose-300 text-rose-800'
                                : 'bg-white border-slate-200 text-slate-600'
                            }`}
                          >
                            Qarz oldi
                          </button>
                          <button
                            type="button"
                            onClick={() => setTxType('payment')}
                            className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors ${
                              txType === 'payment'
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                : 'bg-white border-slate-200 text-slate-600'
                            }`}
                          >
                            To&apos;ladi
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            value={txAmountStr}
                            onChange={(e) =>
                              setTxAmountStr(formatAmountInput(e.target.value))
                            }
                            className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm font-mono font-semibold text-slate-900 focus:outline-none focus:border-teal-700"
                          />
                          <input
                            type="text"
                            value={txNote}
                            onChange={(e) => setTxNote(e.target.value)}
                            placeholder="Izoh"
                            className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-teal-700"
                          />
                        </div>

                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingTxId(null)}
                            className="px-2.5 py-1 rounded-md text-xs font-medium text-slate-600 hover:bg-slate-200/70"
                          >
                            Bekor qilish
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveTx(tx.id)}
                            className="px-3 py-1 rounded-md text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 inline-flex items-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Saqlash
                          </button>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={tx.id} className="p-3.5 hover:bg-slate-50/70 transition-colors">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <div
                            className={`mt-0.5 w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                              isDebt
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {isDebt ? (
                              <ArrowUpRight className="w-4 h-4" />
                            ) : (
                              <ArrowDownLeft className="w-4 h-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-baseline gap-2 flex-wrap">
                              <span
                                className={`font-mono font-bold tabular-nums text-sm ${
                                  isDebt ? 'text-rose-700' : 'text-emerald-700'
                                }`}
                              >
                                {isDebt ? '+' : '-'}
                                {formatSom(tx.amount)}
                              </span>
                              <span className="text-xs font-medium text-slate-600">
                                {isDebt ? 'qarz oldi' : "to'ladi"}
                              </span>
                            </div>
                            {tx.note && (
                              <p className="mt-0.5 text-xs text-slate-600 break-words">
                                {tx.note}
                              </p>
                            )}
                            <p className="mt-1 text-[11px] font-mono text-slate-400 tabular-nums">
                              {formatFullDateTimeUz(tx.createdAt)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEditTx(tx)}
                            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                            title="Tahrirlash"
                            aria-label="Amalni tahrirlash"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeletingTxId(isDeleting ? null : tx.id)
                            }
                            className="p-2 rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50 transition-colors"
                            title="O'chirish"
                            aria-label="Amalni o'chirish"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {isDeleting && (
                        <div className="mt-2.5 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                          <span className="text-rose-800 font-medium">
                            Ushbu yozuv o&apos;chirilsinmi?
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setDeletingTxId(null)}
                              className="px-2.5 py-1 rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                            >
                              Bekor
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteTransaction(debtor.id, tx.id);
                                setDeletingTxId(null);
                              }}
                              className="px-2.5 py-1 rounded-md bg-rose-700 text-white font-semibold hover:bg-rose-800"
                            >
                              O&apos;chirish
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
