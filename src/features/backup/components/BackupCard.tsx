import { AlertTriangle, DatabaseBackup, Download, Upload } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/toast/useToast';
import { useProfiles } from '@/features/profiles/useProfiles';
import { BackupValidationError, parseBackupText } from '../backupValidation';
import { downloadBackupFile, exportBackup, importBackup } from '../backupService';
import {
  MAX_BACKUP_FILE_BYTES,
  summarizeBackup,
  type HabitFlowBackup,
} from '../types';

function formatSize(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Tarjeta para exportar e importar una copia completa de los datos locales. */
export function BackupCard() {
  const { reload } = useProfiles();
  const { notify } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [pendingBackup, setPendingBackup] = useState<HabitFlowBackup | null>(null);
  const [issues, setIssues] = useState<string[]>([]);

  const handleExport = async () => {
    setExporting(true);
    setIssues([]);
    try {
      const backup = await exportBackup();
      downloadBackupFile(backup);
      const summary = summarizeBackup(backup);
      notify(
        `Copia exportada: ${summary.profiles} ${summary.profiles === 1 ? 'perfil' : 'perfiles'}, ${summary.habits} ${summary.habits === 1 ? 'hábito' : 'hábitos'} y ${summary.entries} ${summary.entries === 1 ? 'registro' : 'registros'}.`,
        { tone: 'success' },
      );
    } catch (cause) {
      const message =
        cause instanceof Error ? cause.message : 'No se pudo exportar la copia de seguridad.';
      setIssues([message]);
      notify(message, { tone: 'error' });
    } finally {
      setExporting(false);
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setIssues([]);
    if (file.size > MAX_BACKUP_FILE_BYTES) {
      const message = `El archivo es demasiado grande (máximo ${formatSize(MAX_BACKUP_FILE_BYTES)}).`;
      setIssues([message]);
      notify(message, { tone: 'error' });
      return;
    }

    try {
      const text = await file.text();
      const backup = parseBackupText(text);
      setPendingBackup(backup);
    } catch (cause) {
      const nextIssues =
        cause instanceof BackupValidationError
          ? cause.issues
          : [cause instanceof Error ? cause.message : 'No se pudo leer el archivo.'];
      setIssues(nextIssues);
      notify(nextIssues[0] ?? 'No se pudo leer el archivo.', { tone: 'error' });
    }
  };

  const handleConfirmImport = async () => {
    if (!pendingBackup) return;
    setImporting(true);
    try {
      const summary = await importBackup(pendingBackup);
      await reload();
      setPendingBackup(null);
      setIssues([]);
      notify(
        `Copia importada: ${summary.profiles} ${summary.profiles === 1 ? 'perfil' : 'perfiles'}, ${summary.habits} ${summary.habits === 1 ? 'hábito' : 'hábitos'} y ${summary.entries} ${summary.entries === 1 ? 'registro' : 'registros'}.`,
        { tone: 'success' },
      );
    } catch (cause) {
      const nextIssues =
        cause instanceof BackupValidationError
          ? cause.issues
          : [cause instanceof Error ? cause.message : 'No se pudo importar la copia de seguridad.'];
      setPendingBackup(null);
      setIssues(nextIssues);
      notify(nextIssues[0] ?? 'No se pudo importar la copia de seguridad.', { tone: 'error' });
    } finally {
      setImporting(false);
    }
  };

  const summary = pendingBackup ? summarizeBackup(pendingBackup) : null;

  return (
    <section
      aria-labelledby="backup-title"
      className="rounded-[28px] border border-line bg-surface p-6 shadow-card"
    >
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
          <DatabaseBackup aria-hidden="true" className="size-5" />
        </span>
        <div className="min-w-0">
          <h2 id="backup-title" className="text-base font-bold text-ink">
            Copia de seguridad
          </h2>
          <p className="text-xs leading-relaxed text-ink-muted">
            Exporta o restaura todos tus datos en un archivo JSON.
          </p>
        </div>
      </div>

      <p className="mt-4 text-sm leading-relaxed text-ink-soft">
        La copia incluye todos los perfiles, hábitos, registros, logros y recordatorios de este
        navegador. Puedes guardarla o importarla en otro dispositivo.
      </p>

      <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
        <Button
          variant="secondary"
          className="sm:flex-1"
          onClick={() => void handleExport()}
          loading={exporting}
          loadingLabel="Exportando…"
        >
          <Download aria-hidden="true" className="size-4" />
          Exportar copia
        </Button>
        <Button
          variant="secondary"
          className="sm:flex-1"
          onClick={() => fileInputRef.current?.click()}
          disabled={importing}
        >
          <Upload aria-hidden="true" className="size-4" />
          Importar copia
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          aria-label="Archivo de copia de seguridad"
          className="sr-only"
          onChange={(event) => void handleFileChange(event)}
        />
      </div>

      {issues.length > 0 ? (
        <div
          role="alert"
          className="mt-4 rounded-2xl bg-danger-soft px-4 py-3 text-xs leading-relaxed text-danger-strong"
        >
          <p className="flex items-start gap-2 font-semibold">
            <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            No se pudo usar el archivo
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-9">
            {issues.slice(0, 5).map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
            {issues.length > 5 ? (
              <li>y {issues.length - 5} problemas más.</li>
            ) : null}
          </ul>
        </div>
      ) : null}

      <p className="mt-4 text-xs leading-relaxed text-ink-muted">
        Importar una copia sustituye los datos actuales de este navegador. El archivo se valida
        antes de guardar nada.
      </p>

      <Modal
        open={pendingBackup !== null}
        onClose={() => {
          if (!importing) setPendingBackup(null);
        }}
        title="Importar copia de seguridad"
        description="Revisa el contenido antes de reemplazar los datos actuales."
        role="alertdialog"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setPendingBackup(null)}
              disabled={importing}
            >
              Cancelar
            </Button>
            <Button
              variant="danger"
              onClick={() => void handleConfirmImport()}
              loading={importing}
              loadingLabel="Importando…"
            >
              Importar y reemplazar
            </Button>
          </>
        }
      >
        {summary && pendingBackup ? (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-ink-soft">
              Archivo exportado el{' '}
              <span className="font-semibold text-ink">
                {new Date(pendingBackup.exportedAt).toLocaleString('es-ES')}
              </span>
              .
            </p>
            <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
              {[
                { label: 'Perfiles', value: summary.profiles },
                { label: 'Hábitos', value: summary.habits },
                { label: 'Registros', value: summary.entries },
                { label: 'Logros', value: summary.achievements },
                { label: 'Recordatorios', value: summary.reminders },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl bg-surface-muted px-3 py-2.5 text-center ring-1 ring-line"
                >
                  <dt className="text-[10px] font-bold uppercase tracking-wide text-ink-faint">
                    {item.label}
                  </dt>
                  <dd className="mt-0.5 text-lg font-extrabold text-ink">{item.value}</dd>
                </div>
              ))}
            </dl>
            <p className="flex items-start gap-2.5 rounded-2xl bg-danger-soft px-4 py-3 text-xs leading-relaxed text-danger-strong">
              <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              Se borrarán los datos actuales de este navegador y se sustituirán por los de la
              copia. Esta acción no se puede deshacer.
            </p>
          </div>
        ) : null}
      </Modal>
    </section>
  );
}
