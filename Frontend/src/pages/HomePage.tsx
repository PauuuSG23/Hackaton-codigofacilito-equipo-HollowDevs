import { ArrowRight, Image, ListChecks, Sparkles, Volume2, type LucideIcon } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { ChatComposer } from '../components/chat/ChatComposer';
import { Accent, HeroBanner, LogoMark, Waves } from '../components/ui';
import { useAppData } from '../contexts/AppDataContext';
import { useChat } from '../hooks/useChat';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import type { PreparedImage } from '../utils/image';

const ACTIONS: { to: string; title: string; text: string; icon: LucideIcon }[] = [
  { to: '/analizar', title: 'Analizar una pantalla', text: 'Sube una captura y te explico qué hacer.', icon: Image },
  { to: '/tramites', title: 'Realizar un trámite', text: 'Te guío paso a paso hasta completarlo.', icon: ListChecks },
  { to: '/leer', title: 'Leer y comprender', text: 'Escucha textos e instrucciones en voz alta.', icon: Volume2 },
];

export function ActionCard({ to, title, text, icon: Icon }: (typeof ACTIONS)[number]) {
  return (
    <Link
      to={to}
      className="group flex items-center gap-4 rounded-3xl border border-line bg-surface p-4 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-soft hover:shadow-lg active:translate-y-0 sm:p-5"
    >
      <span className="grid h-[4.5rem] w-[4.5rem] shrink-0 place-items-center rounded-2xl bg-grad-primary text-primary-fg shadow-button" aria-hidden>
        <Icon className="h-9 w-9" strokeWidth={1.8} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[1.2rem] font-bold leading-tight text-ink">{title}</span>
        <span className="mt-1 block text-[0.98rem] leading-snug text-muted">{text}</span>
      </span>
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-lavender text-accent transition-transform group-hover:translate-x-0.5" aria-hidden>
        <ArrowRight className="h-5 w-5" />
      </span>
    </Link>
  );
}

export function HomePage() {
  useDocumentTitle('Inicio');
  const navigate = useNavigate();
  const { createConversation } = useAppData();
  const { send } = useChat();

  const startChat = (text: string, image?: PreparedImage) => {
    const id = createConversation();
    void send(id, text, image);
    navigate(`/asistente?c=${id}`);
  };

  return (
    <div className="space-y-7">
      <HeroBanner
        size="lg"
        badge={{ icon: Sparkles, label: 'Bienvenido a IncluIA' }}
        title={
          <>
            La tecnología, más fácil <br className="hidden sm:block" />
            <Accent>para todos.</Accent>
          </>
        }
        description="Te acompañamos paso a paso para que puedas realizar tus trámites, entender páginas web y completar formularios sin complicaciones."
      />

      <section aria-labelledby="ayuda-hoy">
        <h2 id="ayuda-hoy" className="mb-4 text-[1.65rem] font-extrabold sm:text-[1.85rem]">
          ¿En qué podemos ayudarte hoy?
        </h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {ACTIONS.map((a) => (
            <ActionCard key={a.to} {...a} />
          ))}
        </div>
      </section>

      <section aria-labelledby="asistente-home" className="relative overflow-hidden rounded-4xl border border-line bg-surface p-5 shadow-card sm:p-7">
        <Waves className="bottom-0 right-0 h-[85%] w-[45%] opacity-50" />
        <div className="relative">
          <div className="mb-5 flex items-start gap-4">
            <LogoMark className="h-11 w-11 shrink-0" />
            <div>
              <h2 id="asistente-home" className="text-[1.6rem] font-extrabold text-accent">
                Asistente inteligente
              </h2>
              <p className="text-lg text-ink/80">Cuéntame qué necesitas hacer o sube una captura de pantalla.</p>
            </div>
          </div>
          <ChatComposer onSend={startChat} />
        </div>
      </section>
    </div>
  );
}
