import { useState, type FormEvent } from 'react';
import { Backpack, Coins, Eye, EyeOff, NotebookPen } from 'lucide-react';
import { useDebouncedSave } from '../../hooks/useDebouncedSave';
import type { CharacterDoc } from '../../domain/types';
import { HalcyonStamp, RedPin } from './HalcyonStamps';

interface BioCardProps {
    character: CharacterDoc;
}

export function BiographyCard({ character }: BioCardProps) {
    return (
        <section className="relative flex flex-col pb-24">
            {/* Peach lined card with folded dog-ear bottom-right corner — fills full vertical space even if empty */}
            <div
                className="bg-[#fbe3d7] relative flex min-h-[320px] flex-1 flex-col border-[2px] border-[#16232e] px-4 pb-6 pt-5 my-2 shadow-md"
                style={{
                    clipPath:
                        'polygon(0 0, 100% 0, 100% calc(100% - 26px), calc(100% - 26px) 100%, 0 100%)',
                }}>
                <h3 className="font-mono text-[13px] font-bold uppercase tracking-wider text-[#16232e]">
                    Автобіографія:
                </h3>

                <p className="bio-card-v2 mt-1 flex-1 whitespace-pre-wrap font-mono text-[12px] leading-[26px] text-[#16232e]">
                    {character.biography || ''}
                </p>

                {character.biometrics && (
                    <p className="text-right mr-8 pr-4 mt-auto border-b border-[#16232e]/35 pt-2 font-mono text-[11.5px] font-semibold text-[#16232e]">
                        {character.biometrics}
                    </p>
                )}

                {/* Folded dog-ear triangle (#cab6ad) */}
                <svg
                    viewBox="0 0 28 28"
                    className="pointer-events-none absolute -bottom-1 -right-1 h-[28px] w-[28px]"
                    aria-hidden="true">
                    <polygon
                        points="0,28 28,0 2,2"
                        fill="#cab6ad"
                        stroke="#16232e"
                        strokeWidth="2"
                    />
                </svg>
            </div>

            {/* Real glossy red pushpin with CSS drop-shadow at top-left */}
            <div className="pointer-events-none absolute -top-3 left-1.5 z-20">
                <RedPin className="w-8" />
            </div>

            {/* Circular Halcyon distressed ink stamp overlapping bottom-left onto white sheet */}
            <div className="pointer-events-none absolute bottom-8 -left-5 z-20">
                <HalcyonStamp className="h-32 w-32 opacity-85" />
            </div>
        </section>
    );
}

