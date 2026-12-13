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

const orderedLine = (line: string) => {
  const match = line.match(/^(\s*)(\d+)[.)]\s+(.*)$/);
  return match ? { indent: match[1].length, number: Number(match[2]), text: match[3] } : null;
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

const safeExternalUrl = (href: string): boolean => {
  try {
    const url = new URL(href);
    return /^https?:\/\//i.test(href) &&
      (url.protocol === 'https:' || url.protocol === 'http:') &&
      !url.username && !url.password;
  } catch {
    return false;
  }
};

const externalLink = (href: string, label: ReactNode, key: string) => (
  <a key={key} href={href} target="_blank" rel="noopener noreferrer" className="inline font-semibold text-accent underline underline-offset-2 break-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
    {label}{' '}
    <ExternalLink className="inline h-3.5 w-3.5" aria-hidden />
    <span className="sr-only">(se abre en una pestaña nueva)</span>
  </a>
);

const plainLinks = (text: string, keyBase: string): ReactNode[] => {
  const out: ReactNode[] = [];
  const pattern = /https?:\/\/[^\s<>"'`*“”‘’]+/gi;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text))) {
    if (match.index > last) out.push(text.slice(last, match.index));
    let href = match[0].replace(/[.,;:!?…]+$/u, '');
    for (const [open, close] of [['(', ')'], ['[', ']'], ['{', '}']]) {
      while (href.endsWith(close) && href.split(close).length > href.split(open).length) {
        href = href.slice(0, -1);
      }
    }
    if (safeExternalUrl(href)) {
      out.push(externalLink(href, href, `${keyBase}-url${match.index}`));
      out.push(match[0].slice(href.length));
    } else {
      out.push(match[0]);
    }
    last = match.index + match[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
};

const inline = (text: string, keyBase: string): ReactNode[] => {
  const out: ReactNode[] = [];
  const re = /(\*\*(.+?)\*\*)|(\[(.+?)\]\((.+?)\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(...plainLinks(text.slice(last, m.index), `${keyBase}-plain${i}`));
    if (m[2]) out.push(<strong key={`${keyBase}-b${i}`} className="font-bold text-ink">{inline(m[2], `${keyBase}-bold${i}`)}</strong>);
    else if (m[4] && m[5]) {
      const href = m[5];
      const internal = /^\/(?![\/\\])/.test(href) && !/[\\\r\n\t]/.test(href);
      out.push(
        internal ? (
          <Link key={`${keyBase}-l${i}`} to={href} className="font-semibold text-accent underline underline-offset-2">
            {m[4]}
          </Link>
        ) : safeExternalUrl(href) ? externalLink(href, m[4], `${keyBase}-l${i}`) : m[4],
      );
    }
    last = m.index + m[0].length;
    i++;
  }
  if (last < text.length) out.push(...plainLinks(text.slice(last), `${keyBase}-tail`));
  return out;
};

export function RichText({ text, className }: { text: string; className?: string }) {
  const lines = text.split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const heading = line.match(/^\s*#{1,6}\s+(.+)$/);
    if (heading) {
      blocks.push(<h3 key={`heading${i}`} className="mt-4 mb-2 text-lg font-bold text-ink">{inline(heading[1], `heading${i}`)}</h3>);
      i++;
      continue;
    }
    if (/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(line)) {
      blocks.push(<hr key={`hr${i}`} className="my-3 border-current opacity-20" />);
      i++;
      continue;
    }
    const first = orderedLine(line);
    if (first) {
      const start = i;
      const items: { number: number; text: string; children: ReactNode[] }[] = [];
      while (i < lines.length) {
        const current = orderedLine(lines[i]);
        if (!current || current.indent !== first.indent) break;
        const item = { number: current.number, text: normalizeOrderedItem(current.text), children: [] as ReactNode[] };
        items.push(item);
        i++;
        while (i < lines.length) {
          if (!lines[i].trim()) { i++; continue; }
          const indent = lines[i].match(/^\s*/)?.[0].length ?? 0;
          if (indent <= first.indent) break;
          const bullet = lines[i].match(/^\s*[-*•]\s+(.+)$/);
          if (bullet) {
            const key = i;
            const bullets: ReactNode[] = [];
            while (i < lines.length) {
              const nested = lines[i].match(/^(\s*)[-*•]\s+(.+)$/);
              if (!nested || nested[1].length <= first.indent) break;
              bullets.push(<li key={i}>{inline(nested[2], `nested${i}`)}</li>);
              i++;
            }
            item.children.push(<ul key={`nested-list${key}`} className="my-1 list-disc space-y-1 pl-5">{bullets}</ul>);
          } else {
            item.children.push(<p key={`continuation${i}`}>{inline(lines[i].trim(), `continuation${i}`)}</p>);
            i++;
          }
        }
      }
      const procedural = isProceduralCardList(items.map((item) => item.text));
      // Markdown admite listas escritas como 1., 1., 1.; en ese caso se numeran secuencialmente.
      const automatic = items.every((item) => item.number === 1);
      blocks.push(
        <ol key={`ol${start}`} start={items[0].number} className={procedural ? 'my-1.5 space-y-1.5' : 'my-1.5 list-decimal space-y-1 pl-7'}>
          {items.map((item, k) => {
            const number = automatic ? k + 1 : item.number;
            return (
              <li key={k} value={number} className={procedural ? 'flex gap-2.5' : undefined}>
                {procedural && (
                  <>
                    <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-grad-primary text-xs font-bold text-primary-fg" aria-hidden>{number}</span>
                    <span className="sr-only">Paso {number}: </span>
                  </>
                )}
                <div className="min-w-0 break-words">
                  <div>{inline(item.text, `ol${start}-${k}`)}</div>
                  {item.children}
                </div>
              </li>
            );
          })}
        </ol>,
      );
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
