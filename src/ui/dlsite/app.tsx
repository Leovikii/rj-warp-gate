import { useEffect, useRef, useState } from 'preact/hooks';
import { FabSource, sourceStatus } from './source-status';
import type { RjCode } from '../../domain/rj-code';
import type { ResourceController } from '../../application/resource-controller';
import { useExternalStore } from '../hooks/use-external-store';
import { PopupPanel } from '../components/popup-panel';
import { ExternalLinkIcon } from '../components/action-button';
import { localize } from '../../config/localization';
import type { KeyValueStorage } from '../../infrastructure/storage/key-value-storage';
import { useMobileFabPosition } from '../hooks/use-mobile-fab-position';
import type { DiagnosticReportSource } from '../../infrastructure/logging/diagnostics';
import type { TextClipboard } from '../../infrastructure/gm/clipboard';
import { useAttachedPopupPosition } from '../hooks/use-popup-position';
import { normalizeDateOnly } from '../../domain/date';
import rjWarpGateWordmark from '../../../assets/wordmark.svg';
import { OverlayScrollArea } from '../components/overlay-scroll-area';

interface DlsiteAppProps {
  code: RjCode;
  controller: ResourceController;
  storage: KeyValueStorage;
  diagnostics: DiagnosticReportSource;
  clipboard: TextClipboard;
}

