import { ExternalLink } from 'lucide-react';
import { Fragment, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '../../utils/cn';

/**
 * Renderiza el formato ligero de las respuestas del asistente SIN usar innerHTML:
 *   1. listas numeradas   - viñetas   **negrita**   [enlace](url)
 */
export const normalizeOrderedItem = (item: string): string =>
  item
    .replace(/^\s*\*\*Paso\s+\d+\s*(?:[:.\-–—])?\*\*\s*/i, '')
    .replace(/^\s*Paso\s+\d+\s*(?:[:.\-–—])?\s*/i, '')
    .replace(/^\s*\*\*Paso\s+\d+\s*(?:[:.\-–—])?\*\*\s*/i, '')
    .replace(/^\s*\*\*([^*]+)\*\*\s*:\s*/i, '$1: ')
    .replace(/^\s*\*\*([^*:]+):\*\*\s*/i, '$1: ')
    .replace(/^\s*\d+\s*(?:[:.\-–—])\s*/, '')
    .trim();

const orderedLine = (line: string): string | null => {
  const match = line.match(/^\s*(\d+)[.)]\s+(.*)$/);
  return match ? match[2] : null;
};

const isProceduralCardList = (items: string[]): boolean => {
  if (items.length < 2) return false;
  const text = items.join(' ').toLocaleLowerCase();
  if (items.every((item) => /^[\p{L}\p{N}_.-]+$/u.test(item.trim()))) return false;
  if (/\bpaso\s+\d+\b/i.test(text)) return true;
  if (/^(abre|consulta|selecciona|inscríbete|inscribete|verifica|confirma|completa|busca|elige|solicita|visita|entra|escoge)/i.test(text)) return true;
  return items.every((item) =>
    /^(abre|consult[a-z]*|seleccion[a-z]*|inscrib[a-z]*|verific[a-z]*|confirma|complet[a-z]*|busca|elige|solicita|visita|entra|escoge)/i.test(item),
  );
};

export const parseOrderedItems = (lines: string[]): string[] =>
  lines
    .filter((line) => /^\s*\d+\.\s+/.test(line))
    .map((line) => normalizeOrderedItem(line.replace(/^\s*\d+\.\s+/, '')));

const inline = (text: string, keyBase: string): ReactNode[] => {
  const out: ReactNode[] = [];
  const re = /(\*\*(.+?)\*\*)|(\[(.+?)\]\((.+?)\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[2]) out.push(<strong key={`${keyBase}-b${i}`} className="font-bold text-ink">{m[2]}</strong>);
    else if (m[4] && m[5]) {
      const href = m[5];
      const internal = href.startsWith('/');
      const safe = internal || /^https?:\/\//i.test(href);
      out.push(
        !safe ? (
          m[4]
        ) : internal ? (
          <Link key={`${keyBase}-l${i}`} to={href} className="font-semibold text-accent underline underline-offset-2">
            {m[4]}
          </Link>
        ) : (
          <a key={`${keyBase}-l${i}`} href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-accent underline underline-offset-2">
            {m[4]}
            <ExternalLink className="h-3.5 w-3.5" aria-hidden />
            <span className="sr-only">(se abre en una pestaña nueva)</span>
          </a>
        ),
      );
    }
    last = m.index + m[0].length;
    i++;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
};

export function RichText({ text, className }: { text: string; className?: string }) {
  const lines = text.split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (orderedLine(line) !== null) {
      const items: string[] = [];
      while (i < lines.length) {
        const current = orderedLine(lines[i]);
        if (current !== null) {
          items.push(normalizeOrderedItem(current));
          i++;
          while (i < lines.length && !lines[i].trim()) i++;
          continue;
        }
        if (i < lines.length && lines[i].trim() && !orderedLine(lines[i])) break;
        i++;
      }
      const procedural = isProceduralCardList(items);
      if (procedural) {
        blocks.push(
          <ol key={`ol${i}`} className="my-1.5 space-y-1.5">
            {items.map((it, k) => (
              <li key={k} className="flex gap-2.5">
                <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-grad-primary text-xs font-bold text-primary-fg" aria-hidden>
                  {k + 1}
                </span>
                <span className="sr-only">Paso {k + 1}: </span>
                <span>{inline(it, `ol${i}-${k}`)}</span>
              </li>
            ))}
          </ol>,
        );
      } else {
        blocks.push(
          <ol key={`ol${i}`} className="my-1.5 list-decimal space-y-1 pl-7">
            {items.map((it, k) => (
              <li key={k}>{inline(it, `ol${i}-${k}`)}</li>
            ))}
          </ol>,
        );
      }
      continue;
    }
    if (/^\s*[-•]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-•]\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*[-•]\s+/, ''));
      blocks.push(
        <ul key={`ul${i}`} className="my-1.5 space-y-1">
          {items.map((it, k) => (
            <li key={k} className="flex gap-2.5">
              <span className="mt-[0.6em] h-2 w-2 shrink-0 rounded-full bg-soft" aria-hidden />
              <span>{inline(it, `ul${i}-${k}`)}</span>
            </li>
          ))}
        </ul>,
      );
      continue;
    }
    if (line.trim()) blocks.push(<p key={`p${i}`}>{inline(line, `p${i}`)}</p>);
    i++;
  }
  return <div className={cn('space-y-1', className)}>{blocks.map((b, k) => <Fragment key={k}>{b}</Fragment>)}</div>;
}
