import { Download, FileText, IdCard, Lock, MousePointer2, Search } from 'lucide-react';
import type { ReactNode } from 'react';
import type { TramiteStep } from '../../types';

const Target = ({ children }: { children: ReactNode }) => (
  <span className="relative inline-flex">
    <span className="rounded-lg bg-grad-primary px-3 py-1.5 text-sm font-bold text-primary-fg ring-4 ring-soft/60">{children}</span>
    <MousePointer2 className="absolute -bottom-4 -right-3 h-6 w-6 fill-white text-[#4C1D95] drop-shadow" aria-hidden />
  </span>
);

const Field = ({ label, active }: { label: string; active?: boolean }) => (
  <div className="space-y-1">
    <span className="block text-sm font-semibold text-ink">{label} *</span>
    <span className={`block h-6 rounded-md border bg-surface ${active ? 'border-primary ring-4 ring-soft/50' : 'border-line-strong'}`} />
  </div>
);

/** Pantalla de referencia ilustrativa (no es una captura real del portal). */
export function MockScreen({ type, title }: { type: TramiteStep['mock']; title: string }) {
  let body: ReactNode;
  switch (type) {
    case 'prepare':
      body = (
        <div className="flex flex-col items-center justify-center gap-3 py-4 sm:flex-row sm:gap-6">
          <IdCard className="h-14 w-14 shrink-0 text-accent" strokeWidth={1.4} />
          <ul className="space-y-2 text-sm text-ink">
            <li>✓ Documento a la mano</li>
            <li>✓ Correo o teléfono</li>
            <li>✓ Conexión a internet</li>
          </ul>
        </div>
      );
      break;
    case 'portal':
      body = (
        <div className="space-y-3 py-2 text-center">
          <p className="text-base font-extrabold text-ink">Trámites en línea</p>
          <p className="text-sm text-muted">Realiza tus trámites de forma rápida y segura.</p>
          <div className="flex flex-wrap justify-center gap-3 pb-3">
            <Target>Iniciar trámite</Target>
            <span className="rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-sm font-semibold text-ink">Consultar estado</span>
          </div>
        </div>
      );
      break;
    case 'login':
      body = (
        <div className="mx-auto w-full max-w-[13rem] space-y-2 py-1">
          <Field label="Tipo de documento" />
          <Field label="Número de documento" active />
          <p className="flex items-center gap-1 text-sm text-muted">
            <Lock className="h-3 w-3" /> La contraseña solo se escribe en el portal oficial
          </p>
          <div className="pb-3 pt-1 text-center">
            <Target>Ingresar</Target>
          </div>
        </div>
      );
      break;
    case 'search':
      body = (
        <div className="space-y-2 py-1">
          <div className="flex items-center gap-2 rounded-lg border border-primary bg-surface px-2 py-1.5 ring-4 ring-soft/50">
            <Search className="h-4 w-4 text-muted" />
            <span className="text-sm text-ink">Escribe aquí lo que buscas…</span>
          </div>
          {['Opción recomendada', 'Otra opción', 'Otra opción'].map((o, i) => (
            <div key={i} className={`rounded-lg border px-2 py-1.5 text-sm ${i === 0 ? 'border-soft bg-lavender font-semibold text-accent' : 'border-line bg-surface text-muted'}`}>
              {o}
            </div>
          ))}
        </div>
      );
      break;
    case 'form':
      body = (
        <div className="grid grid-cols-1 gap-2 py-1 sm:grid-cols-2">
          <Field label="Nombres" />
          <Field label="Apellidos" />
          <Field label="Correo electrónico" active />
          <Field label="Teléfono" />
          <div className="sm:col-span-2 pb-3 pt-1 text-right">
            <Target>Siguiente</Target>
          </div>
        </div>
      );
      break;
    case 'confirm':
      body = (
        <div className="space-y-2 py-1">
          <div className="rounded-lg border border-line bg-surface p-2 text-sm text-ink">
            <p className="font-bold text-ink">Resumen</p>
            <p>Revisa que tus datos estén correctos.</p>
          </div>
          <div className="pb-3 text-center">
            <Target>Confirmar</Target>
          </div>
        </div>
      );
      break;
    case 'download':
      body = (
        <div className="flex items-center justify-center gap-4 py-3">
          <FileText className="h-14 w-14 text-accent" strokeWidth={1.4} />
          <div className="space-y-2">
            <p className="text-sm font-semibold text-ink">certificado.pdf</p>
            <Target>
              <span className="inline-flex items-center gap-1">
                <Download className="h-3 w-3" /> Descargar
              </span>
            </Target>
          </div>
        </div>
      );
      break;
  }

  return (
    <figure className="overflow-hidden rounded-3xl border border-line bg-surface shadow-soft">
      <div className="flex items-center gap-1.5 bg-grad-primary px-3 py-2" aria-hidden>
        <span className="h-2.5 w-2.5 rounded-full bg-primary-fg/90" />
        <span className="h-2.5 w-2.5 rounded-full bg-primary-fg/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-primary-fg/50" />
        <span className="ml-2 flex-1 truncate rounded-md px-2 py-0.5 text-sm text-primary-fg">Ejemplo de portal</span>
      </div>
      <div className="bg-surface-muted px-4 pt-3 text-ink" aria-hidden>
        {body}
      </div>
      <figcaption className="border-t border-line px-4 py-2 text-sm text-muted">Imagen de referencia ilustrativa: {title}. La página real puede verse diferente.</figcaption>
    </figure>
  );
}
