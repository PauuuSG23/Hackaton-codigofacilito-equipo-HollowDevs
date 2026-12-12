import { motion } from 'framer-motion';
import { AlertCircle, ArrowRight, ExternalLink, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ChatMessage } from '../../types';
import { cn } from '../../utils/cn';
import { formatRelative, formatTime } from '../../utils/format';
import { LogoMark } from '../ui/Brand';
import { RichText } from '../ui/RichText';
import { SpeakButton } from '../ui/SpeakButton';

export function AssistantAvatar() {
  return (
    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-lavender shadow-soft" aria-hidden>
      <LogoMark className="h-7 w-7" />
    </span>
  );
}

export function MessageBubble({ message }: { message: ChatMessage }) {
  const mine = message.role === 'user';
  return (
    <motion.li
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={cn('flex items-start gap-3', mine && 'flex-row-reverse')}
    >
      {mine ? (
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-lavender text-accent shadow-soft" aria-hidden>
          <UserRound className="h-6 w-6" />
        </span>
      ) : (
        <AssistantAvatar />
      )}
      <div className={cn('flex max-w-[min(640px,85%)] flex-col', mine && 'items-end')}>
        <span className="sr-only">{mine ? 'Tú dijiste' : 'IncluIA respondió'}:</span>
        <div
          className={cn(
            'relative rounded-3xl px-5 py-3.5 text-[1.05rem] leading-relaxed shadow-soft',
            mine ? 'rounded-tr-lg bg-lavender text-ink' : 'rounded-tl-lg border border-line bg-lavender-light text-ink',
            message.error && 'border-danger/40 bg-danger-bg',
          )}
        >
          {message.image && (
            <figure className="mb-2">
              {message.image.thumb ? <img src={message.image.thumb} alt={`Imagen adjunta: ${message.image.name}`} className="max-h-48 rounded-xl border border-line" /> : null}
              <figcaption className="mt-1 text-xs text-muted">{message.image.name}</figcaption>
            </figure>
          )}
          {message.error && <AlertCircle className="mb-1 h-5 w-5 text-danger" aria-hidden />}
          <RichText text={message.content} />
          <div className="mt-1 flex items-center justify-end gap-2">
            {message.demo && (
              <span className="rounded-full bg-warning-bg px-2 py-0.5 text-[0.7rem] font-semibold text-warning">Respuesta de demostración</span>
            )}
            <time dateTime={message.createdAt} title={formatRelative(message.createdAt)} className="text-xs text-muted">
              {formatTime(message.createdAt)}
            </time>
          </div>
        </div>

        {!mine && (message.actions?.length || !message.error) ? (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {!message.error && <SpeakButton text={message.content} speechKey={`msg-${message.id}`} iconOnly />}
            {message.actions?.map((a) =>
              a.to.startsWith('/') ? (
                <Link key={a.to + a.label} to={a.to} className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-line-strong bg-surface px-4 text-sm font-semibold text-accent shadow-soft hover:border-primary hover:bg-lavender-light">
                  {a.label}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              ) : (
                <a key={a.to} href={a.to} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-line-strong bg-surface px-4 text-sm font-semibold text-accent shadow-soft hover:border-primary">
                  {a.label}
                  <ExternalLink className="h-4 w-4" aria-hidden />
                </a>
              ),
            )}
          </div>
        ) : null}
      </div>
    </motion.li>
  );
}

export function TypingIndicator() {
  return (
    <li className="flex items-start gap-3" role="status" aria-label="El asistente está escribiendo">
      <AssistantAvatar />
      <div className="flex items-center gap-1.5 rounded-3xl rounded-tl-lg border border-line bg-lavender-light px-5 py-4 shadow-soft">
        <span className="typing-dot h-2.5 w-2.5 rounded-full bg-primary" />
        <span className="typing-dot h-2.5 w-2.5 rounded-full bg-primary [animation-delay:150ms]" />
        <span className="typing-dot h-2.5 w-2.5 rounded-full bg-primary [animation-delay:300ms]" />
        <span className="ml-2 text-sm text-muted">Pensando…</span>
      </div>
    </li>
  );
}
