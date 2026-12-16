import { Injectable, signal, computed } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class LoadingService {
  private _isLoading = signal(true);
  private _isReady = signal(false);
  private _stage = signal<'logo' | 'transition' | 'ready'>('logo');
  private _currentPage = signal<string>('');
  private _sequenceTimer: any = null;
  private _dataReady = signal(false);

  isLoading = computed(() => this._isLoading());
  isReady = computed(() => this._isReady());
  stage = computed(() => this._stage());
  currentPage = computed(() => this._currentPage());

  startLoading(page: string) {
    this._currentPage.set(page);
    this._isLoading.set(true);
    this._isReady.set(false);
    this._stage.set('logo');
    this._dataReady.set(false);

    // Clear any existing timer
    if (this._sequenceTimer) {
      clearTimeout(this._sequenceTimer);
    }

    // Phase 1: Logo entrance (500ms)
    this._sequenceTimer = setTimeout(() => {
      this._stage.set('transition');
    }, 500);

    // Phase 2: Immediately show content (no skeleton)
    // Content fades in after transition completes
    this._sequenceTimer = setTimeout(() => {
      this._stage.set('ready');
      this._isReady.set(true);
      this._isLoading.set(false);
    }, 500 + 700);
  }

  transitionStage() {
    this._stage.set('transition');
  }

  showSkeleton() {
    // No-op: skeleton loading removed
  }

  showContent() {
    // No-op: handled by setReady()
  }

  setReady() {
    this._stage.set('ready');
    this._isReady.set(true);
    this._isLoading.set(false);
    if (this._sequenceTimer) {
      clearTimeout(this._sequenceTimer);
    }
  }

  complete() {
    // Called by page component when data is ready
    // If not already ready, transition to ready state
    if (!this._isReady()) {
      this._stage.set('ready');
      this._isReady.set(true);
      this._isLoading.set(false);
    }
  }

  reset() {
    this._isLoading.set(true);
    this._isReady.set(false);
    this._stage.set('logo');
  }
}