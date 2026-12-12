import { MotionConfig } from 'framer-motion';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { AccessibilityProvider, useAccessibility } from './contexts/AccessibilityContext';
import { AppDataProvider } from './contexts/AppDataContext';
import { BackendProvider } from './contexts/BackendContext';
import { ToastProvider } from './contexts/ToastContext';
import { AppLayout } from './layouts/AppLayout';
import { AccessibilityPage } from './pages/AccessibilityPage';
import { AnalyzePage } from './pages/AnalyzePage';
import { AssistantPage } from './pages/AssistantPage';
import { HistoryPage } from './pages/HistoryPage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ReadPage } from './pages/ReadPage';
import { TramiteDetailPage } from './pages/TramiteDetailPage';
import { TramiteGuidePage } from './pages/TramiteGuidePage';
import { TramitesPage } from './pages/TramitesPage';

const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'asistente', element: <AssistantPage /> },
      { path: 'analizar', element: <AnalyzePage /> },
      { path: 'tramites', element: <TramitesPage /> },
      { path: 'tramites/:id', element: <TramiteDetailPage /> },
      { path: 'tramites/:id/continuar', element: <TramiteGuidePage /> },
      { path: 'historial', element: <HistoryPage /> },
      { path: 'leer', element: <ReadPage /> },
      { path: 'accesibilidad', element: <AccessibilityPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);

function Motion({ children }: { children: React.ReactNode }) {
  const { settings } = useAccessibility();
  return <MotionConfig reducedMotion={settings.reduceMotion ? 'always' : 'user'}>{children}</MotionConfig>;
}

export default function App() {
  return (
    <AccessibilityProvider>
      <Motion>
        <ToastProvider>
          <BackendProvider>
            <AppDataProvider>
              <RouterProvider router={router} />
            </AppDataProvider>
          </BackendProvider>
        </ToastProvider>
      </Motion>
    </AccessibilityProvider>
  );
}
