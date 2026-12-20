import { useState, type FormEvent } from 'react';
import {
  Database,
  Download,
  FlaskConical,
  KeyRound,
  RotateCcw,
  Settings,
  ShieldOff,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { hashPin } from '../../services/firebase/pin';

interface GmSettingsModalProps {
  isOpen: boolean;
  hasPin: boolean;
  characterCount: number;
  isDemoMode?: boolean;
  isDeveloper?: boolean;
  onSavePinHash: (hash: string | null) => Promise<void>;
  onOpenLevelSystem: () => void;
  onSeedCharacters?: () => Promise<number>;
  onResetAllPartySkills: () => Promise<number>;
  onSyncProdToDev?: () => Promise<number>;
  onResetDevSandbox?: () => Promise<void>;
  onClose: () => void;
}

export function GmSettingsModal({
  isOpen,
  hasPin,
  characterCount,
  isDemoMode = false,
  isDeveloper = false,
  onSavePinHash,
  onOpenLevelSystem,
  onSeedCharacters,
  onResetAllPartySkills,
  onSyncProdToDev,
  onResetDevSandbox,
  onClose,
}: GmSettingsModalProps) {
  const [pin, setPin] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!isOpen) return null;

  const handleSetPin = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = pin.trim();
    if (cleaned.length < 4) {
      setMessage('PIN-код має містити щонайменше 4 цифри.');
      return;
    }
    setBusy(true);
    try {
      const hash = await hashPin(cleaned);
      await onSavePinHash(hash);
      setPin('');
      setMessage('PIN-код Генерального директора збережено.');
    } finally {
      setBusy(false);
    }
  };

  const handleDisablePin = async () => {
    setBusy(true);
    try {
      await onSavePinHash(null);
      setMessage('PIN-код Генерального директора вимкнено.');
    } finally {
      setBusy(false);
    }
  };

  const handleSeed = async () => {
    if (!onSeedCharacters) return;
    setBusy(true);
    try {
      const count = await onSeedCharacters();
      setMessage(
        count > 0
          ? `Додано стартових анкет у DEV: ${count}.`
          : 'Усі стартові анкети вже присутні в DEV.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleResetPartySkills = async () => {
    if (characterCount === 0) return;
    const confirmed = window.confirm(
      `Скинути всі витрачені очки навичок для всіх персонажів (${characterCount})? Досвід (ОД), риси, професії, інвентар та нотатки залишаться без змін.`,
    );
    if (!confirmed) return;

    setBusy(true);
    try {
      const count = await onResetAllPartySkills();
      setMessage(
        count > 0
          ? `Скинуто очки навичок для персонажів: ${count}. Гравці можуть заново розподілити очки.`
          : 'Немає персонажів зі збереженими очками навичок.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSyncProd = async () => {
    if (!onSyncProdToDev) return;
    setBusy(true);
    try {
      const count = await onSyncProdToDev();
      setMessage(
        `Скопійовано з гри в DEV: ${count} анкет + довідник і фракції (квести й логи не чіпались).`,
      );
    } finally {
      setBusy(false);
    }
  };

  const handleResetSandbox = async () => {
    if (!onResetDevSandbox) return;
    const confirmed = window.confirm(
      'Очистити ВСЮ DEV-пісочницю (dev_characters, dev_quests, dev_meta, dev_events, dev_reputation_events)? Реальна гра не постраждає.',
    );
    if (!confirmed) return;
    setBusy(true);
    try {
      await onResetDevSandbox();
      setMessage('DEV-пісочницю повністю очищено.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
      <div className="w-full max-w-md rounded border-2 border-[#1b1a17] bg-[#faf7f0] p-5 font-mono shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-[#1b1a17]/20 pb-3">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold uppercase tracking-wide">
            <Settings className="h-5 w-5 text-[#1e4e5f]" />
            Налаштування Генерального директора
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 hover:bg-black/10"
            aria-label="Закрити"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 text-xs">
          {isDemoMode && (
            <form onSubmit={handleSetPin} className="space-y-2.5">
              <label className="flex items-center gap-1.5 font-bold uppercase">
                <KeyRound className="h-4 w-4 text-[#1e4e5f]" />
                PIN-код для панелі GM ({hasPin ? 'УВІМКНЕНО' : 'ВИМКНЕНО'})
              </label>
              <div className="flex gap-2">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="Новий PIN (4+ цифри)"
                  className="flex-1 rounded border border-[#1b1a17]/40 bg-white px-3 py-1.5"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded bg-[#1e2629] px-3 py-1.5 font-bold text-[#e8a317] hover:bg-[#2a363b] disabled:opacity-50"
                >
                  Зберегти
                </button>
              </div>

              {hasPin && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleDisablePin}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-800 underline hover:text-red-950"
                >
                  <ShieldOff className="h-3.5 w-3.5" />
                  Вимкнути PIN-захист
                </button>
              )}
            </form>
          )}

          <div className={isDemoMode ? 'border-t border-[#1b1a17]/20 pt-4' : ''}>
            <p className="mb-2 font-bold uppercase">Система рівнів</p>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                onClose();
                onOpenLevelSystem();
              }}
              className="inline-flex w-full items-center justify-center gap-2 rounded border border-[#1b1a17]/40 bg-white px-3 py-2 font-semibold text-[#1b1a17] hover:bg-[#f2e8d5] disabled:opacity-50"
            >
              <SlidersHorizontal className="h-4 w-4 text-[#1e4e5f]" />
              Налаштувати систему рівнів
            </button>
          </div>

          <div className="border-t border-[#1b1a17]/20 pt-4">
            <p className="mb-1.5 font-bold uppercase">Перезавантаження навичок партії</p>
            <p className="mb-2 text-[11px] text-[#1b1a17]/75">
              Обнуляє всі витрачені очки навичок у всіх персонажів для повторного розподілу після
              зміни таблиці рівнів. ОД, риси й інвентар не змінюються.
            </p>
            <button
              type="button"
              disabled={busy || characterCount === 0}
              onClick={handleResetPartySkills}
              className="inline-flex w-full items-center justify-center gap-2 rounded border border-red-800/40 bg-red-50 px-3 py-2 font-semibold text-red-950 hover:bg-red-100 disabled:opacity-50"
            >
              <RotateCcw className="h-4 w-4 text-red-800" />
              Скинути очки навичок усієї партії ({characterCount})
            </button>
          </div>

          {isDeveloper && (onSyncProdToDev || onSeedCharacters || onResetDevSandbox) && (
            <div className="space-y-2 border-t border-emerald-700/30 pt-4">
              <p className="flex items-center gap-1.5 font-bold uppercase text-emerald-900">
                <FlaskConical className="h-4 w-4" />
                DEV-пісочниця (колекції dev_*)
              </p>
              <p className="text-[11px] text-[#1b1a17]/75">
                Усі зміни в DEV-режимі пишуться в окремі колекції і не впливають на реальну гру.
              </p>
              {onSyncProdToDev && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSyncProd}
                  className="inline-flex w-full items-center justify-center gap-2 rounded border border-emerald-700/40 bg-emerald-50 px-3 py-2 font-semibold text-emerald-950 hover:bg-emerald-100 disabled:opacity-50"
                >
                  <Download className="h-4 w-4 text-emerald-800" />
                  Скопіювати анкети й довідник із гри в DEV
                </button>
              )}
              {onSeedCharacters && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSeed}
                  className="inline-flex w-full items-center justify-center gap-2 rounded border border-[#1b1a17]/40 bg-white px-3 py-2 font-semibold hover:bg-[#f2e8d5] disabled:opacity-50"
                >
                  <Database className="h-4 w-4 text-[#1e4e5f]" />
                  Додати стартових персонажів у DEV
                </button>
              )}
              {onResetDevSandbox && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleResetSandbox}
                  className="inline-flex w-full items-center justify-center gap-2 rounded border border-red-800/40 bg-red-50 px-3 py-2 font-semibold text-red-950 hover:bg-red-100 disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4 text-red-800" />
                  Очистити всю DEV-пісочницю
                </button>
              )}
            </div>
          )}

          {message && (
            <p className="rounded border border-emerald-400 bg-emerald-50 px-3 py-2 font-semibold text-emerald-950">
              {message}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
