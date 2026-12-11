import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DataService } from '../../../core/services/data.service';
import { NotificationRecord } from '../../../core/models';

@Component({
  selector: 'app-admin-notifications',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
  <div class="card toolbar">
    <div class="search-row">
      <div class="field">
        <label>Search notifications</label>
        <input type="search" [ngModel]="search()" (ngModelChange)="search.set($event)" placeholder="Search title, subject, course, year, section or type..." aria-label="Search notifications" />
      </div>
      <button class="btn btn-outline toolbar-btn" type="button" (click)="markAllRead()" [disabled]="unreadCount()===0">Mark all read</button>
      <button class="refresh-btn" type="button" (click)="load()" [disabled]="loading()" [class.spinning]="loading()" title="Refresh notifications" aria-label="Refresh notifications">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 12a8.5 8.5 0 1 1-2.5-6"/><path d="M20.5 3.5V9H15"/></svg>
      </button>
    </div>
  </div>

  <div class="card list-card" *ngIf="!loading(); else loadingTpl">
    <div class="list" *ngIf="filtered().length; else emptyTpl">
      <a class="notif" *ngFor="let n of filtered()" [routerLink]="['/admin/students', n.studentId || n.taskId]" (click)="markRead(n)" [class.unread]="!n.read">
        <span class="dot" [class.unread-dot]="!n.read" aria-hidden="true"></span>
        <div class="notif-main">
          <div class="notif-top"><strong>{{n.title}}</strong><span class="tag" *ngIf="!n.read">Unread</span></div>
          <p class="muted">{{n.subjectName}} · {{n.course}} · {{n.yearLevel}} {{n.section}}</p>
          <small class="muted">{{when(n.createdAt)}}</small>
        </div>
      </a>
    </div>
    <ng-template #emptyTpl><div class="empty">{{search().trim() ? 'No notifications match your search.' : 'No notifications yet.'}}</div></ng-template>
  </div>
  <ng-template #loadingTpl><div class="card"><div class="empty">Loading notifications...</div></div></ng-template>
  `,
  styles: [`
    :host { display:flex; flex-direction:column; height:100%; min-height:0; }
    .toolbar { flex:0 0 auto; padding:1rem; margin-bottom:1rem; }
    .search-row { display:flex; align-items:flex-end; gap:.75rem; flex-wrap:wrap; }
    .search-row .field { flex:1 1 320px; min-width:0; }
    .toolbar-btn { flex:0 0 auto; height:42px; padding:0 1rem; display:inline-flex; align-items:center; }
    .refresh-btn { flex:0 0 42px; width:42px; height:42px; display:grid; place-items:center; border-radius:12px; border:1px solid #c9d8ee; background:#fff; color:#2563eb; cursor:pointer; transition:background .18s ease, border-color .18s ease, color .18s ease; }
    .refresh-btn:hover { background:#eff6ff; border-color:#93c5fd; }
    .refresh-btn:disabled { opacity:.6; cursor:not-allowed; }
    .refresh-btn svg { width:19px; height:19px; fill:none; stroke:currentColor; stroke-width:1.9; stroke-linecap:round; stroke-linejoin:round; }
    .refresh-btn.spinning svg { animation:spin .9s linear infinite; }
    @keyframes spin { to { transform:rotate(360deg); } }
    .list-card { flex:1 1 auto; min-height:0; display:flex; flex-direction:column; overflow:hidden; padding:0; }
    .list { flex:1 1 auto; min-height:0; overflow-y:auto; display:flex; flex-direction:column; }
    .notif { display:flex; gap:.8rem; padding:1rem 1.1rem; border-bottom:1px solid #eef2f8; text-decoration:none; color:inherit; transition:background .15s ease; }
    .notif:last-child { border-bottom:0; }
    .notif:hover { background:#fafcff; }
    .notif.unread { background:#f0f6ff; border-left:3px solid #2563eb; padding-left:calc(1.1rem - 3px); }
    .notif.unread:hover { background:#e8f1ff; }
    .dot { width:8px; height:8px; border-radius:50%; background:#cbd5e1; flex:0 0 8px; margin-top:.45rem; }
    .dot.unread-dot { background:#2563eb; box-shadow:0 0 0 3px rgba(37,99,235,.15); }
    .notif-main { min-width:0; flex:1; }
    .notif-top { display:flex; align-items:center; gap:.5rem; flex-wrap:wrap; }
    .notif-top strong { font-size:.92rem; color:#10233d; }
    .tag { font-size:.65rem; font-weight:700; letter-spacing:.04em; text-transform:uppercase; padding:.18rem .45rem; border-radius:999px; background:#2563eb; color:#fff; }
    .notif-main p { margin:.25rem 0 .2rem; font-size:.82rem; }
    .notif-main small { font-size:.75rem; }
    @media (max-width:900px){ :host{height:auto; overflow:visible;} .list-card{display:block; overflow:visible;} .list{overflow:visible;} .search-row .field{flex-basis:100%;} }
  `]
})
export class AdminNotificationsComponent implements OnInit {
  notifications = signal<NotificationRecord[]>([]);
  loading = signal(true);
  search = signal('');
  unreadCount = computed(() => this.notifications().filter(n => !n.read).length);
  filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    const list = this.notifications();
    if (!q) return list;
    return list.filter(n => [n.title, n.subjectName, n.course, n.yearLevel, n.section, n.type, n.taskId, n.studentId]
      .some(value => (value || '').toString().toLowerCase().includes(q)));
  });
  constructor(private data: DataService) {}
  async ngOnInit() { await this.load(); }
  async load() { this.loading.set(true); try { this.notifications.set(await this.data.getAdminNotifications()); } finally { this.loading.set(false); } }
  async markRead(n: NotificationRecord) {
    if (n.read) return;
    this.notifications.update(list => list.map(x => x.id === n.id ? { ...x, read: true } : x));
    try { await this.data.markAdminNotificationRead(n.id); } catch { /* ignore */ }
  }
  async markAllRead() {
    const unread = this.notifications().filter(n => !n.read);
    this.notifications.update(list => list.map(x => ({ ...x, read: true })));
    await Promise.all(unread.map(n => this.data.markAdminNotificationRead(n.id).catch(()=>{})));
  }
  when(ts: number) { return ts ? new Date(ts).toLocaleString() : ''; }
}
