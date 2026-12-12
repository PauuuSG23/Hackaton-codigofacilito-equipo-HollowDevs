import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from '../components/layout/Sidebar';
import { TopBar } from '../components/layout/TopBar';
import { PoweredBy } from '../components/ui';
import { useAccessibility } from '../contexts/AccessibilityContext';
import { useSpeech } from '../hooks/useSpeech';

export function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const { settings } = useAccessibility();
  const { stop } = useSpeech();
  const first = useRef(true);

  // Al cambiar de página: volver arriba, mover el foco al contenido y detener la voz
  useEffect(() => {
    setMenuOpen(false);
    if (first.current) {
      first.current = false;
      return;
    }
    stop();
    window.scrollTo({ top: 0, behavior: settings.reduceMotion ? 'auto' : 'smooth' });
    mainRef.current?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  // Escape cierra el menú móvil
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false);
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  return (
    <div className="min-h-dvh bg-app">
      <a
        href="#contenido"
        className="sr-only-focusable fixed left-4 top-4 z-[100] rounded-xl bg-grad-primary px-5 py-3 font-semibold text-primary-fg shadow-button"
      >
        Saltar al contenido principal
      </a>

      {/* Barra lateral fija (escritorio) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[288px] border-r border-line lg:block xl:w-[304px]" aria-label="Menú lateral">
        <Sidebar />
      </aside>

      {/* Menú desplegable (móvil y tableta) */}
      <AnimatePresence>
        {menuOpen && (
          <div className="fixed inset-0 z-[60] lg:hidden">
            <motion.div
              className="absolute inset-0 bg-[#1E1B4B]/45"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMenuOpen(false)}
              aria-hidden
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Menú de navegación"
              className="absolute inset-y-0 left-0 w-[86%] max-w-[320px] shadow-2xl"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            >
              <Sidebar mobile onNavigate={() => setMenuOpen(false)} onClose={() => setMenuOpen(false)} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="lg:pl-[288px] xl:pl-[304px]">
        <div className="mx-auto flex min-h-dvh max-w-content flex-col px-4 sm:px-6 lg:px-8 xl:px-10">
          <TopBar onOpenMenu={() => setMenuOpen(true)} />
          <main id="contenido" ref={mainRef} tabIndex={-1} className="flex-1 focus:outline-none">
            <motion.div
              key={location.pathname}
              initial={settings.reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
            >
              <Outlet />
            </motion.div>
          </main>
          <footer>
            <PoweredBy />
          </footer>
        </div>
      </div>
    </div>
  );
}
