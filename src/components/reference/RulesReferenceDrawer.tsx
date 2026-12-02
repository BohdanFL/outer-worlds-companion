import { useState } from 'react';
import { X } from 'lucide-react';
import {
  CHECK_FAILURE_TABLE,
  INJURY_TABLE_D20,
  MELEE_WEAPONS,
  PROFESSIONS,
  RANGED_WEAPONS,
  TRAITS,
} from '../../domain/constants';

interface RulesReferenceDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

type RefTab = 'injuries' | 'checks' | 'weapons' | 'traits';

export function RulesReferenceDrawer({ isOpen, onClose }: RulesReferenceDrawerProps) {
  const [tab, setTab] = useState<RefTab>('injuries');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[1px]">
      <div
        className="fixed inset-0"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative z-10 flex h-full w-full max-w-lg flex-col border-l-2 border-[#1b1a17] bg-[#faf7f0] shadow-2xl">
        <div className="flex items-center justify-between border-b-2 border-[#1b1a17] bg-[#1e2629] px-4 py-3 text-[#faf7f0]">
          <div>
            <h2 className="font-display text-lg font-bold uppercase tracking-wider text-[#e8a317]">
              Довідник Halcyon
            </h2>
            <p className="font-mono text-[11px] text-[#faf7f0]/70">
              Таблиці травм, перевірок, зброї та рис
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-[#faf7f0]/30 p-1.5 text-[#faf7f0] hover:bg-[#faf7f0]/15"
            aria-label="Закрити довідник"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-4 border-b border-[#1b1a17]/20 bg-[#f2e8d5] p-1 font-mono text-xs">
          {(
            [
              ['injuries', 'Травми к20'],
              ['checks', 'Перевірки'],
              ['weapons', 'Зброя'],
              ['traits', 'Риси й Проф.'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded px-2 py-1.5 font-semibold transition ${
                tab === id
                  ? 'bg-[#1e2629] text-[#e8a317]'
                  : 'text-[#1b1a17]/80 hover:bg-[#1b1a17]/10'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4 font-mono text-xs">
          {tab === 'injuries' && (
            <div className="space-y-3">
              <p className="rounded border border-amber-700/30 bg-amber-100/70 p-2.5 text-[#1b1a17]">
                Коли ОЗ падає до <strong>0</strong>, гравець кидає <strong>к20</strong> і отримує
                відповідну травму. Травми <strong>1–5</strong> потребують негайного лікування!
              </p>
              <table className="w-full border-collapse border border-[#1b1a17]/30">
                <thead>
                  <tr className="bg-[#1e2629] text-[#faf7f0]">
                    <th className="w-14 border border-[#1b1a17]/30 px-2 py-1.5 text-center">к20</th>
                    <th className="border border-[#1b1a17]/30 px-2.5 py-1.5 text-left">Травма</th>
                  </tr>
                </thead>
                <tbody>
                  {INJURY_TABLE_D20.map((row) => (
                    <tr
                      key={row.roll}
                      className={
                        row.critical
                          ? 'bg-red-100/80 font-semibold text-red-900'
                          : 'odd:bg-white/60'
                      }
                    >
                      <td className="border border-[#1b1a17]/20 px-2 py-1 text-center font-bold">
                        {row.roll}
                      </td>
                      <td className="border border-[#1b1a17]/20 px-2.5 py-1">{row.name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'checks' && (
            <div className="space-y-4">
              <div className="rounded border border-[#1b1a17]/25 bg-white/70 p-3 space-y-1.5">
                <h3 className="font-display text-sm font-bold uppercase text-[#1e4e5f]">
                  Перевірка навичок (к6)
                </h3>
                <p>
                  <strong>Навичка + к6 &gt; ПС</strong> — перевірка вдала.
                </p>
                <p>
                  <strong>Навичка + к6 = ПС</strong> — вдала, але з випадковою невдачею.
                </p>
              </div>

              <table className="w-full border-collapse border border-[#1b1a17]/30">
                <thead>
                  <tr className="bg-[#1e2629] text-[#faf7f0]">
                    <th className="border border-[#1b1a17]/30 px-2.5 py-1.5 text-center">
                      Нижче від ПС на
                    </th>
                    <th className="border border-[#1b1a17]/30 px-2.5 py-1.5 text-left">
                      Результат
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {CHECK_FAILURE_TABLE.map((row) => (
                    <tr key={row.diff} className="odd:bg-white/60">
                      <td className="border border-[#1b1a17]/20 px-2.5 py-1.5 text-center font-bold">
                        {row.diff}
                      </td>
                      <td className="border border-[#1b1a17]/20 px-2.5 py-1.5">{row.result}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="rounded border border-[#1b1a17]/25 bg-white/70 p-3 space-y-1.5">
                <h3 className="font-display text-sm font-bold uppercase text-[#1e4e5f]">
                  Переміщення та бій
                </h3>
                <p>• Люди: <strong>4 клітинки</strong> з дією або <strong>10 клітинок</strong> без дії.</p>
                <p>• Автоматони: <strong>2</strong> (ходючі) / <strong>5</strong> (летючі).</p>
                <p>• Порядок ходу: ініціатор → гравці за спаданням <strong>Спостережливості</strong>.</p>
              </div>
            </div>
          )}

          {tab === 'weapons' && (
            <div className="space-y-4">
              <div>
                <h3 className="mb-1.5 font-display text-sm font-bold uppercase text-[#1e4e5f]">
                  Зброя ближнього бою
                </h3>
                <table className="w-full border-collapse border border-[#1b1a17]/30">
                  <thead>
                    <tr className="bg-[#1e2629] text-[#faf7f0]">
                      <th className="border border-[#1b1a17]/30 px-2.5 py-1.5 text-left">Зброя</th>
                      <th className="w-20 border border-[#1b1a17]/30 px-2 py-1.5 text-center">Шкода</th>
                    </tr>
                  </thead>
                  <tbody>
                    {MELEE_WEAPONS.map((w) => (
                      <tr key={w.name} className="odd:bg-white/60">
                        <td className="border border-[#1b1a17]/20 px-2.5 py-1.5">{w.name}</td>
                        <td className="border border-[#1b1a17]/20 px-2 py-1.5 text-center font-bold">
                          {w.damage}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div>
                <h3 className="mb-1.5 font-display text-sm font-bold uppercase text-[#1e4e5f]">
                  Дистанційна зброя
                </h3>
                <table className="w-full border-collapse border border-[#1b1a17]/30">
                  <thead>
                    <tr className="bg-[#1e2629] text-[#faf7f0]">
                      <th className="border border-[#1b1a17]/30 px-2.5 py-1.5 text-left">Зброя</th>
                      <th className="w-24 border border-[#1b1a17]/30 px-2 py-1.5 text-center">Шкода</th>
                    </tr>
                  </thead>
                  <tbody>
                    {RANGED_WEAPONS.map((w) => (
                      <tr key={w.name} className="odd:bg-white/60">
                        <td className="border border-[#1b1a17]/20 px-2.5 py-1.5">{w.name}</td>
                        <td className="border border-[#1b1a17]/20 px-2 py-1.5 text-center font-bold">
                          {w.damage}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'traits' && (
            <div className="space-y-4">
              <div>
                <h3 className="mb-1.5 font-display text-sm font-bold uppercase text-[#1e4e5f]">
                  Риси (1 позитивна або 2 позитивні + 1 негативна)
                </h3>
                <div className="space-y-1.5">
                  {TRAITS.map((t) => (
                    <div
                      key={t.id}
                      className={`rounded border p-2 ${
                        t.polarity === 'negative'
                          ? 'border-red-300 bg-red-50/70'
                          : 'border-[#1b1a17]/20 bg-white/70'
                      }`}
                    >
                      <span className="font-bold">{t.name}</span>
                      <span className="ml-1.5 text-[10px] uppercase opacity-60">
                        ({t.polarity === 'positive' ? 'позитивна' : 'негативна'})
                      </span>
                      <p className="mt-0.5 text-[#1b1a17]/80">{t.description}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="mb-1.5 font-display text-sm font-bold uppercase text-[#1e4e5f]">
                  Професії (18)
                </h3>
                <div className="space-y-1">
                  {PROFESSIONS.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-2 rounded border border-[#1b1a17]/15 bg-white/70 px-2.5 py-1.5"
                    >
                      <span className="font-semibold">{p.name}</span>
                      <span className="text-right text-[#1e4e5f]">{p.bonusText}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
