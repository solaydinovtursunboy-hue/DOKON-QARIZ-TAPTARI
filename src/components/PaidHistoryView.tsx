import React, { useMemo, useState } from 'react';
import { ArrowDownLeft, CheckCircle2, History, Plus, Search } from 'lucide-react';
import { Debtor } from '../types';
import {
  formatDateTimeUz,
  formatSom,
  normalizePhoneDigits,
  normalizeSearchText,
} from '../utils/format';
import { getDebtorTotals } from '../utils/ledger';

interface PaidHistoryViewProps {
  debtors: Debtor[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelectDebtor: (debtor: Debtor) => void;
  onAddDebtToDebtor: (debtor: Debtor) => void;
}

type HistoryMode = 'settled' | 'payments';

export const PaidHistoryView: React.FC<PaidHistoryViewProps> = ({
  debtors,
  searchQuery,
  onSearchChange,
  onSelectDebtor,
  onAddDebtToDebtor,
}) => {
  const [mode, setMode] = useState<HistoryMode>('settled');

  const normQuery = normalizeSearchText(searchQuery);
  const digitQuery = normalizePhoneDigits(searchQuery);

  const matchesSearch = (name: string, phone: string, note?: string) => {
    if (!normQuery && !digitQuery) return true;
    const nameMatch = normQuery
      ? normalizeSearchText(name).includes(normQuery)
      : false;
    const noteMatch =
      normQuery && note ? normalizeSearchText(note).includes(normQuery) : false;
    const phoneMatch =
      digitQuery.length > 0
        ? normalizePhoneDigits(phone).includes(digitQuery)
        : false;
    return nameMatch || noteMatch || phoneMatch;
  };

  const settledDebtors = useMemo(() => {
    return debtors
      .filter((d) => d.balance === 0 && d.transactions.length > 0)
      .filter((d) => matchesSearch(d.name, d.phone, d.note))
      .sort(
        (a, b) =>
          new Date(b.settledAt ?? b.updatedAt).getTime() -
          new Date(a.settledAt ?? a.updatedAt).getTime()
      );
  }, [debtors, normQuery, digitQuery]);

  const allPayments = useMemo(() => {
    const items: Array<{
      id: string;
      debtor: Debtor;
      amount: number;
      note?: string;
      createdAt: string;
      isSettledNow: boolean;
    }> = [];

    for (const d of debtors) {
      if (!matchesSearch(d.name, d.phone, d.note)) continue;
      for (const tx of d.transactions) {
        if (tx.type === 'payment') {
          items.push({
            id: tx.id,
            debtor: d,
            amount: tx.amount,
            note: tx.note,
            createdAt: tx.createdAt,
            isSettledNow: d.balance === 0,
          });
        }
      }
    }

    return items.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [debtors, normQuery, digitQuery]);

  return (
    <div className="space-y-4">
      {/* Search + Mode Switch */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Tarixdan ism yoki telefon bo'yicha qidiring..."
            className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
          />
        </div>

        <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-xl self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setMode('settled')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              mode === 'settled'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Yopilgan qarzlar ({settledDebtors.length})
          </button>
          <button
            type="button"
            onClick={() => setMode('payments')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              mode === 'payments'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Barcha to&apos;lovlar ({allPayments.length})
          </button>
        </div>
      </div>

      {mode === 'settled' ? (
        settledDebtors.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
            <CheckCircle2 className="w-8 h-8 text-slate-300 mx-auto" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900">
              {searchQuery.trim()
                ? "Qidiruv bo'yicha yopilgan qarz topilmadi"
                : "Hali to'liq yopilgan qarzlar yo'q"}
            </h3>
            <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
              Qarzdor qarzini to&apos;liq to&apos;laganda faol ro&apos;yxatdan
              chiqib, shu bo&apos;limda saqlanadi.
            </p>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100">
            {settledDebtors.map((debtor) => {
              const { totalPaid } = getDebtorTotals(debtor);
              return (
                <div
                  key={debtor.id}
                  onClick={() => onSelectDebtor(debtor)}
                  className="p-4 sm:px-5 hover:bg-slate-50/80 transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-slate-900 truncate">
                        {debtor.name}
                      </span>
                      <span className="text-xs font-medium text-emerald-700 whitespace-nowrap">
                        · To&apos;landi
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                      {debtor.phone && (
                        <>
                          <span className="font-mono tabular-nums">
                            {debtor.phone}
                          </span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      <span className="tabular-nums">
                        Yopilgan:{' '}
                        {formatDateTimeUz(debtor.settledAt ?? debtor.updatedAt)}
                      </span>
                      {debtor.note && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="truncate max-w-xs">{debtor.note}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                    <div className="text-left sm:text-right">
                      <div className="text-[11px] text-slate-500">
                        Jami to&apos;langan
                      </div>
                      <div className="font-mono font-bold tabular-nums text-sm text-emerald-700">
                        {formatSom(totalPaid)}
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectDebtor(debtor)}
                        className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <History className="w-3.5 h-3.5" />
                        Tarix
                      </button>
                      <button
                        type="button"
                        onClick={() => onAddDebtToDebtor(debtor)}
                        className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-teal-700 inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Qayta qarz
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : allPayments.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <ArrowDownLeft className="w-8 h-8 text-slate-300 mx-auto" />
          <h3 className="mt-3 text-sm font-semibold text-slate-900">
            To&apos;lovlar tarixi bo&apos;sh
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Mijozlardan qabul qilingan barcha qisman va to&apos;liq
            to&apos;lovlar shu yerda ko&apos;rinadi.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100">
          {allPayments.map((item) => (
            <div
              key={item.id}
              onClick={() => onSelectDebtor(item.debtor)}
              className="p-4 sm:px-5 hover:bg-slate-50/80 transition-colors cursor-pointer flex items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="mt-0.5 w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <ArrowDownLeft className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 truncate">
                    {item.debtor.name}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                    <span className="tabular-nums">
                      {formatDateTimeUz(item.createdAt)}
                    </span>
                    {item.note && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="truncate max-w-xs">{item.note}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>
                      {item.isSettledNow
                        ? "Qarz to'liq yopilgan"
                        : `Qoldiq: ${formatSom(item.debtor.balance)}`}
                    </span>
                  </div>
                </div>
              </div>

              <div className="font-mono font-bold tabular-nums text-sm text-emerald-700 shrink-0">
                +{formatSom(item.amount)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
