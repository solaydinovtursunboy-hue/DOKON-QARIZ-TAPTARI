import React, { useEffect, useMemo, useState } from 'react';
import { Plus, UserCheck, X } from 'lucide-react';
import { Debtor } from '../types';
import {
  formatAmountInput,
  formatNumberSpaces,
  formatPhoneInput,
  formatSom,
  parseAmountInput,
} from '../utils/format';
import { findMatchingDebtor } from '../utils/ledger';

interface AddDebtModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingDebtors: Debtor[];
  targetDebtor: Debtor | null;
  onSubmit: (payload: {
    targetDebtorId?: string;
    name: string;
    phone: string;
    amount: number;
    note?: string;
  }) => void;
}

const QUICK_AMOUNTS = [10000, 50000, 100000, 500000];

export const AddDebtModal: React.FC<AddDebtModalProps> = ({
  isOpen,
  onClose,
  existingDebtors,
  targetDebtor,
  onSubmit,
}) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [amountStr, setAmountStr] = useState('');
  const [note, setNote] = useState('');
  const [forceNewDebtor, setForceNewDebtor] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (targetDebtor) {
      setName(targetDebtor.name);
      setPhone(targetDebtor.phone || '+998 ');
    } else {
      setName('');
      setPhone('+998 ');
    }
    setAmountStr('');
    setNote('');
    setForceNewDebtor(false);
    setError('');
  }, [isOpen, targetDebtor]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const matchedDebtor = useMemo(() => {
    if (targetDebtor) return targetDebtor;
    if (forceNewDebtor) return undefined;
    return findMatchingDebtor(existingDebtors, name, phone);
  }, [targetDebtor, forceNewDebtor, existingDebtors, name, phone]);

  if (!isOpen) return null;

  const numericAmount = parseAmountInput(amountStr);
  const isAddingToExisting = Boolean(matchedDebtor);

  const handleQuickAdd = (delta: number) => {
    const next = numericAmount + delta;
    setAmountStr(formatNumberSpaces(next));
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAddingToExisting && !name.trim()) {
      setError("Mijozning ism-familiyasini kiriting.");
      return;
    }
    if (numericAmount <= 0) {
      setError("Qarz summasini kiriting (0 dan katta bo'lishi kerak).");
      return;
    }

    onSubmit({
      targetDebtorId: matchedDebtor?.id,
      name: (matchedDebtor?.name ?? name).trim(),
      phone: (matchedDebtor?.phone ?? (phone.trim() === '+998' ? '' : phone)).trim(),
      amount: numericAmount,
      note: note.trim() || undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-debt-title"
    >
      <div
        className="w-full sm:max-w-lg bg-white rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <h2 id="add-debt-title" className="text-lg font-bold text-slate-900">
            {targetDebtor ? "Yana qarz qo'shish" : 'Yangi qarz kiritish'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            aria-label="Yopish"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {targetDebtor ? (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-sm font-semibold text-slate-900">
                {targetDebtor.name}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-slate-600 tabular-nums">
                {targetDebtor.phone && (
                  <>
                    <span className="font-mono">{targetDebtor.phone}</span>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                <span>
                  Joriy qarz:{' '}
                  <strong className="text-slate-900 font-mono">
                    {formatSom(targetDebtor.balance)}
                  </strong>
                </span>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="debtor-name"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Ism-familiya <span className="text-rose-600">*</span>
                </label>
                <input
                  id="debtor-name"
                  type="text"
                  autoFocus
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setForceNewDebtor(false);
                    setError('');
                  }}
                  placeholder="Masalan: Alimov Aziz"
                  className="w-full h-11 px-3.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
                />
              </div>

              <div>
                <label
                  htmlFor="debtor-phone"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Telefon raqami
                </label>
                <input
                  id="debtor-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(formatPhoneInput(e.target.value));
                    setForceNewDebtor(false);
                  }}
                  placeholder="+998 90 123 45 67"
                  className="w-full h-11 px-3.5 rounded-lg border border-slate-300 bg-white text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
                />
              </div>
            </div>
          )}

          {!targetDebtor && matchedDebtor && (
            <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs text-teal-900">
                <UserCheck className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">
                    Mavjud mijoz topildi: {matchedDebtor.name}
                  </p>
                  <p className="mt-0.5 text-teal-800 tabular-nums">
                    Joriy qarz: {formatSom(matchedDebtor.balance)}. Yangi summa
                    uning hisobiga qo&apos;shiladi.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setForceNewDebtor(true)}
                className="text-xs font-semibold text-teal-800 underline hover:text-teal-950 whitespace-nowrap shrink-0"
              >
                Yangi mijoz
              </button>
            </div>
          )}

          <div>
            <label
              htmlFor="debt-amount"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Qarz summasi (so&apos;m) <span className="text-rose-600">*</span>
            </label>
            <div className="relative">
              <input
                id="debt-amount"
                type="text"
                inputMode="numeric"
                autoFocus={Boolean(targetDebtor)}
                value={amountStr}
                onChange={(e) => {
                  setAmountStr(formatAmountInput(e.target.value));
                  setError('');
                }}
                placeholder="0"
                className="w-full h-12 pl-3.5 pr-16 rounded-lg border border-slate-300 bg-white text-lg font-mono font-semibold tabular-nums text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500">
                so&apos;m
              </span>
            </div>

            <div className="mt-2 flex flex-wrap gap-2">
              {QUICK_AMOUNTS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleQuickAdd(val)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-mono font-medium text-slate-700 transition-colors whitespace-nowrap"
                >
                  +{formatNumberSpaces(val)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="debt-note"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Izoh yoki olingan mahsulotlar (ixtiyoriy)
            </label>
            <input
              id="debt-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Masalan: 1 qop un, 2 kg shakar"
              className="w-full h-11 px-3.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
            />
          </div>

          {matchedDebtor && numericAmount > 0 && (
            <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 tabular-nums">
              Yangi umumiy qarz:{' '}
              <strong className="text-slate-900 font-mono">
                {formatSom(matchedDebtor.balance + numericAmount)}
              </strong>
            </div>
          )}

          {error && (
            <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              Bekor qilish
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-sm font-semibold text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              {isAddingToExisting ? "Qarzga qo'shish" : 'Saqlash'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
