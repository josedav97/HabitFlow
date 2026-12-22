import { AlertTriangle, BellOff, BellRing, CheckCircle2, Clock } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/toast/useToast';
import { cn } from '@/core/utils/cn';
import type { NotificationPermissionState } from '../notificationService';
import { isValidReminderTime } from '../reminderLogic';
import { useReminders } from '../useReminders';
import type { ReminderSettings } from '../types';

const PERMISSION_COPY: Record<NotificationPermissionState, string> = {
  granted: 'Notificaciones permitidas en este dispositivo.',
  denied:
    'Las notificaciones están bloqueadas en este navegador. Actívalas desde los ajustes del sitio.',
  unsupported: 'Este navegador no admite notificaciones del sistema.',
  default: 'Al activar el recordatorio te pediremos permiso para mostrar notificaciones.',
};

function ReminderSettingsForm({ settings }: { settings: ReminderSettings }) {
  const { permission, saveSettings, requestPermission } = useReminders();
  const { notify } = useToast();
  const [time, setTime] = useState(settings.time);
  const [busy, setBusy] = useState(false);
  const [savingTime, setSavingTime] = useState(false);

  const enabled = settings.enabled;
  const permissionProblem = enabled && permission !== 'granted';
  const timeChanged = time !== settings.time;

  const handleToggle = async () => {
    setBusy(true);
    try {
      if (enabled) {
        const saved = await saveSettings({
          enabled: false,
          time: isValidReminderTime(time) ? time : settings.time,
        });
        setTime(saved.time);
        notify('Recordatorio diario desactivado.', { tone: 'info' });
        return;
      }

      if (!isValidReminderTime(time)) {
        notify('Elige una hora válida para el recordatorio.', { tone: 'error' });
        return;
      }

      let currentPermission = permission;
      if (currentPermission === 'unsupported') {
        notify('Este navegador no admite notificaciones del sistema.', { tone: 'error' });
        return;
      }
      if (currentPermission === 'denied') {
        notify(
          'Las notificaciones están bloqueadas en este navegador. Actívalas desde los ajustes del sitio.',
          { tone: 'error' },
        );
        return;
      }
      if (currentPermission !== 'granted') {
        currentPermission = await requestPermission();
      }
      if (currentPermission !== 'granted') {
        notify(
          currentPermission === 'unsupported'
            ? 'Este navegador no admite notificaciones del sistema.'
            : currentPermission === 'denied'
              ? 'Las notificaciones están bloqueadas en este navegador. Actívalas desde los ajustes del sitio.'
              : 'Sin permiso de notificaciones no se puede activar el recordatorio.',
          { tone: 'error' },
        );
        return;
      }

      const saved = await saveSettings({ enabled: true, time });
      setTime(saved.time);
      notify(`Recordatorio diario activado a las ${saved.time}.`, { tone: 'success' });
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'No se pudo guardar el recordatorio.', {
        tone: 'error',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveTime = async () => {
    if (!isValidReminderTime(time)) {
      notify('Elige una hora válida para el recordatorio.', { tone: 'error' });
      return;
    }
    setSavingTime(true);
    try {
      const saved = await saveSettings({ enabled: settings.enabled, time });
      setTime(saved.time);
      notify('Hora del recordatorio actualizada.', { tone: 'success' });
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : 'No se pudo guardar la hora.', {
        tone: 'error',
      });
    } finally {
      setSavingTime(false);
    }
  };

  return (
    <>
      <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl bg-surface-muted px-4 py-3 ring-1 ring-line">
        <div className="min-w-0">
          <p id="reminder-toggle-label" className="text-sm font-semibold text-ink">
            Activar recordatorio
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
            {enabled ? `Activo cada día a las ${settings.time}.` : 'Desactivado.'}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-labelledby="reminder-toggle-label"
          disabled={busy}
          onClick={() => void handleToggle()}
          className={cn(
            'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-55',
            enabled ? 'bg-accent' : 'bg-line-strong',
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              'inline-block size-5 rounded-full bg-white shadow-sm transition-transform duration-200',
              enabled ? 'translate-x-6' : 'translate-x-1',
            )}
          />
        </button>
      </div>

      <div className="mt-4">
        <label
          htmlFor="reminder-time"
          className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-ink-faint"
        >
          <Clock aria-hidden="true" className="size-3.5" />
          Hora del recordatorio
        </label>
        <div className="mt-2 flex items-center gap-2">
          <Input
            id="reminder-time"
            type="time"
            value={time}
            onChange={(event) => setTime(event.target.value)}
            className="h-11 min-w-0 flex-1"
          />
          <Button
            variant="secondary"
            onClick={() => void handleSaveTime()}
            loading={savingTime}
            disabled={!timeChanged || !isValidReminderTime(time)}
          >
            Guardar hora
          </Button>
        </div>
      </div>

      <p
        className={cn(
          'mt-4 flex items-start gap-2.5 rounded-2xl px-4 py-3 text-xs leading-relaxed',
          permission === 'granted'
            ? 'bg-success-soft text-success-strong'
            : permission === 'denied' || permission === 'unsupported'
              ? 'bg-danger-soft text-danger-strong'
              : 'bg-accent-soft text-accent-strong',
        )}
      >
        {permission === 'granted' ? (
          <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        ) : permission === 'denied' || permission === 'unsupported' ? (
          <BellOff aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        ) : (
          <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        )}
        <span>{PERMISSION_COPY[permission]}</span>
      </p>

      {permissionProblem ? (
        <p
          role="alert"
          className="mt-3 flex items-start gap-2.5 rounded-2xl bg-danger-soft px-4 py-3 text-xs leading-relaxed text-danger-strong"
        >
          <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          El recordatorio está activado, pero las notificaciones no tienen permiso. No se enviará
          ningún aviso hasta que lo concedas.
        </p>
      ) : null}

      <p className="mt-4 text-xs leading-relaxed text-ink-muted">
        El aviso se muestra como una notificación del sistema mientras HabitFlow esté abierta y
        solo una vez al día. Si ya completaste todos los hábitos, no se envía.
      </p>
    </>
  );
}

/** Tarjeta para configurar el recordatorio diario real del perfil activo. */
export function ReminderCard() {
  const { settings, status, error, reload } = useReminders();

  return (
    <section
      aria-labelledby="reminder-title"
      className="flex flex-col rounded-[28px] border border-line bg-surface p-6 shadow-card"
    >
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
          <BellRing aria-hidden="true" className="size-5" />
        </span>
        <div className="min-w-0">
          <h2 id="reminder-title" className="text-base font-bold text-ink">
            Recordatorio diario
          </h2>
          <p className="text-xs leading-relaxed text-ink-muted">
            Un aviso si aún te quedan hábitos pendientes.
          </p>
        </div>
      </div>

      {status === 'loading' ? (
        <p className="mt-5 text-sm font-medium text-ink-muted">Cargando ajustes…</p>
      ) : status === 'error' || !settings ? (
        <>
          <p role="alert" className="mt-4 text-sm leading-relaxed text-danger">
            {error ?? 'No se pudieron cargar los ajustes del recordatorio.'}
          </p>
          <Button variant="secondary" className="mt-4 w-full" onClick={reload}>
            Reintentar
          </Button>
        </>
      ) : (
        <ReminderSettingsForm
          key={`${settings.profileId}:${settings.time}`}
          settings={settings}
        />
      )}
    </section>
  );
}
