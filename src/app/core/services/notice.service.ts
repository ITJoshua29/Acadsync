import { Injectable, signal } from '@angular/core';

/**
 * Shows a short-lived success message in the shell's top bar. Keeping notices
 * in one place prevents page-level pop-ups and keeps feedback visible while
 * the user scrolls.
 */
@Injectable({ providedIn: 'root' })
export class NoticeService {
  readonly message = signal('');
  private timer: ReturnType<typeof setTimeout> | null = null;

  success(message: string) {
    if (this.timer) clearTimeout(this.timer);
    this.message.set(message);
    this.timer = setTimeout(() => this.message.set(''), 5000);
  }

  clear() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.message.set('');
  }
}
