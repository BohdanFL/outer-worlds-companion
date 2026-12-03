import { useState, type FormEvent } from 'react';
import { Bandage, Plus, X } from 'lucide-react';
import { INJURY_TABLE_D20 } from '../../domain/constants';

interface InjuriesPanelProps {
  injuries: string[];
  onChangeInjuries: (nextInjuries: string[], summary: string) => void;
}

export function InjuriesPanel({ injuries, onChangeInjuries }: InjuriesPanelProps) {
  const [customText, setCustomText] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const addInjury = (label: string) => {
    const trimmed = label.trim();
    if (!trimmed) return;
    const next = [...injuries, trimmed];
    onChangeInjuries(next, `Додано травму: ${trimmed}`);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (customText.trim()) {
      addInjury(customText);
      setCustomText('');
      setShowAdd(false);
    }
  };

  const handleRemove = (index: number) => {
    const removed = injuries[index];
    const next = injuries.filter((_, i) => i !== index);
    onChangeInjuries(next, `Вилікувано травму: ${removed}`);
  };

  return (
    <div className="border-b border-[#16232e]/70 pb-2 font-mono">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 text-xs font-bold text-red-900">
          <Bandage className="h-3.5 w-3.5" />
          Травми ({injuries.length}):
        </span>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-0.5 rounded border border-red-900/30 bg-red-50 px-1.5 py-0.5 text-[10px] font-bold text-red-900 transition hover:bg-red-100"
        >
          <Plus className="h-3 w-3" />
          {showAdd ? 'Згорнути' : 'Додати'}
        </button>
      </div>

      {injuries.length === 0 && !showAdd && (
        <p className="mt-1 text-[11px] italic text-[#16232e]/50">
          Без активних травм
        </p>
      )}

      {injuries.length > 0 && (
        <ul className="mt-1.5 flex flex-wrap gap-1">
          {injuries.map((injury, idx) => (
            <li
              key={`${injury}-${idx}`}
              className="inline-flex items-center gap-1 rounded border border-red-400 bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-950"
            >
              <span>{injury}</span>
              <button
                type="button"
                onClick={() => handleRemove(idx)}
                title="Видалити / вилікувати травму"
                className="rounded p-0.5 text-red-700 hover:bg-red-200"
              >
                <X className="h-3 w-3" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {showAdd && (
        <div className="mt-2 space-y-1.5">
          <select
            defaultValue=""
            onChange={(e) => {
              const val = e.target.value;
              if (val) {
                addInjury(val);
                e.target.value = '';
                setShowAdd(false);
              }
            }}
            aria-label="Швидкий вибір травми з таблиці к20"
            className="w-full rounded border border-[#16232e]/35 bg-white px-2 py-1 text-[11px] focus:border-[#1e4e5f] focus:outline-none"
          >
            <option value="">+ Обрати з таблиці к20...</option>
            {INJURY_TABLE_D20.map((row) => (
              <option key={row.roll} value={`${row.name} (к20: ${row.roll})`}>
                [{row.roll}] {row.name}
              </option>
            ))}
          </select>

          <form onSubmit={handleSubmit} className="flex gap-1">
            <input
              type="text"
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              placeholder="Або введіть травму..."
              className="w-full rounded border border-[#16232e]/35 bg-white px-2 py-1 text-[11px] focus:border-[#1e4e5f] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!customText.trim()}
              className="shrink-0 rounded bg-red-800 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-red-900 disabled:opacity-40"
            >
              OK
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
