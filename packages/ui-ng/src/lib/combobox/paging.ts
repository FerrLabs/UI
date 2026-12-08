import { effect, linkedSignal, signal, untracked } from '@angular/core';

import {
  canLoadMore,
  pagingMessage,
  type PagingSnapshot,
  type PagingTexts,
} from './combobox.model';

export interface PagingSource {
  readonly options: () => readonly unknown[];
  readonly loading: () => boolean;
  readonly loadingMore: () => boolean;
  readonly hasMore: () => boolean;
  readonly error: () => string | null;
  readonly texts: () => PagingTexts;
  readonly loadMore: () => void;
}

export class Paging {
  private readonly message = signal('');
  readonly status = this.message.asReadonly();
  private readonly requested;
  private awaitingPage = false;
  private last: PagingSnapshot | null = null;

  constructor(private readonly source: PagingSource) {
    this.requested = linkedSignal({
      source: () => ({ options: source.options(), loadingMore: source.loadingMore() }),
      computation: () => false,
    });
    effect(() => {
      const snapshot: PagingSnapshot = {
        count: source.options().length,
        loadingMore: source.loadingMore(),
        hasMore: source.hasMore(),
        failed: source.error() !== null,
      };
      untracked(() => this.report(snapshot));
    });
  }

  request(): void {
    const { source } = this;
    const blocked = source.loading() || source.loadingMore() || source.error() !== null;
    if (!canLoadMore(source.hasMore(), blocked, this.requested())) return;
    this.requested.set(true);
    this.awaitingPage = true;
    source.loadMore();
  }

  forget(): void {
    this.awaitingPage = false;
    this.message.set('');
  }

  private report(snapshot: PagingSnapshot): void {
    const message = pagingMessage(
      this.awaitingPage,
      this.last ?? snapshot,
      snapshot,
      this.source.texts(),
    );
    this.last = snapshot;
    if (message === null) return;
    if (!snapshot.loadingMore) this.awaitingPage = false;
    this.message.set(message);
  }
}
