import { useState, type FormEvent } from 'react';
import { Bandage, Plus, X } from 'lucide-react';
import { INJURY_TABLE_D20 } from '../../domain/constants';

interface InjuriesPanelProps {
  injuries: string[];
  onChangeInjuries: (nextInjuries: string[], summary: string) => void;
}

export function InjuriesPanel({ injuries, onChangeInjuries }: InjuriesPanelProps) {
  const [customText, setCustomText] = useState('');
  const [selectedPreset, setSelectedPreset] = useState('');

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
    } else if (selectedPreset) {
      addInjury(selectedPreset);
      setSelectedPreset('');
    }
  };

  const handleRemove = (index: number) => {
    const removed = injuries[index];
    const next = injuries.filter((_, i) => i !== index);
    onChangeInjuries(next, `Вилікувано травму: ${removed}`);
  };

  return (
    <section className="rounded-sm border-2 border-[#1b1a17]/80 bg-[#faf7f0] p-3.5 font-mono">
      <div className="mb-2.5 flex items-center justify-between border-b border-[#1b1a17]/20 pb-2">
        <h3 className="flex items-center gap-1.5 font-display text-base font-bold uppercase tracking-wider text-red-900">
          <Bandage className="h-4 w-4" />
          Активні травми
        </h3>
        <span className="rounded bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-900">
          {injuries.length}
        </span>
      </div>

      {injuries.length === 0 ? (
        <p className="mb-3 text-xs italic text-[#1b1a17]/55">
          Активних травм немає — працівник придатний до експлуатації.
        </p>
      ) : (
        <ul className="mb-3 flex flex-wrap gap-1.5">
          {injuries.map((injury, idx) => (
            <li
              key={`${injury}-${idx}`}
              className="inline-flex items-center gap-1.5 rounded border border-red-400 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-950"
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

      <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
        <select
          value={selectedPreset}
          onChange={(e) => {
            const val = e.target.value;
            if (val) {
              addInjury(val);
              setSelectedPreset('');
            }
          }}
          aria-label="Швидкий вибір травми з таблиці к20"
          className="rounded border border-[#1b1a17]/35 bg-white px-2.5 py-1.5 text-xs focus:border-[#1e4e5f] focus:outline-none sm:w-56"
        >
          <option value="">+ З таблиці к20...</option>
          {INJURY_TABLE_D20.map((row) => (
            <option key={row.roll} value={`${row.name} (к20: ${row.roll})`}>
              [{row.roll}] {row.name}
            </option>
          ))}
        </select>

        <div className="flex flex-1 gap-1.5">
          <input
            type="text"
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            placeholder="Або введіть травму вручну..."
            className="w-full rounded border border-[#1b1a17]/35 bg-white px-2.5 py-1.5 text-xs focus:border-[#1e4e5f] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!customText.trim() && !selectedPreset}
            className="inline-flex shrink-0 items-center gap-1 rounded bg-red-800 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-red-900 disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
            Додати
          </button>
        </div>
      </form>
    </section>
  );
}
