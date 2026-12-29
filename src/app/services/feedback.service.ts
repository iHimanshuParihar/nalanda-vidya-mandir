import { Injectable } from '@angular/core';
@Injectable({ providedIn: 'root' })
export class FeedbackService {
  private timer?: ReturnType<typeof setTimeout>;
  message = '';
  kind: 'success' | 'error' | 'info' = 'success';
  success(message: string): void { this.show(message, 'success'); }
  warning(message: string): void { this.show(message, 'error'); }
  error(message: string): void { this.show(message, 'error'); }
  info(message: string): void { this.show(message, 'info'); }
  private show(message: string, kind: 'success' | 'error' | 'info'): void {
    this.message = message; this.kind = kind;
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.message = '', 3200);
  }
}
