import type {
  ReferenceBlock,
  ReferenceCalloutTone,
  ReferenceCardTone,
  ReferenceCellTone,
} from '../../domain/types';
import { FormattedBody, FormattedText } from './FormattedText';

function cardToneClass(tone?: ReferenceCardTone): string {
  if (tone === 'negative') return 'border-red-300 bg-red-50/70';
  if (tone === 'accent') return 'border-amber-500/50 bg-amber-50/80';
  return 'border-[#1b1a17]/20 bg-white/70';
}

function calloutClasses(tone: ReferenceCalloutTone): { box: string; heading: string } {
  switch (tone) {
    case 'teal':
      return {
        box: 'border-[#1e4e5f]/35 bg-[#1e4e5f]/10 text-[#1b1a17]',
        heading: 'text-[#1e4e5f]',
      };
    case 'red':
      return {
        box: 'border-red-500/45 bg-red-100/75 text-red-950',
        heading: 'text-red-900',
      };
    case 'amber':
    default:
      return {
        box: 'border-amber-700/35 bg-amber-100/70 text-[#1b1a17]',
        heading: 'text-amber-950',
      };
  }
}

function cellToneClass(tone?: ReferenceCellTone): string {
  if (tone === 'amber') return 'bg-amber-200/80 font-bold text-amber-950';
  if (tone === 'red') return 'bg-red-100/85 font-bold text-red-900';
  if (tone === 'green') return 'bg-emerald-100/85 font-bold text-emerald-900';
  return '';
}

interface ReferenceBlockViewProps {
  block: ReferenceBlock;
}

export function ReferenceBlockView({ block }: ReferenceBlockViewProps) {
  if (block.type === 'text') {
    return (
      <div className="space-y-1.5 rounded border border-[#1b1a17]/25 bg-white/70 p-3">
        {block.title && (
          <h3 className="font-display text-sm font-bold uppercase text-[#1e4e5f]">
            {block.title}
          </h3>
        )}
        {block.body && <FormattedBody text={block.body} className="text-[#1b1a17]" />}
      </div>
    );
  }

  if (block.type === 'callout') {
    const styles = calloutClasses(block.tone);
    return (
      <div className={`space-y-1.5 rounded border p-2.5 ${styles.box}`}>
        {block.title && (
          <h3 className={`font-display text-xs font-bold uppercase ${styles.heading}`}>
            {block.title}
          </h3>
        )}
        {block.body && <FormattedBody text={block.body} />}
      </div>
    );
  }

  if (block.type === 'cards') {
    return (
      <div>
        {block.title && (
          <h3 className="mb-1.5 font-display text-sm font-bold uppercase text-[#1e4e5f]">
            {block.title}
          </h3>
        )}
        {block.layout === 'compact' ? (
          <div className="space-y-1">
            {block.items.map((item) => (
              <div
                key={item.id}
                className={`flex items-center justify-between gap-2 rounded border px-2.5 py-1.5 ${cardToneClass(item.tone)}`}
              >
                <span className="font-semibold">{item.title}</span>
                {item.badge && (
                  <span className="text-right text-[#1e4e5f]">{item.badge}</span>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-1.5">
            {block.items.map((item) => (
              <div
                key={item.id}
                className={`rounded border p-2 ${cardToneClass(item.tone)}`}
              >
                <span className="font-bold">{item.title}</span>
                {item.badge && (
                  <span className="ml-1.5 text-[10px] uppercase opacity-60">
                    ({item.badge})
                  </span>
                )}
                {item.description && (
                  <p className="mt-0.5 whitespace-pre-line text-[#1b1a17]/80">
                    <FormattedText text={item.description} />
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Table block
  const colCount = block.headers.length;
  const isCompactTable = colCount >= 4;

  const colMaxLengths = block.headers.map((_, colIdx) =>
    block.rows.reduce((max, row) => Math.max(max, (row.cells[colIdx] ?? '').trim().length), 0),
  );
  const isShortCol = (colIdx: number) =>
    colMaxLengths[colIdx] > 0 && colMaxLengths[colIdx] <= 6;
  const isCompactValueCol = (colIdx: number) =>
    colCount === 2 &&
    colIdx === 1 &&
    !isShortCol(0) &&
    colMaxLengths[1] > 0 &&
    colMaxLengths[1] <= 22;

  return (
    <div>
      {block.title && (
        <h3 className="mb-1.5 font-display text-sm font-bold uppercase text-[#1e4e5f]">
          {block.title}
        </h3>
      )}
      <div className="overflow-x-auto">
        <table
          className={`w-full border-collapse border border-[#1b1a17]/30 ${
            isCompactTable ? 'text-[11px]' : 'text-xs'
          }`}
        >
          <thead>
            <tr className="bg-[#1e2629] text-[#faf7f0]">
              {block.headers.map((header, idx) => {
                const centered = isShortCol(idx) || isCompactValueCol(idx);
                return (
                  <th
                    key={`${block.id}-h-${idx}`}
                    className={`border border-[#1b1a17]/30 ${
                      isCompactTable ? 'px-1.5 py-1.5' : 'px-2.5 py-1.5'
                    } ${centered ? 'text-center' : 'text-left'}`}
                  >
                    {header}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {block.rows.map((row) => (
              <tr key={row.id} className="odd:bg-white/60">
                {block.headers.map((_, colIdx) => {
                  const cell = row.cells[colIdx] ?? '';
                  const cellTone = row.cellTones?.[colIdx];
                  const shortCol = isShortCol(colIdx);
                  const compactVal = isCompactValueCol(colIdx);

                  const alignmentAndWeight =
                    shortCol && !isCompactTable
                      ? 'whitespace-nowrap text-center font-bold'
                      : shortCol
                        ? 'whitespace-nowrap text-center'
                        : compactVal
                          ? 'text-center font-bold'
                          : 'text-left leading-snug';

                  return (
                    <td
                      key={`${row.id}-c-${colIdx}`}
                      className={`border border-[#1b1a17]/20 ${
                        isCompactTable ? 'px-1.5 py-1.5' : 'px-2.5 py-1.5'
                      } ${alignmentAndWeight} ${cellToneClass(cellTone)}`}
                    >
                      <FormattedText text={cell} />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
