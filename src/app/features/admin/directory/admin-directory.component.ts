import { Component, HostListener, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DataService } from '../../../core/services/data.service';
import { COURSES, SECTIONS, StudentProfile, YEAR_LEVELS } from '../../../core/models';

type SuccessDialog = { title: string; message: string };

@Component({
  selector: 'app-admin-directory',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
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
    <div class="field"><label>Status</label><select [(ngModel)]="fStatus" (ngModelChange)="apply()"><option value="">All Accounts</option><option value="suspended">Suspended Accounts</option><option value="active">Not Suspended</option></select></div>
  </div>

  <div class="card table-card" *ngIf="!loading(); else loadingTpl">
    <div class="table-meta">
      <div class="table-heading">
        <span class="table-title">All students</span>
        <span class="table-sub">Organized by the last three digits of the Student ID. Click a row to view details.</span>
      </div>
      <span class="table-count">{{filtered().length}} of {{students().length}} shown</span>
    </div>
    <div class="table-wrap">
      <table class="directory-table">
        <colgroup>
          <col class="col-student" />
          <col class="col-program" />
          <col class="col-account" />
          <col class="col-view" />
        </colgroup>
        <thead>
          <tr>
            <th>Student</th>
            <th>Program</th>
            <th>Account</th>
            <th class="view-head">Details</th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let s of filtered()" class="row-click" (click)="openDetail(s)" title="View student details">
            <td>
              <div class="student-cell">
                <span class="avatar"><img *ngIf="s.photoURL" [src]="s.photoURL" [alt]="s.displayName" /><span *ngIf="!s.photoURL">{{initials(s.displayName)}}</span></span>
                <div class="student-meta">
                  <div class="name-row"><span class="name">{{s.displayName}}</span><span class="tail" title="Last three digits of the Student ID">#{{tail(s)}}</span></div>
                  <span class="student-id">ID {{s.studentId || '—'}}</span>
                  <span class="student-email" [title]="s.email">{{s.email}}</span>
                </div>
              </div>
            </td>
            <td>
              <span class="program">{{s.course}}</span>
              <span class="program-meta">{{s.yearLevel}} · Section {{s.section}}</span>
            </td>
            <td>
              <span class="status-pill" [class.suspended]="s.status === 'suspended'"><i aria-hidden="true"></i>{{s.status === 'suspended' ? 'Suspended' : 'Not suspended'}}</span>
            </td>
            <td class="view-cell"><span class="chevron" aria-hidden="true">›</span></td>
          </tr>
          <tr *ngIf="filtered().length===0"><td colspan="4"><div class="empty-state">No students match the current search or filters.</div></td></tr>
        </tbody>
      </table>
    </div>
  </div>
  <ng-template #loadingTpl><div class="card"><div class="empty">Loading students...</div></div></ng-template>

  <!-- Student details -->
  <div class="modal-backdrop" *ngIf="detailTarget() as s" (click)="detailTarget.set(null)">
    <div class="modal modal-wide" role="dialog" aria-modal="true" aria-labelledby="studentDetailTitle" (click)="$event.stopPropagation()">
      <button class="modal-close" type="button" aria-label="Close" title="Close" (click)="detailTarget.set(null)">✕</button>
      <div class="view-head">
        <span class="avatar lg"><img *ngIf="s.photoURL" [src]="s.photoURL" [alt]="s.displayName" /><span *ngIf="!s.photoURL">{{initials(s.displayName)}}</span></span>
        <div class="view-copy">
          <p class="view-eyebrow">Student account</p>
          <h3 id="studentDetailTitle">{{s.displayName}}</h3>
          <p class="view-sub">Student ID {{s.studentId || '—'}} <span class="status-pill sm" [class.suspended]="s.status === 'suspended'">{{s.status === 'suspended' ? 'Suspended' : 'Not suspended'}}</span></p>
        </div>
      </div>
      <div class="detail-body">
        <p class="block-title">Student information</p>
        <div class="detail-grid">
          <div class="detail-item"><span class="k">Student ID</span><strong>{{s.studentId || '—'}}</strong></div>
          <div class="detail-item"><span class="k">Gmail</span><strong class="wrap">{{s.email}}</strong></div>
          <div class="detail-item"><span class="k">Course</span><strong>{{s.course}}</strong></div>
          <div class="detail-item"><span class="k">Year Level</span><strong>{{s.yearLevel}}</strong></div>
          <div class="detail-item"><span class="k">Section</span><strong>{{s.section}}</strong></div>
          <div class="detail-item"><span class="k">Joined</span><strong>{{joined(s.createdAt)}}</strong></div>
        </div>
        <div class="bio-block" *ngIf="s.status === 'suspended'">
          <span class="k">Suspension reason</span>
          <p>{{s.suspensionReason || 'No reason recorded.'}}</p>
        </div>
      </div>
      <div class="modal-actions">
        <a class="btn btn-primary" [routerLink]="['/admin/students', s.uid]" (click)="detailTarget.set(null)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7"/><path d="M9 7h8v8"/></svg>
          Open full profile
        </a>
        <button class="btn btn-suspend" *ngIf="s.status !== 'suspended'" type="button" (click)="openSuspend(s)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="m6.4 17.6 11.2-11.2"/></svg>
          Suspend
        </button>
        <button class="btn btn-lift" *ngIf="s.status === 'suspended'" type="button" (click)="openLift(s)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4 10-10"/></svg>
          Lift suspension
        </button>
        <button class="btn btn-danger" type="button" (click)="openDelete(s)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/><path d="M6 7l1 13a1 1 0 0 0 1 .9h8a1 1 0 0 0 1-.9l1-13"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
          Delete account
        </button>
      </div>
    </div>
  </div>

  <!-- Suspend -->
  <div class="modal-backdrop" *ngIf="suspendTarget() as s" (click)="closeSuspend()">
    <div class="modal" (click)="$event.stopPropagation()">
      <div class="modal-header"><div><h3>Suspend Student</h3></div><button class="icon-btn" type="button" (click)="closeSuspend()">✕</button></div>
      <div class="modal-body">
        <div class="target-card">
          <span class="avatar"><img *ngIf="s.photoURL" [src]="s.photoURL" [alt]="s.displayName" /><span *ngIf="!s.photoURL">{{initials(s.displayName)}}</span></span>
          <div><strong>{{s.displayName}}</strong><small>Student ID {{s.studentId || '—'}}</small></div>
        </div>
        <div class="field">
          <label>Suspension reason <span class="req">(minimum 10 characters)</span></label>
          <textarea [(ngModel)]="suspendReason" (ngModelChange)="actionError.set('')" rows="4" maxlength="500" placeholder="Explain why this account is being suspended..."></textarea>
          <small class="counter" [class.ok]="suspendReason.trim().length >= 10">{{suspendReason.trim().length}} / 10 characters minimum</small>
        </div>
        <p class="error" *ngIf="actionError()">{{actionError()}}</p>
      </div>
      <div class="modal-footer">
        <button class="btn btn-outline" type="button" (click)="closeSuspend()" [disabled]="acting()">Cancel</button>
        <button class="btn btn-danger" type="button" (click)="confirmSuspend()" [disabled]="acting()">{{acting() ? 'Suspending...' : 'Suspend Student'}}</button>
      </div>
    </div>
  </div>

  <!-- Lift confirmation -->
  <div class="modal-backdrop" *ngIf="liftTarget() as s" (click)="closeLift()">
    <div class="modal modal-confirm" (click)="$event.stopPropagation()">
      <div class="modal-header"><div><h3>Lift Suspension</h3></div><button class="icon-btn" type="button" (click)="closeLift()">✕</button></div>
      <div class="modal-body">
        <p class="confirm-text">Are you sure you want to lift suspension?</p>
        <p class="confirm-sub"><strong>{{s.displayName}}</strong> · Student ID {{s.studentId || '—'}}</p>
        <p class="error" *ngIf="actionError()">{{actionError()}}</p>
      </div>
      <div class="modal-footer">
        <button class="btn btn-outline" type="button" (click)="closeLift()" [disabled]="acting()">Cancel</button>
        <button class="btn btn-lift" type="button" (click)="confirmLift()" [disabled]="acting()">{{acting() ? 'Lifting...' : 'Yes'}}</button>
      </div>
    </div>
  </div>

  <!-- Delete confirmation -->
  <div class="modal-backdrop" *ngIf="deleteTarget() as s" (click)="deleteTarget.set(null)">
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="deleteTitle" (click)="$event.stopPropagation()">
      <div class="modal-header"><div><h3 id="deleteTitle">Delete Student Account</h3></div><button class="icon-btn" type="button" (click)="deleteTarget.set(null)">✕</button></div>
      <div class="modal-body">
        <p class="confirm-text">Delete <strong>{{s.displayName}}</strong> permanently?</p>
        <p class="confirm-sub"><strong>{{s.studentId || '—'}}</strong> · {{s.email}}</p>
        <p class="confirm-sub">All related data will be removed: tasks, notes, enrollments, calendar highlights, study posts, notifications, and the Gmail lookup.</p>
        <p class="confirm-sub muted">The Firebase Auth account itself cannot be removed from the browser; remove it in the Firebase Console if needed.</p>
        <p class="error" *ngIf="actionError()">{{actionError()}}</p>
      </div>
      <div class="modal-footer">
        <button class="btn btn-outline" type="button" (click)="deleteTarget.set(null)" [disabled]="acting()">Cancel</button>
        <button class="btn btn-danger" type="button" (click)="confirmDelete()" [disabled]="acting()">{{acting() ? 'Deleting...' : 'Delete Account'}}</button>
      </div>
    </div>
  </div>

  <!-- Success -->
  <div class="modal-backdrop" *ngIf="successDialog() as d" (click)="successDialog.set(null)">
    <div class="modal modal-confirm" (click)="$event.stopPropagation()">
      <div class="modal-body success-body">
        <span class="success-ico" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="m5 12 4 4 10-10"/></svg>
        </span>
        <h3>{{d.title}}</h3>
        <p class="confirm-sub">{{d.message}}</p>
      </div>
      <div class="modal-footer center"><button class="btn btn-primary" type="button" (click)="successDialog.set(null)">OK</button></div>
    </div>
  </div>
  `,
  styles: [`
    :host { display:flex; flex-direction:column; height:100%; min-height:0; box-sizing:border-box; padding:22px; border-radius:24px; background:radial-gradient(70% 45% at 55% 100%, rgba(29,70,168,.9) 0%, transparent 70%), radial-gradient(45% 55% at 100% 85%, rgba(49,35,122,.9) 0%, transparent 70%), linear-gradient(180deg,#121c42 0%,#152459 55%,#16295f 100%); }

    /* ---------- Search & filters ---------- */
    .filters {
      flex:0 0 auto;
      display:grid;
      grid-template-columns:repeat(4,minmax(0,1fr));
      gap:14px;
      padding:18px;
      margin-bottom:14px;
      background:#fff;
      border:1px solid #e2e9f2;
      border-radius:14px;
      box-shadow:0 1px 2px rgba(15,23,42,.04), 0 12px 28px -24px rgba(15,23,42,.4);
    }
    .filters:hover, .table-card:hover { transform:none; box-shadow:0 1px 2px rgba(15,23,42,.04), 0 12px 28px -24px rgba(15,23,42,.4); }
    .search-row { grid-column:1 / -1; display:flex; align-items:flex-end; gap:12px; }
    .search-row .field { flex:1 1 auto; min-width:0; }

    .filters .field { gap:6px; min-width:0; }
    .filters .field label { font-size:.7rem; font-weight:600; letter-spacing:.01em; color:#64748b; }
    .filters .field input,
    .filters .field select {
      height:42px;
      padding:0 12px;
      border:1px solid #d6e0ec;
      border-radius:9px;
      background-color:#fff;
      color:#1e2f45;
      font-size:.83rem;
      transition:border-color .15s ease, box-shadow .15s ease;
    }
    .filters .field input::placeholder { color:#a3b1c2; }
    .filters .field input:hover,
    .filters .field select:hover { border-color:#bfd0e6; }
    .filters .field input:focus,
    .filters .field select:focus { outline:0; border-color:#2563eb; box-shadow:0 0 0 3px rgba(37,99,235,.12); }
    .filters .field select {
      -webkit-appearance:none;
      appearance:none;
      padding-right:34px;
      background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
      background-repeat:no-repeat;
      background-position:right 12px center;
      background-size:14px;
      cursor:pointer;
    }
    .search-row input[type="search"] {
      padding-left:38px;
      background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='11' cy='11' r='7'/%3E%3Cpath d='m20 20-3.2-3.2'/%3E%3C/svg%3E");
      background-repeat:no-repeat;
      background-position:12px center;
      background-size:16px;
    }
    .search-row input[type="search"]:focus {
      background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%232563eb' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='11' cy='11' r='7'/%3E%3Cpath d='m20 20-3.2-3.2'/%3E%3C/svg%3E");
    }
    .refresh-btn {
      flex:0 0 42px; width:42px; height:42px;
      display:grid; place-items:center;
      border:1px solid #d6e0ec; border-radius:9px;
      background:#fff; color:#2563eb;
      box-shadow:0 1px 2px rgba(15,23,42,.04);
      transition:background .15s ease, border-color .15s ease, color .15s ease;
    }
    .refresh-btn:hover:not(:disabled) { background:#eff4ff; border-color:#bfd3f2; }
    .refresh-btn:disabled { opacity:.6; cursor:not-allowed; }
    .refresh-btn svg { width:18px; height:18px; fill:none; stroke:currentColor; stroke-width:1.9; stroke-linecap:round; stroke-linejoin:round; }
    .refresh-btn.spinning svg { animation:spin .9s linear infinite; }
    @keyframes spin { to { transform:rotate(360deg); } }

    /* ---------- Table card ---------- */
    .table-card {
      flex:1 1 auto; min-height:0;
      display:flex; flex-direction:column;
      padding:0; overflow:hidden;
      background:#fff;
      border:1px solid #e2e9f2;
      border-radius:14px;
      box-shadow:0 1px 2px rgba(15,23,42,.04), 0 12px 28px -24px rgba(15,23,42,.4);
    }
    .table-meta { flex:0 0 auto; display:flex; align-items:center; justify-content:space-between; gap:1rem; padding:16px 18px; border-bottom:1px solid #edf1f6; background:#fff; }
    .table-heading { display:flex; flex-direction:column; gap:2px; min-width:0; }
    .table-title { font-size:.95rem; font-weight:650; letter-spacing:-.01em; color:#15283f; }
    .table-sub { font-size:.75rem; line-height:1.45; color:#7b8ba0; }
    .table-count { flex:0 0 auto; padding:4px 10px; border-radius:999px; background:#f1f5f9; color:#52657a; font-size:.71rem; font-weight:650; white-space:nowrap; }
    .table-wrap { flex:1 1 auto; min-height:0; overflow:auto; }
    .table-wrap thead th { position:sticky; top:0; z-index:2; }

    .directory-table { width:100%; min-width:760px; table-layout:fixed; border-collapse:separate; border-spacing:0; }
    .directory-table col.col-student { width:42%; }
    .directory-table col.col-program { width:30%; }
    .directory-table col.col-account { width:20%; }
    .directory-table col.col-view { width:8%; }
    .directory-table th {
      padding:11px 18px;
      background:#f8fafc;
      border-bottom:1px solid #e6ecf3;
      color:#64748b;
      font-size:.66rem; font-weight:700;
      letter-spacing:.08em; text-transform:uppercase;
      text-align:left; white-space:nowrap;
    }
    .directory-table th.view-head { text-align:right; }
    .directory-table td { padding:13px 18px; border-bottom:1px solid #eff3f8; vertical-align:middle; }
    .directory-table tbody tr:last-child td { border-bottom:0; }
    .directory-table tbody tr.row-click { cursor:pointer; }
    .directory-table tbody tr.row-click:hover td { background:#f8fbff; }
    .directory-table tbody tr.row-click:focus-within td { background:#f8fbff; }

    /* ---------- Student cell ---------- */
    .student-cell { display:flex; align-items:center; gap:12px; min-width:0; }
    .avatar {
      width:38px; height:38px; flex:0 0 38px;
      border-radius:50%; overflow:hidden;
      display:grid; place-items:center;
      background:linear-gradient(135deg,#e8f0fe,#dbeafe);
      border:1px solid #d3e1f5;
      color:#2563eb; font-size:.72rem; font-weight:750; letter-spacing:.03em;
    }
    .avatar.lg { width:56px; height:56px; flex:0 0 56px; font-size:.95rem; background:linear-gradient(135deg,#dbeafe,#bfdbfe); border:2px solid #fff; box-shadow:0 0 0 1px #d3e1f5, 0 10px 20px rgba(37,99,235,.14); }
    .avatar img { width:100%; height:100%; object-fit:cover; display:block; }
    .student-meta { display:flex; flex-direction:column; gap:2px; min-width:0; }
    .name-row { display:flex; align-items:center; gap:8px; min-width:0; }
    .name { font-size:.875rem; font-weight:600; color:#15283f; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .tail { flex:0 0 auto; padding:1px 6px; border-radius:5px; background:#eff4ff; color:#2563eb; font-size:.64rem; font-weight:700; font-variant-numeric:tabular-nums; }
    .student-id { font-size:.7rem; font-weight:600; letter-spacing:.04em; color:#7b8ba0; font-variant-numeric:tabular-nums; }
    .student-email { font-size:.73rem; color:#8b99ad; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }

    /* ---------- Program ---------- */
    .program { display:block; font-size:.84rem; font-weight:600; color:#2b4058; }
    .program-meta { display:block; margin-top:3px; font-size:.73rem; color:#8494aa; }

    /* ---------- Status & row action ---------- */
    .status-pill {
      display:inline-flex; align-items:center; gap:6px;
      padding:4px 10px 4px 9px; border-radius:999px;
      font-size:.7rem; font-weight:600; white-space:nowrap;
      background:#ecfdf3; color:#15803d; border:1px solid #d1fae5;
    }
    .status-pill i { width:6px; height:6px; border-radius:50%; background:currentColor; opacity:.85; }
    .status-pill.suspended { background:#fef2f2; color:#b91c1c; border-color:#fee2e2; }
    .status-pill.sm { margin-left:8px; padding:2px 8px; font-size:.65rem; }

    .view-cell { text-align:right; }
    .chevron {
      display:inline-grid; place-items:center;
      width:30px; height:30px; border-radius:9px;
      background:#f1f5f9; border:1px solid #e6ecf3;
      color:#64748b; font-size:1rem; font-weight:700; line-height:1;
      transition:background .15s ease, color .15s ease, border-color .15s ease, transform .15s ease;
    }
    .directory-table tbody tr.row-click:hover .chevron { background:#eff4ff; border-color:#cfe0fa; color:#2563eb; transform:translateX(1px); }

    .empty-state { padding:44px 16px; text-align:center; font-size:.84rem; color:#8494aa; }

    /* ---------- Detail dialog ---------- */
    .modal-wide { position:relative; display:flex; flex-direction:column; width:min(600px,100%); max-width:600px; padding:0; overflow:hidden; border-radius:16px; max-height:calc(100dvh - 2rem); }
    .modal-wide .modal-close { position:absolute; top:1rem; right:1rem; z-index:3; width:32px; height:32px; display:grid; place-items:center; border:1px solid #e2eaf5; border-radius:9px; background:#fff; color:#7a8aa1; font-size:.95rem; line-height:1; cursor:pointer; box-shadow:0 1px 2px rgba(15,35,70,.05); transition:background .15s ease, border-color .15s ease, color .15s ease; }
    .modal-wide .modal-close:hover { background:#fef2f2; border-color:#fecaca; color:#b91c1c; }
    .modal-wide .modal-close:focus-visible { outline:2px solid #93c5fd; outline-offset:2px; }
    .view-head { position:relative; flex:0 0 auto; display:flex; align-items:center; gap:1rem; padding:1.55rem 4.2rem 1.35rem 1.75rem; background:linear-gradient(180deg,#f6faff,#ffffff); border-bottom:1px solid #eef3f9; }
    .view-head::before { content:""; position:absolute; inset:0 0 auto; height:3px; background:linear-gradient(90deg,#93c5fd,#2563eb 55%,#1d4ed8); }
    .view-copy { min-width:0; }
    .view-eyebrow { margin:0 0 .18rem; font-size:.61rem; font-weight:800; letter-spacing:.12em; text-transform:uppercase; color:#7c93b3; }
    .view-head h3 { margin:0; font-size:1.34rem; letter-spacing:-.025em; color:#10233d; }
    .view-sub { display:flex; align-items:center; flex-wrap:wrap; margin:.32rem 0 0; font-size:.8rem; color:#64748b; }
    .detail-body { flex:1 1 auto; overflow-y:auto; padding:1.2rem 1.75rem 1.15rem; }
    .block-title { margin:0 0 .15rem; font-size:.62rem; font-weight:800; letter-spacing:.11em; text-transform:uppercase; color:#93a1b5; }
    .detail-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); column-gap:1.75rem; }
    .detail-item { display:flex; flex-direction:column; gap:.18rem; padding:.72rem 0; border-bottom:1px dashed #edf3fa; }
    .detail-item:nth-last-child(-n+2) { border-bottom:0; }
    .detail-item .k { font-size:.61rem; font-weight:800; letter-spacing:.08em; text-transform:uppercase; color:#8a98ac; }
    .detail-item strong { font-size:.89rem; line-height:1.4; color:#182f4c; }
    .detail-item strong.wrap { word-break:break-word; }
    .bio-block { margin-top:.85rem; padding:.8rem .9rem; border:1px solid #fecaca; border-radius:12px; background:#fff7f7; }
    .bio-block .k { display:block; font-size:.61rem; font-weight:800; letter-spacing:.08em; text-transform:uppercase; color:#b91c1c; margin-bottom:.35rem; }
    .bio-block p { margin:0; font-size:.85rem; line-height:1.55; color:#182f4c; }
    .modal-wide .modal-actions { flex:0 0 auto; display:flex; align-items:center; justify-content:flex-end; flex-wrap:wrap; gap:.6rem; margin:0; padding:1rem 1.75rem 1.25rem; border-top:1px solid #eef3f9; background:#fbfdff; }
    .modal-wide .modal-actions .btn { padding:.62rem 1rem; font-size:.85rem; border-radius:10px; }
    .modal-wide .modal-actions .btn svg { width:15px; height:15px; fill:none; stroke:currentColor; stroke-width:1.9; stroke-linecap:round; stroke-linejoin:round; }
    .btn-suspend { background:#fff1f2; color:#be123c; border-color:#fecdd3; }
    .btn-suspend:hover:not(:disabled) { background:#ffe4e6; border-color:#fda4af; color:#9f1239; }
    .btn-lift { background:#ecfdf5; color:#047857; border-color:#a7f3d0; }
    .btn-lift:hover:not(:disabled) { background:#d1fae5; border-color:#6ee7b7; color:#065f46; }

    .target-card { display:flex; align-items:center; gap:.7rem; padding:.75rem .85rem; border:1px solid #e3ebf6; border-radius:12px; background:#fbfdff; margin-bottom:1rem; }
    .target-card strong { display:block; font-size:.9rem; color:#152c4a; }
    .target-card small { display:block; margin-top:.12rem; font-size:.76rem; color:#8494aa; }
    .req { font-weight:600; color:#94a3b8; text-transform:none; letter-spacing:0; }
    .counter { font-size:.74rem; font-weight:600; color:#b91c1c; }
    .counter.ok { color:#15803d; }
    .confirm-text { margin:0 0 .35rem; font-size:1.05rem; font-weight:600; color:#152c4a; }
    .confirm-sub { margin:0; font-size:.86rem; color:#64748b; }
    .success-body { display:flex; flex-direction:column; align-items:center; text-align:center; gap:6px; padding:24px 24px 4px; }
    .success-ico { width:36px; height:36px; display:grid; place-items:center; border-radius:50%; background:#ecfdf3; color:#15803d; }
    .success-ico svg { width:17px; height:17px; fill:none; stroke:currentColor; stroke-width:2.2; stroke-linecap:round; stroke-linejoin:round; }
    .success-body h3 { margin:6px 0 0; font-size:1rem; font-weight:650; letter-spacing:-.012em; color:#15283f; }
    .modal-footer.center { justify-content:center; }
    .btn-danger { background:#dc2626; border:1px solid #dc2626; color:#fff; }
    .btn-danger:hover:not(:disabled) { background:#b91c1c; border-color:#b91c1c; }

    /* ---------- Responsive ---------- */
    @media (max-width:1100px){ .filters{grid-template-columns:repeat(2,minmax(0,1fr));} }
    @media (max-width:900px){ :host{height:auto; overflow:visible;} .table-card{display:block; overflow:visible;} .table-wrap{max-height:min(560px,62vh);} }
    @media (max-width:700px){
      .filters{grid-template-columns:1fr; padding:14px;}
      .search-row{align-items:stretch;}
      .detail-grid{grid-template-columns:1fr;}
      .table-meta{align-items:flex-start; flex-direction:column; gap:8px; padding:14px;}
      .directory-table th, .directory-table td{padding-left:14px; padding-right:14px;}
      .view-head{padding:1.3rem 3.6rem 1.15rem 1.25rem;}
      .detail-body{padding:1.05rem 1.25rem;}
      .modal-wide .modal-actions{padding:.9rem 1.25rem 1.1rem;}
      .detail-item{border-bottom:1px dashed #edf3fa;}
      .detail-item:last-child{border-bottom:0;}
    }
  `]
})
export class AdminDirectoryComponent implements OnInit {
  courses = [...COURSES]; years = YEAR_LEVELS; sections = SECTIONS;
  students = signal<StudentProfile[]>([]);
  loading = signal(true); acting = signal(false); actionError = signal('');
  fCourse = ''; fYear = ''; fSection = ''; fStatus = ''; search = '';
  detailTarget = signal<StudentProfile | null>(null);
  suspendTarget = signal<StudentProfile | null>(null);
  liftTarget = signal<StudentProfile | null>(null);
  deleteTarget = signal<StudentProfile | null>(null);
  successDialog = signal<SuccessDialog | null>(null);
  suspendReason = '';

  filtered = computed(() => {
    const q = this.search.trim().toLowerCase();
    const list = this.students().filter(s => {
      const matchesSearch = !q || [
        s.displayName, s.email, s.course, s.yearLevel, s.section, s.studentId,
      ].some(value => (value || '').toString().toLowerCase().includes(q));
      const matchesStatus = !this.fStatus ||
        (this.fStatus === 'suspended' ? s.status === 'suspended' : s.status !== 'suspended');
      return matchesSearch &&
        (!this.fCourse || s.course === this.fCourse) &&
        (!this.fYear || s.yearLevel === this.fYear) &&
        (!this.fSection || s.section === this.fSection) &&
        matchesStatus;
    });
    return list.sort((a, b) => this.tailNumber(a) - this.tailNumber(b) || (a.displayName || '').localeCompare(b.displayName || ''));
  });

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
  apply() { this.students.set([...this.students()]); }
  initials(name: string) { const parts = (name || '').trim().split(/\s+/).filter(Boolean); if (!parts.length) return '?'; if (parts.length === 1) return parts[0].slice(0,2).toUpperCase(); return (parts[0][0] + parts[parts.length-1][0]).toUpperCase(); }
  joined(ts?: number) { if (!ts) return '—'; const d = new Date(ts); return isNaN(d.getTime()) ? '—' : d.toLocaleDateString(undefined, { year:'numeric', month:'short', day:'numeric' }); }

  tail(s: StudentProfile): string {
    const digits = (s.studentId || '').replace(/\D/g, '');
    return digits ? digits.slice(-3).padStart(3, '0') : '—';
  }
  private tailNumber(s: StudentProfile): number {
    const digits = (s.studentId || '').replace(/\D/g, '');
    return digits ? (parseInt(digits.slice(-3), 10) || 0) : 9999;
  }

  openDetail(s: StudentProfile) { this.actionError.set(''); this.detailTarget.set(s); }
  closeSuspend() { if (!this.acting()) { this.suspendTarget.set(null); this.actionError.set(''); } }
  closeLift() { if (!this.acting()) { this.liftTarget.set(null); this.actionError.set(''); } }

  openSuspend(s: StudentProfile) {
    this.detailTarget.set(null);
    this.suspendReason = '';
    this.actionError.set('');
    this.suspendTarget.set(s);
  }

  async confirmSuspend() {
    const target = this.suspendTarget();
    if (!target) return;
    const reason = this.suspendReason.trim();
    if (reason.length < 10) {
      this.actionError.set('Please enter a suspension reason with at least 10 characters.');
      return;
    }
    this.acting.set(true); this.actionError.set('');
    try {
      await this.data.suspendStudent(target.uid, reason);
      const name = target.displayName;
      this.suspendTarget.set(null);
      await this.load();
      this.successDialog.set({ title: 'Student suspended', message: `${name} has been suspended successfully.` });
    } catch (e: any) {
      this.actionError.set(e?.message || 'Failed to suspend student.');
    } finally {
      this.acting.set(false);
    }
  }

  openLift(s: StudentProfile) {
    this.detailTarget.set(null);
    this.actionError.set('');
    this.liftTarget.set(s);
  }
  async confirmLift() {
    const target = this.liftTarget();
    if (!target) return;
    this.acting.set(true); this.actionError.set('');
    try {
      await this.data.liftSuspension(target.uid);
      const name = target.displayName;
      this.liftTarget.set(null);
      await this.load();
      this.successDialog.set({ title: 'Suspension lifted', message: `${name} can use the student portal again.` });
    } catch (e: any) {
      this.actionError.set(e?.message || 'Failed to lift suspension.');
    } finally {
      this.acting.set(false);
    }
  }

  openDelete(s: StudentProfile) {
    this.detailTarget.set(null);
    this.actionError.set('');
    this.deleteTarget.set(s);
  }
  async confirmDelete() {
    const target = this.deleteTarget();
    if (!target) return;
    this.acting.set(true); this.actionError.set('');
    try {
      await this.data.deleteStudentAccount(target);
      this.deleteTarget.set(null);
      await this.load();
      this.successDialog.set({ title: 'Student account deleted', message: `${target.displayName} and all related data have been removed.` });
    } catch (e: any) {
      this.actionError.set(e?.message || 'Failed to delete student account.');
    } finally {
      this.acting.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.successDialog()) { this.successDialog.set(null); return; }
    if (this.suspendTarget()) { this.closeSuspend(); return; }
    if (this.liftTarget()) { this.closeLift(); return; }
    if (this.deleteTarget()) { this.deleteTarget.set(null); }
    if (this.detailTarget()) { this.detailTarget.set(null); }
  }
}