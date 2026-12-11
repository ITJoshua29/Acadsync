import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DataService } from '../../../core/services/data.service';
import { StudentProfile } from '../../../core/models';

@Component({
  selector: 'app-admin-registrations',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
  <div class="card toolbar">
    <div class="search-row">
      <div class="field">
        <label>Search registrations</label>
        <input type="search" [ngModel]="search()" (ngModelChange)="search.set($event)" placeholder="Search name, Student ID, email, course, year or section..." aria-label="Search pending registrations" />
      </div>
      <button class="refresh-btn" type="button" (click)="load()" [disabled]="loading()" [class.spinning]="loading()" title="Refresh registrations" aria-label="Refresh registrations">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 12a8.5 8.5 0 1 1-2.5-6"/><path d="M20.5 3.5V9H15"/></svg>
      </button>
    </div>
  </div>

  <div class="card table-card" *ngIf="!loading(); else loadingTpl">
    <div class="table-wrap" *ngIf="filtered().length; else emptyTpl">
      <table>
        <thead><tr><th>Student</th><th>Course / Year / Section</th><th>Submitted</th><th>Actions</th></tr></thead>
        <tbody>
          <tr *ngFor="let s of filtered()">
            <td>
              <div class="student-cell">
                <span class="avatar"><img *ngIf="s.photoURL" [src]="s.photoURL" [alt]="s.displayName" /><span *ngIf="!s.photoURL">{{initials(s.displayName)}}</span></span>
                <div>
                  <a class="name-link" [routerLink]="['/admin/students', s.uid]">{{s.displayName}}</a>
                  <div class="muted">ID: {{s.studentId || '—'}}</div>
                  <div class="muted">{{s.email}}</div>
                </div>
              </div>
            </td>
            <td>{{s.course}}<div class="muted">{{s.yearLevel}} • Section {{s.section}}</div></td>
            <td><span class="muted">{{joined(s.createdAt)}}</span></td>
            <td class="actions">
              <button class="btn btn-outline btn-sm" (click)="approve(s)" [disabled]="acting()===s.uid">Approve</button>
              <button class="btn btn-danger btn-sm" (click)="openSuspend(s)" [disabled]="acting()===s.uid">Reject/Suspend</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <ng-template #emptyTpl><div class="empty">{{search().trim() ? 'No registrations match your search.' : 'No pending registrations.'}}</div></ng-template>
  </div>
  <ng-template #loadingTpl><div class="card"><div class="empty">Loading registrations...</div></div></ng-template>

  <div class="modal-backdrop" *ngIf="suspendTarget()" (click)="suspendTarget.set(null)">
    <div class="modal" (click)="$event.stopPropagation()">
      <div class="modal-header"><div><h3>Suspend Student</h3></div><button class="icon-btn" (click)="suspendTarget.set(null)">✕</button></div>
      <div class="modal-body">
        <p><strong>{{suspendTarget()?.displayName}}</strong> — {{suspendTarget()?.email}}</p>
        <div class="field"><label>Reason</label><textarea [(ngModel)]="suspendReason" rows="4" placeholder="Describe the reason..."></textarea></div>
        <p class="error" *ngIf="actionError()">{{actionError()}}</p>
      </div>
      <div class="modal-footer"><button class="btn btn-outline" (click)="suspendTarget.set(null)">Cancel</button><button class="btn btn-danger" (click)="confirmSuspend()" [disabled]="!!acting()">{{acting() ? 'Saving...' : 'Suspend Student'}}</button></div>
    </div>
  </div>
  `,
  styles: [`
    :host { display:flex; flex-direction:column; height:100%; min-height:0; }
    .toolbar { flex:0 0 auto; padding:1rem; margin-bottom:1rem; }
    .search-row { display:flex; align-items:flex-end; gap:.75rem; flex-wrap:wrap; }
    .search-row .field { flex:1 1 320px; min-width:0; }
    .refresh-btn { flex:0 0 42px; width:42px; height:42px; display:grid; place-items:center; border-radius:12px; border:1px solid #c9d8ee; background:#fff; color:#2563eb; cursor:pointer; transition:background .18s ease, border-color .18s ease, color .18s ease; }
    .refresh-btn:hover { background:#eff6ff; border-color:#93c5fd; }
    .refresh-btn:disabled { opacity:.6; cursor:not-allowed; }
    .refresh-btn svg { width:19px; height:19px; fill:none; stroke:currentColor; stroke-width:1.9; stroke-linecap:round; stroke-linejoin:round; }
    .refresh-btn.spinning svg { animation:spin .9s linear infinite; }
    @keyframes spin { to { transform:rotate(360deg); } }
    .table-card { flex:1 1 auto; min-height:0; display:flex; flex-direction:column; overflow:hidden; padding:1rem; }
    .table-wrap { flex:1 1 auto; min-height:0; max-height:none; overflow-y:auto; }
    .table-wrap thead th { position:sticky; top:0; z-index:2; }
    .actions { display:flex; gap:.5rem; flex-wrap:wrap; }
    .btn-sm { padding:.45rem .7rem; font-size:.82rem; border-radius:9px; }
    .student-cell { display:flex; align-items:center; gap:.65rem; }
    .avatar { width:36px; height:36px; flex:0 0 36px; border-radius:50%; overflow:hidden; display:grid; place-items:center; background:linear-gradient(135deg,#60a5fa,#2563eb); color:#fff; font-size:.72rem; font-weight:800; letter-spacing:.05em; }
    .avatar img { width:100%; height:100%; object-fit:cover; display:block; }
    .name-link { font-weight:600; color:#182f4c; text-decoration:none; }
    .name-link:hover { color:#2563eb; text-decoration:underline; }
    @media (max-width:900px){ :host{height:auto; overflow:visible;} .table-card{display:block; overflow:visible;} .table-wrap{max-height:min(520px,58vh);} .search-row .field{flex-basis:100%;} }
  `]
})
export class AdminRegistrationsComponent implements OnInit {
  pending = signal<StudentProfile[]>([]);
  loading = signal(true);
  search = signal('');
  filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    const list = this.pending();
    if (!q) return list;
    return list.filter(s => [s.displayName, s.email, s.studentId, s.course, s.yearLevel, s.section, s.status]
      .some(value => (value || '').toString().toLowerCase().includes(q)));
  });
  acting = signal<string | null>(null);
  suspendTarget = signal<StudentProfile | null>(null);
  suspendReason = '';
  actionError = signal('');
  constructor(private data: DataService) {}
  async ngOnInit() { await this.load(); }
  async load() {
    this.loading.set(true);
    try {
      const all = await this.data.getStudents();
      this.pending.set(all.filter(s => s.status === 'pending').sort((a,b)=>b.createdAt-a.createdAt));
    } finally { this.loading.set(false); }
  }
  initials(name: string) { const p = (name||'S').trim().split(/\s+/).filter(Boolean); return ((p[0]?.[0]||'S') + (p.length>1?p[p.length-1][0]:'')).toUpperCase(); }
  joined(ts: number) { return ts ? new Date(ts).toLocaleDateString() : '—'; }
  async approve(s: StudentProfile) {
    this.acting.set(s.uid);
    try { await this.data.approveStudent(s.uid); await this.load(); } finally { this.acting.set(null); }
  }
  openSuspend(s: StudentProfile) { this.suspendTarget.set(s); this.suspendReason=''; this.actionError.set(''); }
  async confirmSuspend() {
    const s = this.suspendTarget(); if (!s) return;
    if (!this.suspendReason.trim()) { this.actionError.set('Reason is required.'); return; }
    this.acting.set(s.uid); this.actionError.set('');
    try { await this.data.suspendStudent(s.uid, this.suspendReason.trim()); this.suspendTarget.set(null); await this.load(); }
    catch(e:any){ this.actionError.set(e?.message || 'Failed.'); }
    finally { this.acting.set(null); }
  }
}
