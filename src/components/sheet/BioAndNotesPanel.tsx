import { useState, type FormEvent } from 'react';
import {
  Backpack,
  Coins,
  Eye,
  EyeOff,
  Fingerprint,
  NotebookPen,
  Pin,
} from 'lucide-react';
import { useDebouncedSave } from '../../hooks/useDebouncedSave';
import type { CharacterDoc } from '../../domain/types';
import { HalcyonStamp } from './HalcyonStamps';

interface BioCardProps {
  character: CharacterDoc;
}

export function BiographyCard({ character }: BioCardProps) {
  return (
    <section className="bio-card relative rounded-sm border-2 border-[#1b1a17] p-4 shadow-md">
      <div
        className="pointer-events-none absolute -top-2.5 left-3 -rotate-12 text-red-700 drop-shadow"
        aria-hidden="true"
      >
        <Pin className="h-6 w-6 fill-red-600" />
      </div>

      <h3 className="mt-1 font-mono text-xs font-bold uppercase tracking-widest text-[#1b1a17]">
        Автобіографія:
      </h3>

      <p className="mt-2 whitespace-pre-wrap font-mono text-xs leading-[28px] text-[#1b1a17]">
        {character.biography || 'Дані про біографію працівника відсутні в архіві Halcyon.'}
      </p>

      {character.biometrics && (
        <p className="mt-3 border-t border-[#1b1a17]/30 pb-6 pt-2 pr-16 font-mono text-[11px] font-semibold text-[#1b1a17]">
          {character.biometrics}
        </p>
      )}

      <div className="pointer-events-none absolute -bottom-5 right-2 hidden sm:block">
        <HalcyonStamp className="h-20 w-20 opacity-65" />
      </div>
    </section>
  );
}

export function SignatureBlock({ character }: { character: CharacterDoc }) {
  return (
    <div className="flex flex-wrap items-end gap-4 pt-2 font-mono">
      {character.hasFingerprint && (
        <div className="flex h-20 w-16 flex-col items-center justify-center rounded-sm border border-[#1b1a17]/60 bg-white/80 p-1 text-[#1b1a17]/70">
          <Fingerprint className="h-14 w-14 stroke-[1.2]" />
        </div>
      )}
      <div className="flex items-end gap-3">
        <span className="text-xs font-bold uppercase tracking-wider text-[#1b1a17]/75">
          Підпис:
        </span>
        {character.signatureUrl ? (
          <img
            src={character.signatureUrl}
            alt={`Підпис ${character.name}`}
            className="h-12 max-w-[140px] object-contain mix-blend-multiply"
          />
        ) : (
          <span className="border-b border-[#1b1a17] px-4 pb-0.5 font-serif text-lg italic text-[#1b1a17]/80">
            {character.name}
          </span>
        )}
      </div>
    </div>
  );
}

interface BitsCounterProps {
  bits: number;
  onChangeBits: (nextBits: number, summary: string) => void;
}

export function BitsCounter({ bits, onChangeBits }: BitsCounterProps) {
  const [deltaInput, setDeltaInput] = useState('');
  const [editing, setEditing] = useState(false);
  const [directValue, setDirectValue] = useState(String(bits));

  const applyDelta = (delta: number) => {
    const next = Math.max(0, bits + delta);
    if (next !== bits) {
      const sign = delta > 0 ? `+${delta}` : `${delta}`;
      onChangeBits(next, `Біти: ${bits} → ${next} (${sign})`);
    }
  };

  const handleDeltaSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = Number.parseInt(deltaInput, 10);
    if (!Number.isNaN(parsed) && parsed !== 0) {
      applyDelta(parsed);
      setDeltaInput('');
    }
  };

  const commitDirect = () => {
    const parsed = Number.parseInt(directValue, 10);
    if (!Number.isNaN(parsed)) {
      const next = Math.max(0, parsed);
      if (next !== bits) {
        onChangeBits(next, `Біти: ${bits} → ${next}`);
      }
    }
    setEditing(false);
  };

  return (
    <section className="rounded-sm border-2 border-[#1b1a17]/80 bg-[#faf7f0] p-3.5 font-mono">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 font-display text-base font-bold uppercase tracking-wider text-amber-900">
          <Coins className="h-4 w-4 text-amber-600" />
          Біти (валюта)
        </span>

        {editing ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              commitDirect();
            }}
          >
            <input
              type="number"
              autoFocus
              value={directValue}
              onChange={(e) => setDirectValue(e.target.value)}
              onBlur={commitDirect}
              className="w-24 rounded border border-[#1b1a17] bg-white px-2 py-0.5 text-right text-lg font-bold"
            />
          </form>
        ) : (
          <button
            type="button"
            onClick={() => {
              setDirectValue(String(bits));
              setEditing(true);
            }}
            title="Натисніть, щоб ввести точний баланс бітів"
            className="font-display text-2xl font-bold text-[#1b1a17] hover:underline"
          >
            {bits} <span className="text-xs text-[#1b1a17]/60">біт.</span>
          </button>
        )}
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        {[-50, -10, 10, 50].map((val) => (
          <button
            key={val}
            type="button"
            onClick={() => applyDelta(val)}
            className={`rounded border px-2 py-1 text-[11px] font-bold transition ${
              val < 0
                ? 'border-red-900/25 bg-red-50 text-red-900 hover:bg-red-100'
                : 'border-amber-900/25 bg-amber-50 text-amber-950 hover:bg-amber-100'
            }`}
          >
            {val > 0 ? `+${val}` : val}
          </button>
        ))}

        <form onSubmit={handleDeltaSubmit} className="flex flex-1 items-center gap-1">
          <input
            type="number"
            value={deltaInput}
            onChange={(e) => setDeltaInput(e.target.value)}
            placeholder="+/- сума"
            className="w-full min-w-[76px] rounded border border-[#1b1a17]/35 bg-white px-2 py-1 text-xs focus:border-[#1e4e5f] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!deltaInput.trim()}
            className="rounded bg-[#1e2629] px-2.5 py-1 text-xs font-bold text-[#e8a317] disabled:opacity-40"
          >
            OK
          </button>
        </form>
      </div>
    </section>
  );
}

