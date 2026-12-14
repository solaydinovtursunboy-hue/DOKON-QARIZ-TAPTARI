import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  BookOpen,
  CheckCircle2,
  DatabaseBackup,
  History,
  Plus,
  RotateCcw,
  Search,
  Users,
  X,
} from 'lucide-react';
import { AddDebtModal } from './components/AddDebtModal';
import { BackupView } from './components/BackupView';
import { DebtorDetailDrawer } from './components/DebtorDetailDrawer';
import { PaidHistoryView } from './components/PaidHistoryView';
import { PaymentModal } from './components/PaymentModal';
import { createSampleDebtors } from './data/sampleDebtors';
import {
  ActiveView,
  Debtor,
  SortOption,
  TransactionType,
  UndoToastState,
} from './types';
import {
  formatDateTimeUz,
  formatSom,
  normalizePhoneDigits,
  normalizeSearchText,
} from './utils/format';
import {
  addTransactionToDebtor,
  createId,
  recalculateDebtor,
} from './utils/ledger';
import { loadLedgerState, saveLedgerState } from './utils/storage';

export default function App() {
  const initialState = useMemo(() => loadLedgerState(), []);

  const [debtors, setDebtors] = useState<Debtor[]>(initialState.debtors);
  const [demoCleared, setDemoCleared] = useState<boolean>(
    initialState.demoCleared
  );
  const [activeView, setActiveView] = useState<ActiveView>('active');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('updated');

  // Modals & Drawer states
  const [addDebtOpen, setAddDebtOpen] = useState(false);
  const [addDebtTarget, setAddDebtTarget] = useState<Debtor | null>(null);
  const [paymentTarget, setPaymentTarget] = useState<Debtor | null>(null);
  const [selectedDebtorId, setSelectedDebtorId] = useState<string | null>(null);

  // Undo toast
  const [toast, setToast] = useState<UndoToastState | null>(null);

  useEffect(() => {
    saveLedgerState(debtors, demoCleared);
  }, [debtors, demoCleared]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 6000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showUndoToast = (message: string, previousDebtors: Debtor[]) => {
    setToast({
      id: createId(),
      message,
      previousDebtors,
    });
  };

  const handleUndo = () => {
    if (!toast) return;
    setDebtors(toast.previousDebtors);
    setToast(null);
  };

  const hasDemoData = useMemo(
    () => debtors.some((d) => d.isDemo),
    [debtors]
  );

  const activeDebtors = useMemo(
    () => debtors.filter((d) => d.balance > 0),
    [debtors]
  );

  const settledDebtorsCount = useMemo(
    () => debtors.filter((d) => d.balance === 0 && d.transactions.length > 0).length,
    [debtors]
  );

  const totalActiveDebt = useMemo(
    () => activeDebtors.reduce((sum, d) => sum + d.balance, 0),
    [activeDebtors]
  );

  const totalSettledAmount = useMemo(() => {
    return debtors
      .filter((d) => d.balance === 0)
      .reduce(
        (sum, d) =>
          sum +
          d.transactions
            .filter((t) => t.type === 'payment')
            .reduce((tSum, t) => tSum + t.amount, 0),
        0
      );
  }, [debtors]);

  const filteredActiveDebtors = useMemo(() => {
    const normQuery = normalizeSearchText(searchQuery);
    const digitQuery = normalizePhoneDigits(searchQuery);

    const filtered = activeDebtors.filter((d) => {
      if (!normQuery && !digitQuery) return true;
      const nameMatch = normQuery
        ? normalizeSearchText(d.name).includes(normQuery)
        : false;
      const noteMatch =
        normQuery && d.note
          ? normalizeSearchText(d.note).includes(normQuery)
          : false;
      const phoneMatch =
        digitQuery.length > 0
          ? normalizePhoneDigits(d.phone).includes(digitQuery)
          : false;
      return nameMatch || noteMatch || phoneMatch;
    });

    return filtered.sort((a, b) => {
      if (sortBy === 'amount_desc') return b.balance - a.balance;
      if (sortBy === 'amount_asc') return a.balance - b.balance;
      if (sortBy === 'name_asc') return a.name.localeCompare(b.name, 'uz');
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [activeDebtors, searchQuery, sortBy]);

  const selectedDebtor = useMemo(
    () => debtors.find((d) => d.id === selectedDebtorId) ?? null,
    [debtors, selectedDebtorId]
  );

  // Actions
  const handleAddDebtSubmit = (payload: {
    targetDebtorId?: string;
    name: string;
    phone: string;
    amount: number;
    note?: string;
  }) => {
    const prev = debtors;
    if (payload.targetDebtorId) {
      setDebtors((current) =>
        current.map((d) =>
          d.id === payload.targetDebtorId
            ? addTransactionToDebtor(d, 'debt', payload.amount, payload.note)
            : d
        )
      );
      showUndoToast(
        `${payload.name} hisobiga +${formatSom(payload.amount)} qo'shildi.`,
        prev
      );
    } else {
      const now = new Date().toISOString();
      const newDebtor: Debtor = recalculateDebtor({
        id: createId(),
        name: payload.name,
        phone: payload.phone,
        note: payload.note,
        balance: payload.amount,
        createdAt: now,
        updatedAt: now,
        isDemo: false,
        transactions: [
          {
            id: createId(),
            type: 'debt',
            amount: payload.amount,
            note: payload.note,
            createdAt: now,
          },
        ],
      });
      setDebtors((current) => [newDebtor, ...current]);
      showUndoToast(
        `${payload.name} ro'yxatga qo'shildi (${formatSom(payload.amount)}).`,
        prev
      );
    }
  };

  const handleConfirmPayment = (
    debtorId: string,
    paidAmount: number,
    note?: string
  ) => {
    const target = debtors.find((d) => d.id === debtorId);
    if (!target) return;
    const prev = debtors;

    const updatedDebtor = addTransactionToDebtor(
      target,
      'payment',
      paidAmount,
      note
    );

    setDebtors((current) =>
      current.map((d) => (d.id === debtorId ? updatedDebtor : d))
    );

    if (updatedDebtor.balance === 0) {
      showUndoToast(
        `${target.name} qarzini to'liq yopdi va tarixga o'tkazildi.`,
        prev
      );
      if (selectedDebtorId === debtorId) {
        setSelectedDebtorId(null);
      }
    } else {
      showUndoToast(
        `${target.name}: -${formatSom(paidAmount)} qabul qilindi. Qoldiq: ${formatSom(
          updatedDebtor.balance
        )}.`,
        prev
      );
    }
  };

  const handleUpdateDebtorInfo = (
    debtorId: string,
    updates: { name: string; phone: string; note?: string }
  ) => {
    setDebtors((current) =>
      current.map((d) =>
        d.id === debtorId
          ? {
              ...d,
              name: updates.name,
              phone: updates.phone,
              note: updates.note,
              isDemo: false,
            }
          : d
      )
    );
  };

  const handleDeleteDebtor = (debtorId: string) => {
    const target = debtors.find((d) => d.id === debtorId);
    const prev = debtors;
    setDebtors((current) => current.filter((d) => d.id !== debtorId));
    if (target) {
      showUndoToast(`${target.name} o'chirildi.`, prev);
    }
  };

  const handleUpdateTransaction = (
    debtorId: string,
    txId: string,
    updates: { type: TransactionType; amount: number; note?: string }
  ) => {
    const prev = debtors;
    setDebtors((current) =>
      current.map((d) => {
        if (d.id !== debtorId) return d;
        const nextTxs = d.transactions.map((tx) =>
          tx.id === txId ? { ...tx, ...updates } : tx
        );
        return recalculateDebtor({
          ...d,
          isDemo: false,
          transactions: nextTxs,
        });
      })
    );
    showUndoToast("Amal tahrirlandi va qarz qayta hisoblandi.", prev);
  };

  const handleDeleteTransaction = (debtorId: string, txId: string) => {
    const prev = debtors;
    setDebtors((current) =>
      current.map((d) => {
        if (d.id !== debtorId) return d;
        const nextTxs = d.transactions.filter((tx) => tx.id !== txId);
        return recalculateDebtor({
          ...d,
          isDemo: false,
          transactions: nextTxs,
        });
      })
    );
    showUndoToast("Amal o'chirildi va balans yangilandi.", prev);
  };

  const handleClearDemoData = () => {
    const prev = debtors;
    setDebtors((current) => current.filter((d) => !d.isDemo));
    setDemoCleared(true);
    showUndoToast("Demo ma'lumotlar tozalandi.", prev);
  };

  const handleResetSampleData = () => {
    const samples = createSampleDebtors();
    setDebtors((current) => {
      const nonDemo = current.filter((d) => !d.isDemo);
      return [...nonDemo, ...samples];
    });
    setDemoCleared(false);
  };

  const handleMergeImport = (imported: Debtor[]) => {
    setDebtors((current) => {
      const map = new Map<string, Debtor>();
      for (const d of current) map.set(d.id, d);
      for (const d of imported) map.set(d.id, recalculateDebtor(d));
      return Array.from(map.values());
    });
  };

  const openNewDebtModal = (target: Debtor | null = null) => {
    setAddDebtTarget(target);
    setAddDebtOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar: strict 3-zone contract */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveView('active')}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded"
          >
            Do&apos;kon Daftari
          </button>

          {/* Zone 2: Clean single-line text navigation links */}
          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium"
            aria-label="Asosiy bo'limlar"
          >
            <button
              type="button"
              onClick={() => setActiveView('active')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                activeView === 'active'
                  ? 'border-teal-700 text-slate-900 font-semibold'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Faol qarzdorlar
            </button>
            <button
              type="button"
              onClick={() => setActiveView('history')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                activeView === 'history'
                  ? 'border-teal-700 text-slate-900 font-semibold'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              To&apos;langanlar tarixi
            </button>
            <button
              type="button"
              onClick={() => setActiveView('backup')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                activeView === 'backup'
                  ? 'border-teal-700 text-slate-900 font-semibold'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Zaxira nusxa
            </button>
          </nav>

          {/* Zone 3: Single Primary Action CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => openNewDebtModal(null)}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-sm font-semibold text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Yangi qarz
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 md:pb-12 space-y-6">
        {/* Page Heading + Summary KPI Strip */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                {activeView === 'active'
                  ? "Do'kon qarzdorlik daftari"
                  : activeView === 'history'
                    ? "To'langanlar tarixi"
                    : 'Zaxira va tiklash'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Qarzlar va to&apos;lovlarni tezkor qayd eting — barchasi
                qurilmada saqlanadi.
              </p>
            </div>
          </div>

          {/* Single-elevation 3-metric KPI bar */}
          <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
            <div className="p-4 sm:px-5">
              <div className="text-xs font-medium text-slate-500">
                Jami faol qarz
              </div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
                {formatSom(totalActiveDebt)}
              </div>
            </div>

            <div className="p-4 sm:px-5">
              <div className="text-xs font-medium text-slate-500">
                Faol qarzdorlar soni
              </div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
                {activeDebtors.length} kishi
              </div>
            </div>

            <div className="p-4 sm:px-5">
              <div className="text-xs font-medium text-slate-500">
                Yopilgan qarzlar (tarix)
              </div>
              <div className="mt-1 flex items-baseline gap-2 flex-wrap">
                <span className="text-2xl font-bold font-mono tabular-nums text-emerald-700">
                  {settledDebtorsCount} ta
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  · {formatSom(totalSettledAmount)}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Demo Data Notice */}
        {hasDemoData && activeView !== 'backup' && (
          <div className="bg-slate-100 border border-slate-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-slate-700">
              Daftarni sinab ko&apos;rish uchun namuna qarzdorlar yuklangan.
              O&apos;z mijozlaringizni kiritishdan oldin tozalashingiz mumkin.
            </p>
            <button
              type="button"
              onClick={handleClearDemoData}
              className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 whitespace-nowrap self-start sm:self-auto transition-colors"
            >
              Demo ma&apos;lumotlarni tozalash
            </button>
          </div>
        )}

        {/* Active View Content */}
        {activeView === 'active' && (
          <section className="space-y-4">
            {/* Search & Sort Toolbar */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Ism yoki telefon raqam bo'yicha qidiring..."
                  aria-label="Ism yoki telefon raqam bo'yicha qidirish"
                  className="w-full h-12 pl-10 pr-10 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700"
                    aria-label="Qidiruvni tozalash"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="relative sm:w-56 shrink-0">
                <ArrowUpDown className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="Saralash tartibi"
                  className="w-full h-12 pl-10 pr-4 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700 appearance-none cursor-pointer"
                >
                  <option value="updated">Oxirgi yangilangan</option>
                  <option value="amount_desc">Eng katta qarz</option>
                  <option value="amount_asc">Eng kichik qarz</option>
                  <option value="name_asc">Ism bo&apos;yicha (A–Z)</option>
                </select>
              </div>
            </div>

            {/* Populated / Empty State */}
            {filteredActiveDebtors.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
                <BookOpen className="w-9 h-9 text-slate-300 mx-auto" />
                <h2 className="mt-3 text-base font-semibold text-slate-900">
                  {searchQuery.trim()
                    ? "Qidiruv bo'yicha qarzdor topilmadi"
                    : "Hozircha faol qarzdorlar yo'q"}
                </h2>
                <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
                  {searchQuery.trim()
                    ? `"${searchQuery}" so'rovi bo'yicha mos mijoz topilmadi. Ism yoki raqamni tekshirib ko'ring.`
                    : "Yangi mijoz yoki qarz yozuvini qo'shish uchun quyidagi tugmani bosing."}
                </p>
                <div className="mt-5 flex items-center justify-center gap-3">
                  {searchQuery.trim() ? (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-800"
                    >
                      Qidiruvni tozalash
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openNewDebtModal(null)}
                      className="min-h-[44px] px-5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-sm font-semibold text-white inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" />
                      Birinchi qarzni kiritish
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <>
                {/* Desktop High-Density Table */}
                <div className="hidden md:block bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                        <th className="py-3 px-5">Mijoz va izoh</th>
                        <th className="py-3 px-4">Telefon raqami</th>
                        <th className="py-3 px-4">Oxirgi yangilanish</th>
                        <th className="py-3 px-4 text-right">Qarz miqdori</th>
                        <th className="py-3 px-5 text-right">Amallar</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredActiveDebtors.map((debtor) => (
                        <tr
                          key={debtor.id}
                          onClick={() => setSelectedDebtorId(debtor.id)}
                          className="hover:bg-slate-50/90 transition-colors cursor-pointer group"
                        >
                          <td className="py-3.5 px-5 max-w-xs">
                            <div className="font-semibold text-sm text-slate-900 group-hover:text-teal-800 transition-colors truncate">
                              {debtor.name}
                            </div>
                            {debtor.note && (
                              <div className="mt-0.5 text-xs text-slate-500 truncate">
                                {debtor.note}
                              </div>
                            )}
                          </td>

                          <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap">
                            {debtor.phone || '—'}
                          </td>

                          <td className="py-3.5 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                            {formatDateTimeUz(debtor.updatedAt)}
                          </td>

                          <td className="py-3.5 px-4 text-right font-mono font-bold tabular-nums text-sm text-slate-900 whitespace-nowrap">
                            {formatSom(debtor.balance)}
                          </td>

                          <td
                            className="py-3.5 px-5 text-right whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setPaymentTarget(debtor)}
                                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-xs font-semibold text-white transition-colors whitespace-nowrap"
                              >
                                To&apos;lov kiritish
                              </button>
                              <button
                                type="button"
                                onClick={() => openNewDebtModal(debtor)}
                                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                Qarz
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Touch List */}
                <div className="md:hidden bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
                  {filteredActiveDebtors.map((debtor) => (
                    <div
                      key={debtor.id}
                      onClick={() => setSelectedDebtorId(debtor.id)}
                      className="p-4 active:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <div className="flex items-baseline justify-between gap-3">
                        <h3 className="font-semibold text-sm text-slate-900 truncate">
                          {debtor.name}
                        </h3>
                        <span className="font-mono font-bold tabular-nums text-sm text-slate-900 shrink-0">
                          {formatSom(debtor.balance)}
                        </span>
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                        {debtor.phone && (
                          <>
                            <span className="font-mono tabular-nums">
                              {debtor.phone}
                            </span>
                            <span aria-hidden="true">·</span>
                          </>
                        )}
                        <span className="tabular-nums">
                          {formatDateTimeUz(debtor.updatedAt)}
                        </span>
                      </div>

                      {debtor.note && (
                        <p className="mt-1.5 text-xs text-slate-600 line-clamp-2">
                          {debtor.note}
                        </p>
                      )}

                      <div
                        className="mt-3 grid grid-cols-2 gap-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => setPaymentTarget(debtor)}
                          className="min-h-[44px] px-3 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-xs font-semibold text-white transition-colors"
                        >
                          To&apos;lov kiritish
                        </button>
                        <button
                          type="button"
                          onClick={() => openNewDebtModal(debtor)}
                          className="min-h-[44px] px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center justify-center gap-1 transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Yana qarz
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>
        )}

        {activeView === 'history' && (
          <PaidHistoryView
            debtors={debtors}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onSelectDebtor={(d) => setSelectedDebtorId(d.id)}
            onAddDebtToDebtor={(d) => openNewDebtModal(d)}
          />
        )}

        {activeView === 'backup' && (
          <BackupView
            debtors={debtors}
            hasDemoData={hasDemoData}
            onReplaceAll={(imported) => {
              const prev = debtors;
              setDebtors(imported);
              setDemoCleared(true);
              showUndoToast("Zaxira ma'lumotlari tiklandi.", prev);
            }}
            onMergeImport={(imported) => {
              const prev = debtors;
              handleMergeImport(imported);
              showUndoToast("Zaxira fayli mavjud daftar bilan birlashtirildi.", prev);
            }}
            onClearDemoData={handleClearDemoData}
            onResetSampleData={handleResetSampleData}
            onClearAllData={() => {
              const prev = debtors;
              setDebtors([]);
              setDemoCleared(true);
              showUndoToast("Barcha ma'lumotlar tozalandi.", prev);
            }}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar (under 15% mobile viewport height cap) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-3"
        aria-label="Mobil navigatsiya"
      >
        <button
          type="button"
          onClick={() => setActiveView('active')}
          className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors ${
            activeView === 'active'
              ? 'text-teal-700 font-semibold'
              : 'text-slate-500'
          }`}
        >
          <Users className="w-5 h-5" />
          <span className="text-[11px] leading-none">Faol qarzlar</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('history')}
          className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors ${
            activeView === 'history'
              ? 'text-teal-700 font-semibold'
              : 'text-slate-500'
          }`}
        >
          <History className="w-5 h-5" />
          <span className="text-[11px] leading-none">To&apos;langanlar</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('backup')}
          className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors ${
            activeView === 'backup'
              ? 'text-teal-700 font-semibold'
              : 'text-slate-500'
          }`}
        >
          <DatabaseBackup className="w-5 h-5" />
          <span className="text-[11px] leading-none">Zaxira</span>
        </button>
      </nav>

      {/* Undo Toast */}
      {toast && (
        <div className="fixed bottom-20 md:bottom-6 left-4 right-4 sm:left-auto sm:right-6 z-50 sm:max-w-md bg-slate-900 text-white rounded-xl px-4 py-3 shadow-lg flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="truncate">{toast.message}</span>
          </div>
          <button
            type="button"
            onClick={handleUndo}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-teal-300 inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Bekor qilish
          </button>
        </div>
      )}

      {/* Modals & Detail Drawer */}
      <AddDebtModal
        isOpen={addDebtOpen}
        onClose={() => {
          setAddDebtOpen(false);
          setAddDebtTarget(null);
        }}
        existingDebtors={debtors}
        targetDebtor={addDebtTarget}
        onSubmit={handleAddDebtSubmit}
      />

      <PaymentModal
        isOpen={Boolean(paymentTarget)}
        onClose={() => setPaymentTarget(null)}
        debtor={paymentTarget}
        onConfirmPayment={handleConfirmPayment}
      />

      <DebtorDetailDrawer
        debtor={selectedDebtor}
        onClose={() => setSelectedDebtorId(null)}
        onOpenPayment={(d) => setPaymentTarget(d)}
        onOpenAddDebt={(d) => openNewDebtModal(d)}
        onUpdateDebtorInfo={handleUpdateDebtorInfo}
        onDeleteDebtor={handleDeleteDebtor}
        onUpdateTransaction={handleUpdateTransaction}
        onDeleteTransaction={handleDeleteTransaction}
      />
    </div>
  );
}