export function SignatureBlock({ character }: { character: CharacterDoc }) {
    return (
        <div className="flex flex-col items-start gap-2.5 pt-2 font-mono">
            {character.hasFingerprint && (
                <img
                    src="/assets/fingerprint.png"
                    alt="Відбиток пальця"
                    className="h-24 w-auto select-none object-contain mix-blend-multiply"
                    draggable={false}
                />
            )}
            <div className="flex items-end gap-3">
                <span className="text-sm font-semibold text-[#16232e]">
                    Підпис:
                </span>
                {character.signatureUrl ? (
                    <img
                        src={character.signatureUrl}
                        alt={`Підпис ${character.name}`}
                        className="h-12 max-w-[140px] select-none object-contain mix-blend-multiply"
                        draggable={false}
                    />
                ) : (
                    <span className="border-b border-[#16232e] px-4 pb-0.5 font-serif text-lg italic text-[#16232e]/85">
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
        <div className="border-b border-[#16232e]/70 pb-2 font-mono">
            <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#16232e]">
                    <Coins className="h-3.5 w-3.5 text-amber-700" />
                    Біти:
                </span>

                {editing ? (
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            commitDirect();
                        }}>
                        <input
                            type="number"
                            autoFocus
                            value={directValue}
                            onChange={(e) => setDirectValue(e.target.value)}
                            onBlur={commitDirect}
                            className="w-20 rounded border border-[#16232e] bg-white px-1.5 py-0 text-right text-sm font-bold"
                        />
                    </form>
                ) : (
                    <button
                        type="button"
                        onClick={() => {
                            setDirectValue(String(bits));
                            setEditing(true);
                        }}
                        title="Натисніть, щоб ввести точну суму бітів"
                        className="text-sm font-bold text-[#16232e] hover:underline">
                        {bits}{' '}
                        <span className="text-[11px] font-normal opacity-65">
                            біт.
                        </span>
                    </button>
                )}
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-1">
                {[-10, 10, 50].map((val) => (
                    <button
                        key={val}
                        type="button"
                        onClick={() => applyDelta(val)}
                        className={`rounded border px-1.5 py-0.5 text-[10px] font-bold transition ${
                            val < 0
                                ? 'border-red-900/25 bg-red-50 text-red-900 hover:bg-red-100'
                                : 'border-amber-900/25 bg-amber-50 text-amber-950 hover:bg-amber-100'
                        }`}>
                        {val > 0 ? `+${val}` : val}
                    </button>
                ))}

                <form
                    onSubmit={handleDeltaSubmit}
                    className="flex flex-1 items-center gap-1">
                    <input
                        type="number"
                        value={deltaInput}
                        onChange={(e) => setDeltaInput(e.target.value)}
                        placeholder="+/-"
                        className="w-full min-w-[48px] rounded border border-[#16232e]/30 bg-white px-1.5 py-0.5 text-[11px] focus:border-[#1e4e5f] focus:outline-none"
                    />
                    <button
                        type="submit"
                        disabled={!deltaInput.trim()}
                        className="rounded bg-[#16232e] px-2 py-0.5 text-[10px] font-bold text-[#e8a317] disabled:opacity-35">
                        OK
                    </button>
                </form>
            </div>
        </div>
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
        if (status === 'saving')
            return <span className="text-amber-700">Збереження...</span>;
        if (status === 'saved')
            return <span className="text-emerald-800">Збережено ✓</span>;
        if (status === 'error')
            return <span className="text-red-700">Помилка</span>;
        return <span className="text-[#16232e]/45">Автозбереження</span>;
    };

    return (
        <section className="paper-card rounded-sm border-2 border-[#16232e] p-4 shadow-md sm:p-6">
            <div className="mb-4 flex items-center justify-between border-b-2 border-[#16232e] pb-2">
                <h2 className="font-display text-base font-bold uppercase tracking-widest text-[#16232e]">
                    Додаток №1 — Майно та особисті нотатки працівника
                </h2>
                <span className="hidden font-mono text-[10px] uppercase tracking-wider text-[#16232e]/55 sm:inline">
                    Форма HLC-104B
                </span>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="font-mono">
                    <div className="mb-1.5 flex items-center justify-between">
                        <h3 className="flex items-center gap-1.5 font-display text-sm font-bold uppercase tracking-wider text-[#1e4e5f]">
                            <Backpack className="h-4 w-4" />
                            Інвентар
                        </h3>
                        <span className="text-[11px]">
                            {renderStatus(invState.status)}
                        </span>
                    </div>
                    <textarea
                        rows={6}
                        value={invState.value}
                        onChange={(e) => invState.setValue(e.target.value)}
                        placeholder="Зброя, набої, інгалятори, ключі, витратники..."
                        className="w-full resize-y rounded-sm border border-[#16232e]/35 bg-white p-2.5 text-xs leading-relaxed focus:border-[#1e4e5f] focus:outline-none"
                    />
                </div>

                <div className="font-mono">
                    <div className="mb-1.5 flex items-center justify-between">
                        <h3 className="flex items-center gap-1.5 font-display text-sm font-bold uppercase tracking-wider text-[#1e4e5f]">
                            <NotebookPen className="h-4 w-4" />
                            Особистий нотатник
                        </h3>
                        {isGm ? (
                            <button
                                type="button"
                                onClick={() => setGmShowNotes((v) => !v)}
                                className="inline-flex items-center gap-1 rounded border border-[#16232e]/25 bg-white px-2 py-0.5 text-[11px] font-semibold hover:bg-black/5">
                                {gmShowNotes ? (
                                    <>
                                        <EyeOff className="h-3 w-3" /> Сховати
                                    </>
                                ) : (
                                    <>
                                        <Eye className="h-3 w-3" /> Нотатник
                                        гравця
                                    </>
                                )}
                            </button>
                        ) : (
                            <span className="text-[11px]">
                                {renderStatus(notesState.status)}
                            </span>
                        )}
                    </div>

                    {isGm && !gmShowNotes ? (
                        <div className="flex h-36 flex-col items-center justify-center rounded-sm border border-dashed border-[#16232e]/30 bg-white/60 p-4 text-center text-xs text-[#16232e]/65">
                            <p>
                                Особисті нотатки гравця приховано за
                                замовчуванням.
                            </p>
                            <button
                                type="button"
                                onClick={() => setGmShowNotes(true)}
                                className="mt-2 rounded border border-[#16232e]/35 bg-white px-3 py-1 text-[11px] font-semibold text-[#16232e] hover:bg-[#f2e8d5]">
                                Відкрити нотатник гравця
                            </button>
                        </div>
                    ) : (
                        <textarea
                            rows={6}
                            value={notesState.value}
                            onChange={(e) =>
                                notesState.setValue(e.target.value)
                            }
                            placeholder="Імена NPC, квести, коди терміналів, теорії..."
                            className="w-full resize-y rounded-sm border border-[#16232e]/35 bg-white p-2.5 text-xs leading-relaxed focus:border-[#1e4e5f] focus:outline-none"
                        />
                    )}
                </div>
            </div>
        </section>
    );
}
