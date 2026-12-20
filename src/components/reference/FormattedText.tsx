import { Fragment, type ReactNode } from 'react';

export type InlineToken =
  | { type: 'text'; value: string }
  | { type: 'bold'; children: InlineToken[] }
  | { type: 'italic'; children: InlineToken[] }
  | { type: 'underline'; children: InlineToken[] };

const INLINE_PATTERN = '(\\*\\*([\\s\\S]+?)\\*\\*|__([\\s\\S]+?)__|\\*([^*\\n]+?)\\*)';

export function parseInlineFormatting(input: string, depth = 0): InlineToken[] {
  if (!input) return [];
  if (depth > 3) return [{ type: 'text', value: input }];

  const regex = new RegExp(INLINE_PATTERN, 'g');
  const tokens: InlineToken[] = [];
  let lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = regex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: input.slice(lastIndex, match.index) });
    }

    if (match[2] !== undefined) {
      tokens.push({
        type: 'bold',
        children: parseInlineFormatting(match[2], depth + 1),
      });
    } else if (match[3] !== undefined) {
      tokens.push({
        type: 'underline',
        children: parseInlineFormatting(match[3], depth + 1),
      });
    } else if (match[4] !== undefined) {
      tokens.push({
        type: 'italic',
        children: parseInlineFormatting(match[4], depth + 1),
      });
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < input.length) {
    tokens.push({ type: 'text', value: input.slice(lastIndex) });
  }

  return tokens;
}

function renderTokens(tokens: InlineToken[], keyPrefix: string): ReactNode[] {
  return tokens.map((token, idx) => {
    const key = `${keyPrefix}-${idx}`;
    switch (token.type) {
      case 'bold':
        return (
          <strong key={key} className="font-bold">
            {renderTokens(token.children, key)}
          </strong>
        );
      case 'italic':
        return (
          <em key={key} className="italic">
            {renderTokens(token.children, key)}
          </em>
        );
      case 'underline':
        return (
          <u key={key} className="underline underline-offset-2">
            {renderTokens(token.children, key)}
          </u>
        );
      case 'text':
      default:
        return <Fragment key={key}>{token.value}</Fragment>;
    }
  });
}

export function FormattedText({ text }: { text: string }) {
  const tokens = parseInlineFormatting(text);
  return <>{renderTokens(tokens, 'ft')}</>;
}

export type BodySegment =
  | { kind: 'paragraph'; lines: string[] }
  | { kind: 'list'; items: string[] };

const BULLET_LINE_RE = /^\s*(?:-|•)\s+(.*)$/;

export function parseFormattedBody(input: string): BodySegment[] {
  if (!input) return [];
  const rawLines = input.split(/\r?\n/);
  const segments: BodySegment[] = [];

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      // Blank line forces a new paragraph/list break
      const last = segments[segments.length - 1];
      if (last && last.kind === 'paragraph') {
        segments.push({ kind: 'paragraph', lines: [] });
      }
      continue;
    }

    const bulletMatch = BULLET_LINE_RE.exec(rawLine);
    if (bulletMatch) {
      const itemText = bulletMatch[1];
      const last = segments[segments.length - 1];
      if (last && last.kind === 'list') {
        last.items.push(itemText);
      } else {
        segments.push({ kind: 'list', items: [itemText] });
      }
    } else {
      const last = segments[segments.length - 1];
      if (last && last.kind === 'paragraph') {
        last.lines.push(rawLine);
      } else {
        segments.push({ kind: 'paragraph', lines: [rawLine] });
      }
    }
  }

  return segments.filter(
    (seg) => (seg.kind === 'list' ? seg.items.length > 0 : seg.lines.length > 0),
  );
}

export function FormattedBody({
  text,
  className = '',
}: {
  text: string;
  className?: string;
}) {
  const segments = parseFormattedBody(text);
  if (segments.length === 0) return null;

  return (
    <div className={`space-y-1.5 leading-relaxed ${className}`}>
      {segments.map((seg, idx) => {
        if (seg.kind === 'list') {
          return (
            <ul key={`seg-${idx}`} className="list-disc space-y-1 pl-4">
              {seg.items.map((item, itemIdx) => (
                <li key={`seg-${idx}-i-${itemIdx}`}>
                  <FormattedText text={item} />
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={`seg-${idx}`} className="whitespace-pre-line">
            <FormattedText text={seg.lines.join('\n')} />
          </p>
        );
      })}
    </div>
  );
}