export function DlsiteApp({ code, controller, storage, diagnostics, clipboard }: DlsiteAppProps) {
  const state = useExternalStore(controller);
  const [open, setOpen] = useState(false);
  const [diagnosticsCopied, setDiagnosticsCopied] = useState(false);
  const fab = useMobileFabPosition(storage);
  const popupPosition = useAttachedPopupPosition(fab.buttonRef, open, fab.position);
  const hideTimer = useRef<number | null>(null);
  const copyFeedbackTimer = useRef<number | null>(null);

  const cancelHide = () => {
    if (hideTimer.current !== null) window.clearTimeout(hideTimer.current);
    hideTimer.current = null;
  };
  const startHide = () => {
    if (fab.mobile) return;
    cancelHide();
    hideTimer.current = window.setTimeout(() => setOpen(false), 300);
  };

  useEffect(() => {
    void controller.load(code, { work: false });
  }, [code, controller]);

  useEffect(() => () => {
    cancelHide();
    if (copyFeedbackTimer.current !== null) window.clearTimeout(copyFeedbackTimer.current);
  }, []);

  const groups = controller.getResourceSources(code)
    .map(({ id, displayName }) => sourceStatus(id, displayName, state.code === code ? state.resources[id] : undefined))
    .sort((a, b) => Number(b.asmr) - Number(a.asmr));
  const asmr = groups.find((source) => source.asmr);
  const forum = groups.find((source) => source.id === 'southplus');
  const allDone = groups.every(({ status }) => status !== 'loading' && status !== 'idle');
  const hasDiagnosticError = state.code === code && Object.values(state.resources).some((resource) =>
    resource.status === 'error'
    && resource.error.kind !== 'rate-limited'
    && resource.error.kind !== 'aborted');
  const accessibleLabel = ['RJ Warp Gate', forum?.label, asmr?.label].filter(Boolean).join(' · ');

  const click = () => {
    if (!fab.consumeClick()) return;
    if (!fab.mobile) {
      setOpen(true);
      return;
    }
    setOpen((value) => !value);
  };

  const retry = (providerId: string) => {
    cancelHide();
    setOpen(true);
    void controller.refresh(code, { work: false, resourceProviderIds: [providerId] });
  };

  const copyDiagnostics = async () => {
    try {
      await clipboard.writeText(diagnostics.format());
      setDiagnosticsCopied(true);
      if (copyFeedbackTimer.current !== null) window.clearTimeout(copyFeedbackTimer.current);
      copyFeedbackTimer.current = window.setTimeout(() => setDiagnosticsCopied(false), 1_200);
    } catch {
      setDiagnosticsCopied(false);
    }
  };

  return (
    <>
      <button
        ref={fab.buttonRef}
        class={`rwg-fab${fab.mobile ? ' rwg-fab--mobile' : ''}${fab.dragging ? ' is-dragging' : ''}${open ? ' is-open' : ''}`}
        style={fab.style}
        type="button"
        onPointerDown={open && fab.mobile ? undefined : fab.onPointerDown}
        onPointerMove={fab.onPointerMove}
        onPointerUp={fab.onPointerUp}
        onPointerCancel={fab.onPointerCancel}
        onMouseEnter={() => {
          if (!fab.mobile) {
            cancelHide();
            setOpen(true);
          }
        }}
        onMouseLeave={startHide}
        onClick={click}
        aria-expanded={open}
        aria-label={accessibleLabel}
      >
        <img class="rwg-fab__brand" src={rjWarpGateWordmark} alt="" aria-hidden="true" />
        <span class="rwg-fab__sources" aria-hidden="true">
          {forum && <FabSource source={forum} />}
          {asmr && <FabSource source={asmr} />}
        </span>
      </button>
      <PopupPanel
        display={open}
        title="RJ Warp Gate"
        ariaLabel={`RJ Warp Gate · Search Results · ${code}`}
        headerIcon={<img class="rwg-popup__brand" src={rjWarpGateWordmark} alt="" aria-hidden="true" />}
        headerMeta={<span class="rwg-popup__code">{code}</span>}
        className="rwg-popup--resources"
        position={popupPosition}
        onClose={() => setOpen(false)}
        triggerRef={fab.buttonRef}
        dismissOnMobileOutsidePress
        onMouseEnter={cancelHide}
        onMouseLeave={startHide}
      >
        <div class="rwg-resource-panel">
          {groups.map((source) => <section
            key={source.id}
            class={`rwg-provider-section rwg-provider-section--${source.styleId}`}
            data-rwg-state={source.status}
          >
            <div class="rwg-provider-heading">
              <div class="rwg-provider-identity">
                <i class="rwg-provider-dot" aria-hidden="true" title={source.description} />
                <h3 aria-label={source.label}>{source.asmr ? 'ASMR.one' : source.displayName}</h3>
                {!source.asmr && source.results.length > 0 &&
                  <span class="rwg-provider-count" aria-hidden="true">{source.results.length}</span>}
              </div>
              <div class="rwg-provider-controls">
                {source.asmr && source.results[0]?.url && <a
                  class="rwg-provider-control rwg-provider-link"
                  href={source.results[0].url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={localize('go_to_asmrone')}
                  title={localize('go_to_asmrone')}
                ><ExternalLinkIcon /></a>}
                {source.signIn && <a class="rwg-sign-in" href={source.signIn} target="_blank" rel="noreferrer">
                  {localize('sign_in')}<ExternalLinkIcon />
                </a>}
                {allDone && source.retryable && <ProviderRetryButton
                  providerName={source.displayName}
                  onClick={() => retry(source.id)}
                />}
              </div>
            </div>
            {source.status === 'loading' && <div class={source.asmr ? 'rwg-provider-content' : 'rwg-loading'}>
              <span class="rwg-skeleton" />
              {!source.asmr && <span class="rwg-skeleton" />}
            </div>}
            {source.retryable && !source.signIn && <div class="rwg-status">
              <span class={source.status === 'error' ? 'rwg-error' : undefined}>{source.description}</span>
            </div>}
            {!source.asmr && source.status === 'success' && <OverlayScrollArea contentKey={source.results}>{source.results.map((result) => (
              <li key={`${result.providerId}:${result.id}`}><a href={result.url} target="_blank" rel="noreferrer"><strong>{result.title}</strong><small>{[result.author, normalizeDateOnly(result.date)].filter(Boolean).join(' ')}</small></a></li>
            ))}</OverlayScrollArea>}
          </section>)}
          {hasDiagnosticError && diagnostics.hasEntries() && <button class="rwg-retry" type="button" onClick={() => { void copyDiagnostics(); }}>
            {diagnosticsCopied ? localize('diagnostics_copied') : localize('copy_diagnostics')}
          </button>}
        </div>
      </PopupPanel>
    </>
  );
}

function ProviderRetryButton({ providerName, onClick }: { providerName: string; onClick(): void }) {
  const label = `${providerName} · ${localize('click_to_retry')}`;
  return (
    <button class="rwg-provider-control rwg-provider-retry" type="button" onClick={onClick} aria-label={label} title={label}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M19 8a7 7 0 1 0 1 6M19 4v4h-4" />
      </svg>
    </button>
  );
}
