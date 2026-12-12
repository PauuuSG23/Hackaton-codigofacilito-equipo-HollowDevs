import { Compass, Home } from 'lucide-react';
import { ButtonLink, EmptyState } from '../components/ui';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export function NotFoundPage() {
  useDocumentTitle('Página no encontrada');
  return (
    <div className="py-10">
      <h1 className="sr-only">Página no encontrada</h1>
      <EmptyState icon={Compass} title="No encontramos esta página" action={<ButtonLink to="/" icon={Home}>Volver al inicio</ButtonLink>}>
        Es posible que la dirección esté mal escrita. No te preocupes, puedes volver al inicio.
      </EmptyState>
    </div>
  );
}
