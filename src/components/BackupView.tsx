import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { Debtor } from '../types';
import { formatSom } from '../utils/format';
import { exportLedgerJson, parseBackupJson } from '../utils/storage';

interface BackupViewProps {
  debtors: Debtor[];
  hasDemoData: boolean;
  onReplaceAll: (imported: Debtor[]) => void;
  onMergeImport: (imported: Debtor[]) => void;
  onClearDemoData: () => void;
  onResetSampleData: () => void;
  onClearAllData: () => void;
}

export const BackupView: React.FC<BackupViewProps> = ({
  debtors,
  hasDemoData,
  onReplaceAll,
  onMergeImport,
  onClearDemoData,
  onResetSampleData,
  onClearAllData,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingImport, setPendingImport] = useState<{
    fileName: string;
    debtors: Debtor[];
  } | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const activeCount = debtors.filter((d) => d.balance > 0).length;
  const settledCount = debtors.filter((d) => d.balance === 0).length;
  const totalActiveDebt = debtors.reduce((acc, d) => acc + d.balance, 0);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = parseBackupJson(text);
      setPendingImport({ fileName: file.name, debtors: parsed });
      setStatusMessage(null);
    } catch (err) {
      setPendingImport(null);
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : "Faylni o'qishda xatolik yuz berdi.",
      });
    }
  };

  const applyReplace = () => {
    if (!pendingImport) return;
    onReplaceAll(pendingImport.debtors);
    setStatusMessage({
      type: 'success',
      text: `${pendingImport.debtors.length} ta mijoz ma'lumotlari muvaffaqiyatli tiklandi.`,
    });
    setPendingImport(null);
  };

  const applyMerge = () => {
    if (!pendingImport) return;
    onMergeImport(pendingImport.debtors);
    setStatusMessage({
      type: 'success',
      text: `${pendingImport.debtors.length} ta mijoz mavjud daftar bilan birlashtirildi.`,
    });
    setPendingImport(null);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <h2 className="text-base font-bold text-slate-900">
          Zaxira nusxa (Export / Import)
        </h2>
        <p className="mt-1 text-sm text-slate-600 max-w-2xl">
          Barcha qarzdorlar va to&apos;lovlar tarixi brauzeringiz xotirasida
          avtomatik saqlanadi. Qurilmani almashtirish yoki xavfsizlik uchun JSON
          zaxira faylini yuklab olishingiz mumkin.
        </p>

        <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 tabular-nums">
          <span>Faol qarzdorlar: {activeCount} kishi</span>
          <span aria-hidden="true">·</span>
          <span>Yopilgan qarzlar: {settledCount} ta</span>
          <span aria-hidden="true">·</span>
          <span>Jami faol qarz: {formatSom(totalActiveDebt)}</span>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                1. Zaxira faylini yuklab olish
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                Hozirgi barcha ma&apos;lumotlarni JSON formatida telefoningizga
                yoki kompyuterga saqlang.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                exportLedgerJson(debtors);
                setStatusMessage({
                  type: 'success',
                  text: 'Zaxira JSON fayli yuklab olindi.',
                });
              }}
              className="min-h-[44px] w-full sm:w-auto px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              JSON Yuklab olish
            </button>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                2. Zaxiradan tiklash (Import)
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                Avval yuklab olingan <code className="font-mono">.json</code>{' '}
                zaxira faylini tanlab ma&apos;lumotlarni tiklang.
              </p>
            </div>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[44px] w-full sm:w-auto px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-sm font-semibold text-slate-900 inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <Upload className="w-4 h-4" />
                JSON Fayl tanlash
              </button>
            </div>
          </div>
        </div>

        {pendingImport && (
          <div className="mt-4 p-4 rounded-xl border border-teal-200 bg-teal-50 space-y-3">
            <div className="text-sm font-semibold text-teal-950">
              Fayl tayyor: {pendingImport.fileName} ({pendingImport.debtors.length}{' '}
              ta mijoz)
            </div>
            <p className="text-xs text-teal-800">
              Ma&apos;lumotlarni qanday yuklashni tanlang:
            </p>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={applyReplace}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-xs font-semibold text-white transition-colors"
              >
                Hozirgi ma&apos;lumotlarni almashtirish
              </button>
              <button
                type="button"
                onClick={applyMerge}
                className="min-h-[40px] px-4 py-2 rounded-lg border border-teal-300 bg-white hover:bg-teal-100 text-xs font-semibold text-teal-900 transition-colors"
              >
                Mavjud ro&apos;yxatga qo&apos;shish
              </button>
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                className="min-h-[40px] px-3 py-2 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                Bekor qilish
              </button>
            </div>
          </div>
        )}

        {statusMessage && (
          <div
            className={`mt-4 p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
              statusMessage.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}
      </div>

      {/* Data Management Section */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <h3 className="text-sm font-bold text-slate-900">
          Ma&apos;lumotlarni boshqarish
        </h3>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {hasDemoData ? (
            <button
              type="button"
              onClick={onClearDemoData}
              className="min-h-[42px] px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-2 transition-colors"
            >
              <Trash2 className="w-4 h-4 text-slate-500" />
              Demo ma&apos;lumotlarni tozalash
            </button>
          ) : (
            <button
              type="button"
              onClick={onResetSampleData}
              className="min-h-[42px] px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-2 transition-colors"
            >
              <RotateCcw className="w-4 h-4 text-slate-500" />
              Namuna ma&apos;lumotlarni yuklash
            </button>
          )}

          {!confirmClearAll ? (
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              className="min-h-[42px] px-4 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-800 inline-flex items-center gap-2 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              Daftarni butunlay tozalash
            </button>
          ) : (
            <div className="flex items-center gap-2 bg-rose-50 border border-rose-200 rounded-lg px-3 py-1.5">
              <span className="text-xs font-medium text-rose-900">
                Hamma yozuvlar o&apos;chirilsinmi?
              </span>
              <button
                type="button"
                onClick={() => setConfirmClearAll(false)}
                className="px-2.5 py-1 rounded bg-white border border-slate-200 text-xs font-medium text-slate-700"
              >
                Bekor
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearAllData();
                  setConfirmClearAll(false);
                  setStatusMessage({
                    type: 'success',
                    text: 'Barcha yozuvlar tozalandi.',
                  });
                }}
                className="px-2.5 py-1 rounded bg-rose-700 text-white text-xs font-semibold"
              >
                Ha, tozalash
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
