import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataService } from '../../../core/services/data.service';
import { COURSES, SECTIONS, StudentProfile, YEAR_LEVELS } from '../../../core/models';

@Component({
  selector: 'app-admin-directory',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <div class="card filters">
    <div class="search-row">
      <div class="field"><label>Search student</label><input type="search" [(ngModel)]="search" (ngModelChange)="apply()" placeholder="Search by name, Student ID, email, course, year or section..." aria-label="Search students" /></div>
      <button class="refresh-btn" type="button" (click)="load()" [disabled]="loading()" [class.spinning]="loading()" title="Refresh students" aria-label="Refresh students">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 12a8.5 8.5 0 1 1-2.5-6"/><path d="M20.5 3.5V9H15"/></svg>
      </button>
    </div>
    <div class="field"><label>Course</label><select [(ngModel)]="fCourse" (ngModelChange)="apply()"><option value="">All Courses</option><option *ngFor="let c of courses" [value]="c">{{c}}</option></select></div>
    <div class="field"><label>Year Level</label><select [(ngModel)]="fYear" (ngModelChange)="apply()"><option value="">All Years</option><option *ngFor="let y of years" [value]="y">{{y}}</option></select></div>
    <div class="field"><label>Section</label><select [(ngModel)]="fSection" (ngModelChange)="apply()"><option value="">All Sections</option><option *ngFor="let s of sections" [value]="s">{{s}}</option></select></div>
    <div class="field"><label>Status</label><select [(ngModel)]="fStatus" (ngModelChange)="apply()"><option value="">All Statuses</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="suspended">Suspended</option></select></div>
    <div class="field"><label>Group by</label><select [(ngModel)]="groupBy" (ngModelChange)="apply()"><option value="none">None</option><option value="course">Course</option><option value="yearLevel">Year Level</option><option value="section">Section</option><option value="status">Status</option></select></div>
  </div>

  <div class="card table-card" *ngIf="!loading(); else loadingTpl">
    <ng-container *ngIf="groupBy === 'none'; else groupedTpl">
      <div class="table-meta">
        <div class="table-heading">
          <span class="table-title">All students</span>
          <span class="table-sub">Manage profiles, approvals, and account status.</span>
        </div>
        <span class="table-count">{{filtered().length}} of {{students().length}} shown</span>
      </div>
      <div class="table-wrap">
        <table class="directory-table">
          <colgroup>
            <col class="col-student" />
            <col class="col-program" />
            <col class="col-status" />
            <col class="col-reason" />
            <col class="col-actions" />
          </colgroup>
          <thead>
            <tr>
              <th>Student</th>
              <th>Program</th>
              <th>Status</th>
              <th>Reason</th>
              <th class="actions-head">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let s of filtered()">
              <td>
                <div class="student-cell">
                  <span class="avatar"><img *ngIf="s.photoURL" [src]="s.photoURL" [alt]="s.displayName" /><span *ngIf="!s.photoURL">{{initials(s.displayName)}}</span></span>
                  <div class="student-meta">
                    <a class="name-link" [attr.href]="'/admin/students/' + s.uid">{{s.displayName}}</a>
                    <span class="student-id">ID {{s.studentId || '—'}}</span>
                    <span class="student-email" [title]="s.email">{{s.email}}</span>
                  </div>
                </div>
              </td>
              <td>
                <span class="program">{{s.course}}</span>
                <span class="program-meta">{{s.yearLevel}} · Section {{s.section}}</span>
              </td>
              <td><span class="status-pill" [ngClass]="s.status"><i aria-hidden="true"></i>{{s.status}}</span></td>
              <td><span class="reason" [class.empty]="!s.suspensionReason" [title]="s.suspensionReason || ''">{{s.suspensionReason || '—'}}</span></td>
              <td class="actions-cell">
                <div class="row-actions">
                  <button class="btn btn-approve btn-sm" *ngIf="s.status==='pending'" (click)="approve(s)" [disabled]="acting()">Approve</button>
                  <button class="btn btn-suspend btn-sm" *ngIf="s.status!=='suspended'" (click)="openSuspend(s)" [disabled]="acting()">Suspend</button>
                  <button class="btn btn-lift btn-sm" *ngIf="s.status==='suspended'" (click)="lift(s)" [disabled]="acting()">Lift suspension</button>
                </div>
              </td>
            </tr>
            <tr *ngIf="filtered().length===0"><td colspan="5"><div class="empty-state">No students match the current search or filters.</div></td></tr>
          </tbody>
        </table>
      </div>
    </ng-container>
    <ng-template #groupedTpl>
      <div class="table-meta">
        <div class="table-heading">
          <span class="table-title">Grouped directory</span>
          <span class="table-sub">Grouped by {{groupLabel}}.</span>
        </div>
        <span class="table-count">{{filtered().length}} students · {{grouped().length}} groups</span>
      </div>
      <div class="groups">
        <div class="group" *ngFor="let g of grouped()">
          <div class="group-head"><strong>{{g.key}}</strong><span>{{g.items.length}} student{{g.items.length === 1 ? '' : 's'}}</span></div>
          <div class="table-wrap">
            <table class="directory-table">
              <colgroup>
                <col class="col-student" />
                <col class="col-program" />
                <col class="col-status" />
                <col class="col-reason" />
                <col class="col-actions" />
              </colgroup>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Program</th>
                  <th>Status</th>
                  <th>Reason</th>
                  <th class="actions-head">Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let s of g.items">
                  <td>
                    <div class="student-cell">
                      <span class="avatar"><img *ngIf="s.photoURL" [src]="s.photoURL" [alt]="s.displayName" /><span *ngIf="!s.photoURL">{{initials(s.displayName)}}</span></span>
                      <div class="student-meta">
                        <a class="name-link" [attr.href]="'/admin/students/' + s.uid">{{s.displayName}}</a>
                        <span class="student-id">ID {{s.studentId || '—'}}</span>
                        <span class="student-email" [title]="s.email">{{s.email}}</span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span class="program">{{s.course}}</span>
                    <span class="program-meta">{{s.yearLevel}} · Section {{s.section}}</span>
                  </td>
                  <td><span class="status-pill" [ngClass]="s.status"><i aria-hidden="true"></i>{{s.status}}</span></td>
                  <td><span class="reason" [class.empty]="!s.suspensionReason" [title]="s.suspensionReason || ''">{{s.suspensionReason || '—'}}</span></td>
                  <td class="actions-cell">
                    <div class="row-actions">
                      <button class="btn btn-approve btn-sm" *ngIf="s.status==='pending'" (click)="approve(s)" [disabled]="acting()">Approve</button>
                      <button class="btn btn-suspend btn-sm" *ngIf="s.status!=='suspended'" (click)="openSuspend(s)" [disabled]="acting()">Suspend</button>
                      <button class="btn btn-lift btn-sm" *ngIf="s.status==='suspended'" (click)="lift(s)" [disabled]="acting()">Lift suspension</button>
                    </div>
                  </td>
                </tr>
                <tr *ngIf="g.items.length===0"><td colspan="5"><div class="empty-state">No students in this group.</div></td></tr>
              </tbody>
            </table>
          </div>
        </div>
        <div class="empty-state" *ngIf="grouped().length===0">No students match the current search or filters.</div>
      </div>
    </ng-template>
  </div>
  <ng-template #loadingTpl><div class="card"><div class="empty">Loading students...</div></div></ng-template>

  <div class="modal-backdrop" *ngIf="suspendTarget()" (click)="suspendTarget.set(null)">
    <div class="modal" (click)="$event.stopPropagation()">
      <div class="modal-header"><div><h3>Suspend Student</h3></div><button class="icon-btn" (click)="suspendTarget.set(null)">✕</button></div>
      <div class="modal-body">
        <p><strong>{{suspendTarget()?.displayName}}</strong> — {{suspendTarget()?.email}}</p>
        <div class="field"><label>Suspension Reason</label><textarea [(ngModel)]="suspendReason" rows="4" placeholder="Describe the reason for suspension..."></textarea></div>
        <p class="error" *ngIf="actionError()">{{actionError()}}</p>
      </div>
      <div class="modal-footer"><button class="btn btn-outline" (click)="suspendTarget.set(null)">Cancel</button><button class="btn btn-danger" (click)="confirmSuspend()" [disabled]="acting()">{{acting()?'Suspending...':'Suspend Student'}}</button></div>
    </div>
  </div>
  `,
  styles: [`
    :host { display:flex; flex-direction:column; height:100%; min-height:0; }
    .filters { flex:0 0 auto; padding:1rem; display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); gap:.75rem; margin-bottom:1rem; }
    .search-row { grid-column:1 / -1; display:flex; align-items:flex-end; gap:.75rem; }
    .search-row .field { flex:1 1 auto; min-width:0; }
    .refresh-btn { flex:0 0 42px; width:42px; height:42px; display:grid; place-items:center; border-radius:12px; border:1px solid #c9d8ee; background:#fff; color:#2563eb; cursor:pointer; transition:background .18s ease, border-color .18s ease, color .18s ease; }
    .refresh-btn:hover { background:#eff6ff; border-color:#93c5fd; }
    .refresh-btn:disabled { opacity:.6; cursor:not-allowed; }
    .refresh-btn svg { width:19px; height:19px; fill:none; stroke:currentColor; stroke-width:1.9; stroke-linecap:round; stroke-linejoin:round; }
    .refresh-btn.spinning svg { animation:spin .9s linear infinite; }
    @keyframes spin { to { transform:rotate(360deg); } }

    .table-card { flex:1 1 auto; min-height:0; display:flex; flex-direction:column; overflow:hidden; padding:0; }
    .table-card:hover, .filters:hover { transform:none; box-shadow:var(--shadow); }
    .table-meta { flex:0 0 auto; display:flex; align-items:center; justify-content:space-between; gap:1rem; padding:.95rem 1.15rem; border-bottom:1px solid #e4edf9; background:linear-gradient(180deg,#ffffff,#fafcff); }
    .table-heading { display:flex; flex-direction:column; gap:.12rem; min-width:0; }
    .table-title { font-size:.92rem; font-weight:700; color:#162e4d; letter-spacing:-.01em; }
    .table-sub { font-size:.76rem; color:#7a8aa1; }
    .table-count { flex:0 0 auto; padding:.28rem .6rem; border-radius:999px; background:#eef4fd; color:#46628a; font-size:.72rem; font-weight:700; white-space:nowrap; }
    .table-wrap { flex:1 1 auto; min-height:0; overflow:auto; }
    .table-wrap thead th { position:sticky; top:0; z-index:2; }

    .directory-table { width:100%; min-width:920px; table-layout:fixed; border-collapse:separate; border-spacing:0; }
    .directory-table col.col-student { width:31%; }
    .directory-table col.col-program { width:21%; }
    .directory-table col.col-status { width:14%; }
    .directory-table col.col-reason { width:14%; }
    .directory-table col.col-actions { width:20%; }
    .directory-table th { padding:.7rem 1rem; background:#f5f9ff; border-bottom:1px solid #dbe7f7; color:#6c7f99; font-size:.67rem; font-weight:700; letter-spacing:.09em; text-transform:uppercase; text-align:left; }
    .directory-table th.actions-head { text-align:right; }
    .directory-table td { padding:.9rem 1rem; border-bottom:1px solid #eaf1fb; vertical-align:middle; }
    .directory-table tbody tr:last-child td { border-bottom:0; }
    .directory-table tbody tr:hover td { background:#f8fbff; }

    .student-cell { display:flex; align-items:center; gap:.75rem; min-width:0; }
    .avatar { width:38px; height:38px; flex:0 0 38px; border-radius:50%; overflow:hidden; display:grid; place-items:center; background:#e8f0fe; border:1px solid #d3e1f5; color:#2563eb; font-size:.7rem; font-weight:800; letter-spacing:.04em; }
    .avatar img { width:100%; height:100%; object-fit:cover; display:block; }
    .student-meta { display:flex; flex-direction:column; gap:.1rem; min-width:0; }
    .name-link { padding:0; font-size:.88rem; font-weight:600; color:#142c4a; text-align:left; }
    .name-link:hover { color:#2563eb; text-decoration:underline; }
    .student-id { font-size:.71rem; font-weight:700; letter-spacing:.03em; color:#7d8da5; }
    .student-email { font-size:.74rem; color:#8b99ad; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }

    .program { display:block; font-size:.85rem; font-weight:600; color:#29415f; }
    .program-meta { display:block; margin-top:.15rem; font-size:.74rem; color:#8594a9; }

    .status-pill { display:inline-flex; align-items:center; gap:.4rem; padding:.26rem .6rem; border-radius:999px; font-size:.72rem; font-weight:700; text-transform:capitalize; white-space:nowrap; }
    .status-pill i { width:6px; height:6px; border-radius:50%; background:currentColor; opacity:.7; }
    .status-pill.pending { background:#fef3c7; color:#92400e; }
    .status-pill.approved { background:#dbeafe; color:#1e40af; }
    .status-pill.suspended { background:#fee2e2; color:#991b1b; }

    .reason { display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; font-size:.79rem; line-height:1.45; color:#4d6078; word-break:break-word; }
    .reason.empty { color:#a9b6c7; }

    .actions-cell { text-align:right; }
    .row-actions { display:flex; align-items:center; justify-content:flex-end; gap:.4rem; flex-wrap:nowrap; }
    .btn-sm { padding:.4rem .62rem; font-size:.77rem; border-radius:8px; white-space:nowrap; }
    .btn-approve { background:#fff; border:1px solid #bfdbfe; color:#1d4ed8; }
    .btn-approve:hover:not(:disabled) { background:#eff6ff; border-color:#93c5fd; }
    .btn-suspend { background:#fff; border:1px solid #fecaca; color:#b91c1c; }
    .btn-suspend:hover:not(:disabled) { background:#fef2f2; border-color:#fca5a5; }
    .btn-lift { background:#fff; border:1px solid #bbf7d0; color:#15803d; }
    .btn-lift:hover:not(:disabled) { background:#f0fdf4; border-color:#86efac; }

    .groups { flex:1 1 auto; min-height:0; overflow-y:auto; display:flex; flex-direction:column; gap:.9rem; padding:1rem; }
    .group { flex:0 0 auto; border:1px solid #e2ebf7; border-radius:12px; overflow:hidden; background:#fff; }
    .group .table-wrap { flex:none; max-height:none; overflow-x:auto; overflow-y:visible; }
    .group-head { display:flex; align-items:center; justify-content:space-between; gap:1rem; padding:.7rem 1rem; background:#f7faff; border-bottom:1px solid #e2ebf7; }
    .group-head strong { font-size:.84rem; color:#1d3552; }
    .group-head span { font-size:.74rem; color:#7d8da5; }

    .empty-state { padding:2.5rem 1rem; text-align:center; font-size:.86rem; color:#8291a6; }

    .modal-wide { max-width:520px; }
    .view-head { display:flex; align-items:center; gap:.85rem; }
    .view-head h3 { margin:0; font-size:1.25rem; letter-spacing:-.02em; color:#10233d; }
    .view-head p { margin:.2rem 0 0; font-size:.82rem; }
    .detail-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.7rem 1rem; margin-top:.35rem; }
    .detail-item { display:flex; flex-direction:column; gap:.15rem; padding:.6rem .75rem; border:1px solid #e3ebf6; border-radius:10px; background:#fbfdff; }
    .detail-item .k { font-size:.62rem; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:#8a98ac; }
    .detail-item strong { font-size:.88rem; color:#182f4c; }
    .bio-block { margin-top:.85rem; padding:.75rem .85rem; border:1px solid #e3ebf6; border-radius:10px; background:#fbfdff; }
    .bio-block .k { display:block; font-size:.62rem; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:#8a98ac; margin-bottom:.35rem; }
    .bio-block p { margin:0; font-size:.85rem; line-height:1.55; color:#182f4c; }
    .error-text { color:#b3261e; }

    @media (max-width:1100px){ .filters{grid-template-columns:repeat(2,1fr);} }
    @media (max-width:900px){ :host{height:auto; overflow:visible;} .table-card{display:block; overflow:visible;} .table-wrap{max-height:min(520px,58vh);} .groups{padding:.85rem;} }
    @media (max-width:700px){ .filters{grid-template-columns:1fr;} .search-row{align-items:stretch;} .detail-grid{grid-template-columns:1fr;} .table-meta{align-items:flex-start; flex-direction:column; gap:.5rem;} }
  `]
})
export class AdminDirectoryComponent implements OnInit {
  courses = [...COURSES]; years = YEAR_LEVELS; sections = SECTIONS;
  students = signal<StudentProfile[]>([]);
  loading = signal(true); acting = signal(false); actionError = signal('');
  fCourse=''; fYear=''; fSection=''; fStatus=''; groupBy='none'; search='';
  suspendTarget = signal<StudentProfile|null>(null); suspendReason='';

  filtered = computed(() => {
    const q = this.search.trim().toLowerCase();
    return this.students().filter(s => {
      const matchesSearch = !q || [
        s.displayName, s.email, s.course, s.yearLevel, s.section, s.status,
        s.studentId,
      ].some(value => (value || '').toString().toLowerCase().includes(q));
      return matchesSearch &&
        (!this.fCourse || s.course===this.fCourse) && (!this.fYear || s.yearLevel===this.fYear) &&
        (!this.fSection || s.section===this.fSection) && (!this.fStatus || s.status===this.fStatus);
    });
  });
  grouped = computed(() => {
    const map = new Map<string, StudentProfile[]>();
    for (const s of this.filtered()) {
      const k = (s as any)[this.groupBy] || 'Unknown';
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(s);
    }
    return Array.from(map.entries()).map(([key, items]) => ({ key, items }));
  });
  get groupLabel(): string {
    switch (this.groupBy) {
      case 'course': return 'course';
      case 'yearLevel': return 'year level';
      case 'section': return 'section';
      case 'status': return 'status';
      default: return 'none';
    }
  }

  constructor(private data: DataService) {}
  async ngOnInit() { await this.loadCourses(); await this.load(); }
  async loadCourses() {
    try {
      const list = await this.data.getCourses();
      if (list.length) {
        this.courses = list.map(c => c.name);
        if (this.fCourse && !this.courses.includes(this.fCourse)) this.fCourse = '';
      }
    } catch { /* keep the built-in fallback */ }
  }
  async load() { this.loading.set(true); try { this.students.set(await this.data.getStudents()); } finally { this.loading.set(false); } }
  initials(name: string) { const parts = (name || '').trim().split(/\s+/).filter(Boolean); if (!parts.length) return '?'; if (parts.length === 1) return parts[0].slice(0,2).toUpperCase(); return (parts[0][0] + parts[parts.length-1][0]).toUpperCase(); }
  apply() { this.students.set([...this.students()]); }
  async approve(s: StudentProfile) { this.acting.set(true); await this.data.approveStudent(s.uid); await this.load(); this.acting.set(false); }
  openSuspend(s: StudentProfile) { this.actionError.set(''); this.suspendReason=''; this.suspendTarget.set(s); }
  async confirmSuspend() {
    const t = this.suspendTarget(); if (!t) return;
    if (!this.suspendReason.trim()) { this.actionError.set('Suspension reason is required.'); return; }
    this.acting.set(true); this.actionError.set('');
    try { await this.data.suspendStudent(t.uid, this.suspendReason.trim()); this.suspendTarget.set(null); await this.load(); }
    catch (e:any) { this.actionError.set(e?.message || 'Failed to suspend student.'); }
    finally { this.acting.set(false); }
  }
  async lift(s: StudentProfile) { this.acting.set(true); await this.data.liftSuspension(s.uid); await this.load(); this.acting.set(false); }
}