interface InventoryAndNotesProps {
  inventory: string;
  notes: string;
  isGm: boolean;
  onSaveInventory: (value: string) => Promise<void>;
  onSaveNotes: (value: string) => Promise<void>;
}

export function InventoryAndNotesPanel({
  inventory,
  notes,
  isGm,
  onSaveInventory,
  onSaveNotes,
}: InventoryAndNotesProps) {
  const [gmShowNotes, setGmShowNotes] = useState(false);

  const invState = useDebouncedSave(inventory, onSaveInventory, 800);
  const notesState = useDebouncedSave(notes, onSaveNotes, 800);

  const renderStatus = (status: 'idle' | 'saving' | 'saved' | 'error') => {
    if (status === 'saving') return <span className="text-amber-700">Збереження...</span>;
    if (status === 'saved') return <span className="text-emerald-800">Збережено ✓</span>;
    if (status === 'error') return <span className="text-red-700">Помилка збереження</span>;
    return <span className="text-[#1b1a17]/40">Автозбереження</span>;
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <section className="rounded-sm border-2 border-[#1b1a17]/80 bg-[#faf7f0] p-3.5 font-mono">
        <div className="mb-2 flex items-center justify-between border-b border-[#1b1a17]/20 pb-1.5">
          <h3 className="flex items-center gap-1.5 font-display text-base font-bold uppercase tracking-wider text-[#1e4e5f]">
            <Backpack className="h-4 w-4" />
            Інвентар
          </h3>
          <span className="text-[11px]">{renderStatus(invState.status)}</span>
        </div>
        <textarea
          rows={6}
          value={invState.value}
          onChange={(e) => invState.setValue(e.target.value)}
          placeholder="Зброя, набої, інгалятори, ключі, витратники..."
          className="w-full resize-y rounded border border-[#1b1a17]/25 bg-white/85 p-2.5 text-xs leading-relaxed focus:border-[#1e4e5f] focus:outline-none"
        />
      </section>

      <section className="rounded-sm border-2 border-[#1b1a17]/80 bg-[#faf7f0] p-3.5 font-mono">
        <div className="mb-2 flex items-center justify-between border-b border-[#1b1a17]/20 pb-1.5">
          <h3 className="flex items-center gap-1.5 font-display text-base font-bold uppercase tracking-wider text-[#1e4e5f]">
            <NotebookPen className="h-4 w-4" />
            Особистий нотатник
          </h3>
          {isGm ? (
            <button
              type="button"
              onClick={() => setGmShowNotes((v) => !v)}
              className="inline-flex items-center gap-1 rounded border border-[#1b1a17]/25 px-2 py-0.5 text-[11px] font-semibold hover:bg-black/5"
            >
              {gmShowNotes ? (
                <>
                  <EyeOff className="h-3 w-3" /> Сховати
                </>
              ) : (
                <>
                  <Eye className="h-3 w-3" /> Показати нотатник гравця
                </>
              )}
            </button>
          ) : (
            <span className="text-[11px]">{renderStatus(notesState.status)}</span>
          )}
        </div>

        {isGm && !gmShowNotes ? (
          <div className="flex h-36 flex-col items-center justify-center rounded border border-dashed border-[#1b1a17]/25 bg-[#f2e8d5]/40 p-4 text-center text-xs text-[#1b1a17]/65">
            <p>Особисті нотатки гравця приховано за замовчуванням.</p>
            <button
              type="button"
              onClick={() => setGmShowNotes(true)}
              className="mt-2 rounded border border-[#1b1a17]/30 bg-white px-3 py-1 text-[11px] font-semibold text-[#1b1a17] hover:bg-[#f2e8d5]"
            >
              Відкрити нотатник гравця
            </button>
          </div>
        ) : (
          <textarea
            rows={6}
            value={notesState.value}
            onChange={(e) => notesState.setValue(e.target.value)}
            placeholder="Імена NPC, квести, коди терміналів, теорії..."
            className="w-full resize-y rounded border border-[#1b1a17]/25 bg-white/85 p-2.5 text-xs leading-relaxed focus:border-[#1e4e5f] focus:outline-none"
          />
        )}
      </section>
    </div>
  );
}
