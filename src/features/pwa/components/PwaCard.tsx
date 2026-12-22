import { CheckCircle2, Download, Smartphone, WifiOff } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/toast/useToast';
import { cn } from '@/core/utils/cn';
import { useOfflineStatus, type OfflineStatus } from '../registerServiceWorker';
import { usePwaInstall } from '../pwaInstall';

const OFFLINE_COPY: Record<OfflineStatus, string> = {
  idle: 'El modo sin conexión se activa en la versión publicada o instalada de la app.',
  registering: 'Preparando el modo sin conexión…',
  ready: 'Lista para funcionar sin conexión.',
  unsupported: 'Este navegador no permite el modo sin conexión.',
  error: 'No se pudo preparar el modo sin conexión.',
};

/** Tarjeta del panel con el estado real de instalación y uso sin conexión. */
export function PwaCard() {
  const { canInstall, isStandalone, promptInstall } = usePwaInstall();
  const offlineStatus = useOfflineStatus();
  const { notify } = useToast();
  const [installing, setInstalling] = useState(false);

  const handleInstall = async () => {
    setInstalling(true);
    try {
      const outcome = await promptInstall();
      if (outcome === 'accepted') {
        notify('Instalación iniciada. Sigue las indicaciones del navegador.', { tone: 'info' });
      } else if (outcome === 'dismissed') {
        notify('Instalación cancelada. Puedes intentarlo de nuevo desde el menú del navegador.', {
          tone: 'info',
        });
      } else {
        notify('La instalación no está disponible en este momento.', { tone: 'info' });
      }
    } finally {
      setInstalling(false);
    }
  };

  const offlineReady = offlineStatus === 'ready';

  return (
    <section
      aria-labelledby="pwa-title"
      className="flex flex-col rounded-[28px] border border-line bg-surface p-6 shadow-card"
    >
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
          <Smartphone aria-hidden="true" className="size-5" />
        </span>
        <div>
          <h2 id="pwa-title" className="text-base font-bold text-ink">
            App instalable
          </h2>
          <p className="text-xs leading-relaxed text-ink-muted">
            Llévala en tu equipo o móvil y úsala también sin conexión.
          </p>
        </div>
      </div>

      <div className="mt-5 space-y-3">
        <div className="flex items-start gap-3 rounded-2xl bg-surface-muted px-4 py-3 ring-1 ring-line">
          <WifiOff
            aria-hidden="true"
            className={cn('mt-0.5 size-4 shrink-0', offlineReady ? 'text-success' : 'text-ink-faint')}
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-wide text-ink-faint">
              Sin conexión
            </p>
            <p className="mt-0.5 text-sm font-medium text-ink-soft" role="status">
              {OFFLINE_COPY[offlineStatus]}
            </p>
          </div>
        </div>

        {isStandalone ? (
          <p className="flex items-start gap-2.5 rounded-2xl bg-success-soft px-4 py-3 text-sm font-medium text-success-strong">
            <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            HabitFlow ya está instalada en este dispositivo.
          </p>
        ) : canInstall ? (
          <div>
            <Button className="w-full" onClick={() => void handleInstall()} loading={installing}>
              <Download aria-hidden="true" className="size-4" />
              Instalar app
            </Button>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              Se abrirá el aviso de instalación de tu navegador. Podrás abrir HabitFlow en su propia
              ventana.
            </p>
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-line-strong bg-surface-muted/60 px-4 py-3 text-xs leading-relaxed text-ink-muted">
            Para instalarla, abre el menú del navegador y elige «Instalar app» o «Añadir a la
            pantalla de inicio». En iPhone o iPad, usa Compartir → «Añadir a pantalla de inicio».
          </p>
        )}
      </div>
    </section>
  );
}
