const LOCALE = 'es-CO';

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export const formatTime = (iso: string): string =>
  new Date(iso).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit', hour12: false });

export const formatTime12 = (iso: string): string =>
  new Date(iso).toLocaleTimeString(LOCALE, { hour: 'numeric', minute: '2-digit', hour12: true });

/** «Hoy, 10:24 a. m.», «Ayer, 4:36 p. m.» o «lun, 20 ene, 3:05 p. m.» */
export const formatRelative = (iso: string): string => {
  const d = new Date(iso);
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (sameDay(d, now)) return `Hoy, ${formatTime12(iso)}`;
  if (sameDay(d, yesterday)) return `Ayer, ${formatTime12(iso)}`;
  const day = d.toLocaleDateString(LOCALE, { weekday: 'short', day: 'numeric', month: 'short' });
  return `${day.charAt(0).toUpperCase()}${day.slice(1)}, ${formatTime12(iso)}`;
};

export const formatDate = (iso: string): string =>
  new Date(iso).toLocaleDateString(LOCALE, { day: 'numeric', month: 'short', year: 'numeric' });

export const formatLongDate = (iso: string): string =>
  new Date(iso).toLocaleDateString(LOCALE, { day: 'numeric', month: 'long', year: 'numeric' });

export const formatDateTime = (iso: string): string =>
  new Date(iso).toLocaleString(LOCALE, { dateStyle: 'medium', timeStyle: 'short' });

export const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export const isToday = (iso: string) => sameDay(new Date(iso), new Date());

export const daysAgo = (iso: string) => (Date.now() - new Date(iso).getTime()) / 86_400_000;

export const minutesBetween = (a: string, b: string) =>
  Math.max(1, Math.round(Math.abs(new Date(b).getTime() - new Date(a).getTime()) / 60_000));

/** Convierte el formato ligero de los mensajes en texto plano (para voz o descargas). */
export const toPlainText = (text: string): string =>
  text
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/\[(.+?)\]\((.+?)\)/g, '$1')
    .replace(/^\s*[-•]\s+/gm, '')
    .trim();
