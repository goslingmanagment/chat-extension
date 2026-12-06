// The shift's greeting backlog in a ChatSpace tab (2026-12-06, the owner: «счётчик 1–24 ч по всем загруженным
// страницам ChatSpace»): the background's count of the fans nobody greeted between an hour and a day ago on every
// OnlyFans page this ChatSpace has open (core services/sound/newcomers-backlog.ts), as the dock's chip, «Новые» and the
// launcher's click read it. Asked once, then said by `newcomers.backlog`; asked again when the port comes back (its
// events were lost meanwhile). It counts nothing itself.

import { type NewcomersBacklog } from '@cg/contracts/tab-messages';

import { type TabRpc } from '../boards/ports';

export interface BacklogStore {
  /** The count as the background last said it; null — nothing counted (signed out, no OnlyFans page open). */
  state(): NewcomersBacklog | null;
  /** One page's share; null — the page is not counted. */
  page(pageId: number): NewcomersBacklog['pages'][number] | null;
  subscribe(listener: () => void): () => void;
  dispose(): void;
}

export function createBacklogStore(rpc: Pick<TabRpc, 'request' | 'onEvent' | 'onState'>): BacklogStore {
  let current: NewcomersBacklog | null = null;
  let disposed = false;
  const listeners = new Set<() => void>();
  const take = (next: NewcomersBacklog | null): void => {
    if (disposed || JSON.stringify(next) === JSON.stringify(current)) return;
    current = next;
    for (const listener of [...listeners]) listener();
  };
  const ask = (): void => {
    void rpc.request('newcomers.backlog.state', {}).then(
      (answer) => {
        if (answer.ok) take(answer.payload.backlog);
      },
      () => undefined,
    );
  };
  const offs = [
    rpc.onEvent('newcomers.backlog', ({ backlog }) => take(backlog)),
    rpc.onState?.((state) => {
      if (state === 'ready') ask();
    }) ?? (() => undefined),
  ];
  ask();
  return {
    state: () => current,
    page: (pageId) => current?.pages.find((page) => page.pageId === pageId) ?? null,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    dispose() {
      disposed = true;
      for (const off of offs.splice(0)) off();
      listeners.clear();
    },
  };
}
