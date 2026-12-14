import type { QueryState } from '../../domain/query-state';
import type { ResourceResult } from '../../domain/work';
import { localize, localizeError } from '../../config/localization';

type ResourceState = QueryState<ResourceResult[]>;

function describe(id: string, state: ResourceState) {
  switch (state.status) {
    case 'idle': return localize('pending');
    case 'loading': return localize('searching');
    case 'empty': return localize('no_resources');
    case 'success': return id === 'asmr-one'
      ? localize('available')
      : localize('result_count').replace('{count}', String(state.data.length));
    case 'error':
      if (id !== 'southplus' && state.error.kind === 'unauthorized') return localize('access_denied');
      if (id === 'southplus' && state.error.kind === 'rate-limited' && !state.error.status) {
        return localize('search_queue_timeout');
      }
      return localizeError(state.error.kind);
  }
}

export function sourceStatus(id: string, displayName: string, state: ResourceState = { status: 'idle' }) {
  const asmr = id === 'asmr-one';
  const login = id === 'southplus' && state.status === 'error' && state.error.kind === 'unauthorized';
  const description = describe(id, state);
  return {
    id,
    displayName,
    asmr,
    styleId: asmr ? 'asmrone' : id,
    status: login ? 'login' : state.status,
    description,
    label: displayName + ' · ' + description,
    signIn: login ? state.error.actionUrl : undefined,
    results: state.status === 'success' ? state.data : [],
    retryable: state.status === 'empty' || state.status === 'error',
  } as const;
}

type Source = ReturnType<typeof sourceStatus>;

function Indicator({ source }: { source: Source }) {
  const { status, asmr, results } = source;
  if (status === 'idle') return null;
  if (status === 'loading') return <>…</>;
  if (!asmr && (status === 'success' || status === 'empty')) {
    return <>{results.length > 999 ? '999+' : results.length}</>;
  }
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      {status === 'success' && <path d="m3 10 4.5 4.5L17 5" />}
      {status === 'empty' && <path d="M4 10h12" />}
      {status === 'error' && <path d="M10 3v8m0 5v.1" />}
      {status === 'login' && <>
        <rect x="3.5" y="8" width="13" height="10" rx="2" />
        <path d="M6 8V6a4 4 0 0 1 8 0v2m-4 4v2" />
      </>}
    </svg>
  );
}

export function FabSource({ source }: { source: Source }) {
  return (
    <span class={`rwg-fab__source rwg-fab__source--${source.styleId}`} data-rwg-state={source.status} title={source.label}>
      <span>{source.asmr ? 'ASMR' : 'SP'}</span>
      <strong><Indicator source={source} /></strong>
    </span>
  );
}
