import React, { useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { Debtor } from '../types';
import {
  formatAmountInput,
  formatNumberSpaces,
  formatSom,
  parseAmountInput,
} from '../utils/format';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  debtor: Debtor | null;
  onConfirmPayment: (debtorId: string, paidAmount: number, note?: string) => void;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  isOpen,
  onClose,
  debtor,
  onConfirmPayment,
}) => {
  const [amountStr, setAmountStr] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || !debtor) return;
    setAmountStr('');
    setNote('');
    setError('');
  }, [isOpen, debtor]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen || !debtor) return null;

  const paidAmount = parseAmountInput(amountStr);
  const remaining = Math.max(0, debtor.balance - paidAmount);
  const change = paidAmount > debtor.balance ? paidAmount - debtor.balance : 0;
  const isFullPayoff = paidAmount >= debtor.balance && paidAmount > 0;

  const handleHalf = () => {
    const half = Math.round(debtor.balance / 2);
    setAmountStr(formatNumberSpaces(half));
    setError('');
  };

  const handleFull = () => {
    setAmountStr(formatNumberSpaces(debtor.balance));
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (paidAmount <= 0) {
      setError("To'langan summani kiriting.");
      return;
    }

    // Record exact debt payoff if user entered >= balance so ledger math stays accurate
    const appliedPayment = Math.min(paidAmount, debtor.balance);
    onConfirmPayment(debtor.id, appliedPayment, note.trim() || undefined);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-modal-title"
    >
      <div
        className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <h2 id="payment-modal-title" className="text-lg font-bold text-slate-900">
            To&apos;lov kiritish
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

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-sm font-semibold text-slate-900 truncate">
                {debtor.name}
              </span>
              <span className="text-xs text-slate-500 font-mono shrink-0">
                {debtor.phone}
              </span>
            </div>
            <div className="mt-2 pt-2 border-t border-slate-200 flex items-center justify-between text-sm">
              <span className="text-slate-600">Joriy qarz:</span>
              <span className="font-mono font-bold tabular-nums text-slate-900">
                {formatSom(debtor.balance)}
              </span>
            </div>
          </div>

          <div>
            <label
              htmlFor="payment-amount"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Muncha to&apos;ladi (so&apos;m)
            </label>
            <div className="relative">
              <input
                id="payment-amount"
                type="text"
                inputMode="numeric"
                autoFocus
                value={amountStr}
                onChange={(e) => {
                  setAmountStr(formatAmountInput(e.target.value));
                  setError('');
                }}
                placeholder="0"
                className="w-full h-12 pl-3.5 pr-16 rounded-lg border border-slate-300 bg-white text-lg font-mono font-semibold tabular-nums text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-700"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500">
                so&apos;m
              </span>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleHalf}
                className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition-colors"
              >
                Yarmi ({formatNumberSpaces(Math.round(debtor.balance / 2))})
              </button>
              <button
                type="button"
                onClick={handleFull}
                className="min-h-[40px] px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-800 transition-colors"
              >
                To&apos;liq to&apos;landi ({formatNumberSpaces(debtor.balance)})
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="payment-note"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Izoh (ixtiyoriy)
            </label>
            <input
              id="payment-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Masalan: Naqd pul, Karta orqali"
              className="w-full h-11 px-3.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-700"
            />
          </div>

          {paidAmount > 0 && (
            <div
              className={`rounded-xl px-3.5 py-3 text-xs border ${
                isFullPayoff
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              {isFullPayoff ? (
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">
                      Qarz to&apos;liq yopiladi va faol ro&apos;yxatdan o&apos;chadi.
                    </p>
                    <p className="mt-0.5 text-emerald-800">
                      Yozuv &quot;To&apos;langanlar tarixi&quot; bo&apos;limida saqlanadi.
                    </p>
                    {change > 0 && (
                      <p className="mt-1 font-mono font-semibold text-emerald-950">
                        Qaytim: {formatSom(change)}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between tabular-nums">
                  <span>To&apos;lovdan keyin qoladigan qarz:</span>
                  <strong className="font-mono text-sm text-slate-900">
                    {formatSom(remaining)}
                  </strong>
                </div>
              )}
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
              className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Bekor qilish
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-sm font-semibold text-white transition-colors whitespace-nowrap"
            >
              {isFullPayoff ? "To'liq yopish" : "To'lovni saqlash"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
