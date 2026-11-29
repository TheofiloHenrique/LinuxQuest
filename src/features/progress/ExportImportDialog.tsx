import { useEffect, useState, type ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertIcon, CheckIcon, CopyIcon, DownloadIcon, InfoIcon } from '@/components/Icons';
import { ResponsiveSheet } from '@/components/ResponsiveSheet';
import { decodeProgressCode, encodeProgressCode, parseProgressJson } from './codec';
import { useProgress } from './ProgressContext';
import { ProgressImportError, type ProgressData } from './types';

interface ExportImportDialogProps {
  open: boolean;
  initialTab: 'export' | 'import';
  onClose: () => void;
}

export function ExportImportDialog({ open, initialTab, onClose }: ExportImportDialogProps) {
  const { t } = useTranslation();
  const { progress, replaceProgress } = useProgress();

  const [tab, setTab] = useState<'export' | 'import'>(initialTab);
  const [exportCode, setExportCode] = useState('');
  const [copied, setCopied] = useState(false);

  const [importText, setImportText] = useState('');
  const [pendingData, setPendingData] = useState<ProgressData | null>(null);
  const [restored, setRestored] = useState(false);
  const [errorKey, setErrorKey] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setErrorKey(null);
      setPendingData(null);
      setRestored(false);
    }
  }, [initialTab, open]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    void encodeProgressCode(progress).then((code) => {
      if (active) setExportCode(code);
    });
    return () => {
      active = false;
    };
  }, [open, progress]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(exportCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in some contexts
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(progress, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'linux-quest-backup.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImportError = (err: unknown) => {
    if (err instanceof ProgressImportError) {
      if (err.code === 'incompatible_version') {
        setErrorKey('exportImport.errorVersion');
        return;
      }
      if (err.code === 'checksum_mismatch') {
        setErrorKey('exportImport.errorChecksum');
        return;
      }
    }
    setErrorKey('exportImport.errorInvalid');
  };

  const handleContinueImport = async () => {
    setErrorKey(null);
    setRestored(false);
    try {
      const trimmed = importText.trim();
      const data = trimmed.startsWith('{')
        ? parseProgressJson(trimmed)
        : await decodeProgressCode(trimmed);
      setPendingData(data);
    } catch (err) {
      handleImportError(err);
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorKey(null);
    setRestored(false);
    try {
      const text = await file.text();
      const trimmed = text.trim();
      const data = trimmed.startsWith('{')
        ? parseProgressJson(trimmed)
        : await decodeProgressCode(trimmed);
      setPendingData(data);
    } catch (err) {
      handleImportError(err);
    }
  };

  const handleConfirmOverwrite = () => {
    if (!pendingData) return;
    replaceProgress(pendingData);
    setPendingData(null);
    setImportText('');
    setRestored(true);
  };

  return (
    <ResponsiveSheet
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title={t('exportImport.title')}
      closeLabel={t('exportImport.close')}
    >
      <div role="tablist" className="grid grid-cols-2 gap-sm">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'export'}
          onClick={() => {
            setTab('export');
            setErrorKey(null);
            setPendingData(null);
          }}
          className={`lq-pressable min-h-[44px] rounded-md border text-label-md font-semibold ${
            tab === 'export'
              ? 'border-info bg-surface-raised text-text'
              : 'border-border bg-background text-text-muted'
          }`}
        >
          {t('exportImport.tabExport')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'import'}
          onClick={() => {
            setTab('import');
            setErrorKey(null);
          }}
          className={`lq-pressable min-h-[44px] rounded-md border text-label-md font-semibold ${
            tab === 'import'
              ? 'border-info bg-surface-raised text-text'
              : 'border-border bg-background text-text-muted'
          }`}
        >
          {t('exportImport.tabImport')}
        </button>
      </div>

      {tab === 'export' && (
        <div className="mt-md flex flex-col gap-md">
          <div className="flex items-center gap-sm rounded-md bg-primary-container p-sm text-on-primary-container">
            <CheckIcon className="h-5 w-5 shrink-0" />
            <span className="text-label-md font-semibold">{t('exportImport.backupReady')}</span>
          </div>

          <div className="flex flex-col gap-xs">
            <label htmlFor="export-code-box" className="text-label-md text-text-muted">
              {t('exportImport.progressCode')}
            </label>
            <textarea
              id="export-code-box"
              readOnly
              rows={3}
              value={exportCode}
              className="w-full rounded-md border border-border bg-terminal-bg p-sm font-mono text-code text-terminal-text"
            />
          </div>

          <div className="flex flex-col gap-sm">
            <button
              type="button"
              onClick={handleCopy}
              className="lq-pressable inline-flex min-h-[48px] w-full items-center justify-center gap-sm rounded-md bg-primary px-md text-label-md font-semibold text-on-primary hover:bg-on-primary-container"
            >
              <CopyIcon className="h-4 w-4" />
              <span>{copied ? t('exportImport.copied') : t('exportImport.copyCode')}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadJson}
              className="lq-pressable inline-flex min-h-[44px] w-full items-center justify-center gap-sm rounded-md border border-border bg-surface-raised px-md text-label-md font-semibold text-text hover:bg-background"
            >
              <DownloadIcon className="h-4 w-4" />
              <span>{t('exportImport.downloadFile')}</span>
            </button>
          </div>
        </div>
      )}

      {tab === 'import' && (
        <div className="mt-md flex flex-col gap-md">
          {restored && (
            <div className="flex items-center gap-sm rounded-md bg-primary-container p-sm text-on-primary-container">
              <CheckIcon className="h-5 w-5 shrink-0" />
              <span className="text-label-md font-semibold">{t('exportImport.restored')}</span>
            </div>
          )}

          {errorKey && (
            <div
              role="alert"
              className="flex items-center gap-sm rounded-md border border-danger bg-background p-sm text-danger"
            >
              <AlertIcon className="h-5 w-5 shrink-0" />
              <span className="text-label-md font-semibold">{t(errorKey)}</span>
            </div>
          )}

          {pendingData ? (
            <div className="flex flex-col gap-md">
              <div className="flex items-start gap-sm rounded-md border border-border bg-background p-md">
                <InfoIcon className="mt-0.5 h-5 w-5 shrink-0 text-info" />
                <div>
                  <h3 className="text-label-md font-semibold text-text">
                    {t('exportImport.confirmTitle')}
                  </h3>
                  <p className="mt-xs text-body-md text-text-muted">
                    {t('exportImport.confirmBody', { xp: progress.xp })}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleConfirmOverwrite}
                className="lq-pressable min-h-[48px] w-full rounded-md bg-primary px-md text-label-md font-semibold text-on-primary hover:bg-on-primary-container"
              >
                {t('exportImport.replaceBtn')}
              </button>
              <button
                type="button"
                onClick={() => setPendingData(null)}
                className="lq-pressable min-h-[44px] w-full rounded-md border border-border bg-surface-raised px-md text-label-md font-semibold text-text hover:bg-background"
              >
                {t('exportImport.cancel')}
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-xs">
                <label htmlFor="import-code-input" className="text-label-md text-text">
                  {t('exportImport.pasteCode')}
                </label>
                <textarea
                  id="import-code-input"
                  rows={3}
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder="LQ1z...."
                  autoCapitalize="none"
                  autoCorrect="off"
                  className="w-full rounded-md border border-border bg-terminal-bg p-sm font-mono text-code text-terminal-text placeholder:text-text-muted"
                />
              </div>

              <div className="flex flex-col gap-xs">
                <label htmlFor="import-file-input" className="text-label-md text-text-muted">
                  {t('exportImport.chooseFile')}
                </label>
                <input
                  id="import-file-input"
                  type="file"
                  accept=".json,.txt"
                  onChange={handleFileChange}
                  className="min-h-[44px] w-full rounded-md border border-border bg-background p-xs text-label-md text-text-muted file:mr-sm file:rounded-sm file:border-0 file:bg-surface-raised file:px-sm file:py-xs file:font-semibold file:text-text"
                />
              </div>

              <button
                type="button"
                onClick={handleContinueImport}
                className="lq-pressable min-h-[48px] w-full rounded-md bg-primary px-md text-label-md font-semibold text-on-primary hover:bg-on-primary-container"
              >
                {t('exportImport.continueImport')}
              </button>
            </>
          )}
        </div>
      )}
    </ResponsiveSheet>
  );
}
