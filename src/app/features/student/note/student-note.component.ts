import { Component, HostListener, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { DataService } from '../../../core/services/data.service';
import { Note, Subject, isApprovedEnrollment } from '../../../core/models';

@Component({
  selector: 'app-student-note',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
  <div class="crumb">
    <a class="back" routerLink="/student/dashboard">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5"/><path d="m11 18-6-6 6-6"/></svg>
      Back to dashboard
    </a>
    <div class="crumb-actions" *ngIf="note() && !editing()">
      <button class="btn btn-outline btn-sm" type="button" (click)="startEdit()">Edit note</button>
      <button class="btn btn-danger btn-sm" type="button" (click)="askDelete()">Delete</button>
    </div>
  </div>

  <div class="card panel state" *ngIf="loading()">
    <p class="muted">Loading note…</p>
  </div>

  <div class="card panel state" *ngIf="!loading() && !note()">
    <h2>Note not found</h2>
    <p class="muted">This note may have been deleted or belongs to another account.</p>
    <a class="btn btn-primary" routerLink="/student/dashboard">Back to dashboard</a>
  </div>

  <ng-container *ngIf="!loading() && note() as n">
    <div class="note-layout">
      <article class="card doc">
        <header class="doc-head">
          <div class="doc-tags">
            <span class="tag-subject">{{subjectCode(n.subjectId)}}</span>
            <span class="tag-module">{{n.moduleTag}}</span>
          </div>
          <h1>{{n.title}}</h1>
          <p class="doc-sub">{{subjectName(n.subjectId)}}</p>
          <div class="doc-meta">
            <span>{{words(n.content)}} words</span>
            <span>·</span>
            <span>{{readTime(n.content)}} min read</span>
            <span>·</span>
            <span>Updated {{date(n.updatedAt || n.createdAt)}}</span>
          </div>
        </header>
        <div class="doc-body">
          <p *ngFor="let para of paragraphs(n.content)">{{para}}</p>
          <p class="doc-empty" *ngIf="!n.content.trim()">This note has no content yet. Click Edit note to add some.</p>
        </div>
      </article>

      <aside class="side">
        <section class="card panel">
          <h3>Note details</h3>
          <dl class="details">
            <div><dt>Subject</dt><dd>{{subjectName(n.subjectId)}}</dd></div>
            <div><dt>Module</dt><dd>{{n.moduleTag}}</dd></div>
            <div><dt>Created</dt><dd>{{date(n.createdAt)}}</dd></div>
            <div><dt>Last updated</dt><dd>{{date(n.updatedAt || n.createdAt)}}</dd></div>
          </dl>
        </section>

        <section class="card panel" *ngIf="related().length">
          <h3>More in {{subjectCode(n.subjectId)}}</h3>
          <div class="related">
            <a class="related-item" *ngFor="let r of related()" [routerLink]="['/student/notes', r.id]">
              <span class="r-module">{{r.moduleTag}}</span>
              <strong>{{r.title}}</strong>
              <small>{{date(r.updatedAt || r.createdAt)}}</small>
            </a>
          </div>
        </section>
      </aside>
    </div>
  </ng-container>

  <!-- Edit note -->
  <div class="modal-backdrop edit-backdrop" *ngIf="editing() && note() as n" (click)="cancelEdit()">
    <section class="edit-modal" role="dialog" aria-modal="true" aria-labelledby="editNoteTitle" (click)="$event.stopPropagation()">
      <header class="edit-head">
        <h3 id="editNoteTitle">Edit note</h3>
        <button class="x" type="button" (click)="cancelEdit()" aria-label="Close">
          <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
      </header>
      <form (ngSubmit)="saveEdit()">
        <div class="edit-body">
          <div class="field-grid">
            <div class="field">
              <label>Subject</label>
              <select [(ngModel)]="form.subjectId" name="editSubject">
                <option *ngFor="let s of subjects()" [value]="s.id">{{s.code}} — {{s.name}}</option>
              </select>
            </div>
            <div class="field">
              <label>Module tag</label>
              <input [(ngModel)]="form.moduleTag" name="editModule" placeholder="Module 1" />
            </div>
          </div>
          <div class="field">
            <label>Title</label>
            <input [(ngModel)]="form.title" name="editTitle" placeholder="Note title" />
          </div>
          <div class="field">
            <label>Content</label>
            <textarea [(ngModel)]="form.content" name="editContent" rows="8" placeholder="Write your note..."></textarea>
          </div>
          <p class="error" *ngIf="error()">{{error()}}</p>
        </div>
        <footer class="edit-foot">
          <button class="btn btn-outline" type="button" (click)="cancelEdit()" [disabled]="saving()">Cancel</button>
          <button class="btn btn-primary" type="submit" [disabled]="saving()">{{saving() ? 'Saving…' : 'Save changes'}}</button>
        </footer>
      </form>
    </section>
  </div>

  <!-- Delete confirmation -->
  <div class="modal-backdrop" *ngIf="confirming() && note() as n" (click)="cancelDelete()">
    <div class="confirm" role="dialog" aria-modal="true" aria-labelledby="deleteNoteTitle" (click)="$event.stopPropagation()">
      <header class="confirm-head">
        <h3 id="deleteNoteTitle">Delete note?</h3>
        <button class="x" type="button" (click)="cancelDelete()" aria-label="Close">
          <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
      </header>
      <div class="confirm-summary">
        <strong>{{n.title}}</strong>
        <span>{{subjectName(n.subjectId)}} · {{n.moduleTag}}</span>
      </div>
      <div class="confirm-actions">
        <button class="btn btn-outline" type="button" (click)="cancelDelete()">Cancel</button>
        <button class="btn btn-danger-solid" type="button" [disabled]="deleting()" (click)="confirmDelete()">{{deleting() ? 'Deleting…' : 'Delete note'}}</button>
      </div>
    </div>
  </div>

  <!-- Validation alert -->
  <div class="alert-backdrop" *ngIf="notice()" (click)="closeNotice()">
    <div class="alert-box" role="alertdialog" aria-modal="true" aria-labelledby="noteAlertTitle" (click)="$event.stopPropagation()">
      <span class="alert-icon" aria-hidden="true">!</span>
      <div class="alert-copy">
        <h3 id="noteAlertTitle">Complete the note details</h3>
        <p>{{notice()}}</p>
      </div>
      <button class="btn btn-primary alert-ok" type="button" (click)="closeNotice()">Got it</button>
    </div>
  </div>
  `,
  styles: [`
    :host { display:block; }
    .crumb { display:flex; justify-content:space-between; align-items:center; gap:1rem; flex-wrap:wrap; margin-bottom:1rem; }
    .back { display:inline-flex; align-items:center; gap:.42rem; padding:.44rem .72rem; border:1px solid #e3ebf6; border-radius:9px; background:#fff; font-size:.8rem; font-weight:600; color:#4b6485; text-decoration:none; box-shadow:0 1px 2px rgba(15,35,70,.04); transition:border-color .15s ease, color .15s ease, box-shadow .15s ease; }
    .back:hover { color:#1d4ed8; border-color:#c6dcf7; box-shadow:0 6px 14px rgba(15,35,70,.07); }
    .back svg { width:15px; height:15px; fill:none; stroke:currentColor; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; }
    .crumb-actions { display:flex; gap:.5rem; }
    .btn-sm { padding:.45rem .75rem; font-size:.82rem; border-radius:9px; }

    .panel { padding:1.2rem; }
    .state { padding:2.4rem; text-align:center; }
    .state h2 { margin:0 0 .4rem; }
    .state p { margin:0 0 1rem; }
    .state:hover { transform:none; }

    .note-layout { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,300px); gap:1rem; align-items:start; }

    .doc { position:relative; overflow:hidden; padding:0; }
    .doc::before { content:""; position:absolute; left:0; right:0; top:0; height:3px; background:linear-gradient(90deg,#93c5fd,#2563eb 55%,#1d4ed8); }
    .doc:hover { transform:none; box-shadow:var(--shadow); }
    .doc-head { padding:1.8rem 2.1rem 1.25rem; background:linear-gradient(180deg,#f7faff,#ffffff); border-bottom:1px solid #eef3f9; }
    .doc-tags { display:flex; gap:.4rem; flex-wrap:wrap; margin-bottom:.9rem; }
    .tag-subject { font-size:.65rem; font-weight:800; letter-spacing:.06em; text-transform:uppercase; color:#fff; background:linear-gradient(135deg,#2563eb,#1d4ed8); padding:.22rem .5rem; border-radius:5px; box-shadow:0 4px 10px rgba(37,99,235,.22); }
    .tag-module { font-size:.65rem; font-weight:700; letter-spacing:.05em; text-transform:uppercase; color:#5b708c; background:#eef3fa; padding:.22rem .5rem; border-radius:5px; }
    .doc h1 { margin:0; font-size:1.95rem; line-height:1.2; letter-spacing:-.03em; color:#10233d; }
    .doc-sub { margin:.35rem 0 0; font-size:.9rem; color:#64748b; }
    .doc-meta { display:flex; flex-wrap:wrap; gap:.4rem; margin-top:.8rem; font-size:.75rem; color:#8a98ac; }
    .doc-body { padding:1.45rem 2.1rem 2.3rem; }
    .doc-body p { margin:0 0 1rem; font-size:.95rem; line-height:1.78; color:#334155; white-space:pre-wrap; }
    .doc-body p:first-child { margin-top:0; }
    .doc-body p:last-child { margin-bottom:0; }
    .doc-empty { color:#94a3b8; font-style:italic; }

    .side { display:flex; flex-direction:column; gap:1rem; }
    .side .panel { padding:1.15rem 1.2rem; border-radius:14px; }
    .side .panel:hover { transform:none; box-shadow:var(--shadow); }
    .side h3 { margin:0 0 .7rem; font-size:.92rem; letter-spacing:-.01em; color:#10233d; }
    .details { margin:0; display:flex; flex-direction:column; }
    .details div { display:flex; align-items:baseline; justify-content:space-between; gap:1rem; padding:.52rem 0; border-bottom:1px dashed #eef3f9; }
    .details div:last-child { border-bottom:0; padding-bottom:0; }
    .details dt { flex:0 0 auto; font-size:.64rem; font-weight:800; text-transform:uppercase; letter-spacing:.06em; color:#93a1b5; }
    .details dd { margin:0; min-width:0; font-size:.82rem; text-align:right; color:#334155; overflow-wrap:anywhere; }

    .related { display:flex; flex-direction:column; gap:.55rem; }
    .related-item { position:relative; display:flex; flex-direction:column; gap:.12rem; padding:.62rem .72rem; border:1px solid #e8eff8; border-radius:10px; background:#fbfdff; text-decoration:none; transition:border-color .15s ease, background .15s ease, transform .15s ease, box-shadow .15s ease; }
    .related-item:hover { border-color:#c6dcf7; background:#f6faff; transform:translateY(-1px); box-shadow:0 8px 16px rgba(15,35,70,.06); }
    .r-module { font-size:.61rem; font-weight:800; letter-spacing:.05em; text-transform:uppercase; color:#3563a8; }
    .related-item strong { font-size:.83rem; line-height:1.35; color:#152b47; }
    .related-item small { font-size:.69rem; color:#a3b0c1; }

    .edit-backdrop { z-index:121; }
    .edit-modal { width:min(600px,100%); max-height:calc(100dvh - 3rem); display:flex; flex-direction:column; overflow:hidden; border-radius:12px; border:1px solid #dbe3ee; background:#fff; box-shadow:0 24px 56px -16px rgba(15,23,42,.32); animation:pop-in .16s ease-out; }
    .edit-head { display:flex; align-items:center; justify-content:space-between; gap:1rem; padding:20px 24px 14px; border-bottom:1px solid #edf1f6; }
    .edit-head h3 { margin:0; font-size:1rem; font-weight:650; letter-spacing:-.012em; color:#15283f; }
    .edit-body { display:flex; flex-direction:column; gap:1rem; padding:16px 24px 20px; overflow-y:auto; }
    .edit-foot { display:flex; justify-content:flex-end; gap:.6rem; padding:14px 24px 18px; border-top:1px solid #edf1f6; background:#fafbfd; }
    .edit-foot .btn { padding:.6rem 1rem; border-radius:8px; font-size:.84rem; font-weight:600; }
    .edit-foot .btn-primary { background:#2563eb; box-shadow:none; }
    .edit-foot .btn-primary:hover:not(:disabled) { background:#1d4ed8; box-shadow:none; }
    .form { display:flex; flex-direction:column; gap:.85rem; }
    .field-grid { display:grid; grid-template-columns:1fr 1fr; gap:.85rem; }
    .form-actions { display:flex; gap:.5rem; flex-wrap:wrap; margin-top:.2rem; }

    .modal-backdrop { z-index:120; }
    .confirm { width:min(400px,100%); background:#fff; border:1px solid #dbe3ee; border-radius:12px; padding:20px 24px; box-shadow:0 24px 56px -16px rgba(15,23,42,.32); animation:pop-in .16s ease-out; }
    .confirm-head { display:flex; align-items:center; justify-content:space-between; gap:1rem; }
    .confirm-head h3 { margin:0; font-size:1rem; font-weight:650; letter-spacing:-.012em; color:#15283f; }
    .x { flex:0 0 auto; width:28px; height:28px; margin-right:-4px; display:grid; place-items:center; border:0; border-radius:6px; background:transparent; color:#8796aa; cursor:pointer; }
    .x:hover { background:#f1f5f9; color:#334155; }
    .x svg { width:15px; height:15px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; }
    .confirm-summary { margin-top:14px; padding:10px 12px; border:1px solid #e3eaf3; border-radius:8px; background:#fafbfc; }
    .confirm-summary strong { display:block; font-size:.84rem; font-weight:600; color:#1e334a; }
    .confirm-summary span { display:block; margin-top:2px; font-size:.72rem; color:#7c8ba0; }
    .confirm-actions { display:flex; justify-content:flex-end; gap:8px; margin-top:18px; }
    .confirm-actions .btn { padding:.6rem 1rem; border-radius:8px; font-size:.84rem; font-weight:600; }
    .btn-danger-solid { background:#dc2626; color:#fff; border-color:#dc2626; }
    .btn-danger-solid:hover:not(:disabled) { background:#b91c1c; border-color:#b91c1c; }
    @keyframes pop-in { from { opacity:0; transform:translateY(4px); } to { opacity:1; transform:none; } }

    .alert-backdrop { position:fixed; inset:0; z-index:130; display:flex; align-items:center; justify-content:center; padding:1.5rem; background:rgba(9,20,40,.5); backdrop-filter:blur(3px); animation:fade-in .18s ease; }
    .alert-box { width:min(400px,100%); display:flex; flex-direction:column; align-items:center; gap:.75rem; padding:1.5rem 1.5rem 1.25rem; border-radius:16px; background:#fff; text-align:center; box-shadow:0 30px 80px rgba(8,20,40,.42); animation:pop-in .2s cubic-bezier(.2,.9,.3,1); }
    .alert-icon { width:44px; height:44px; display:grid; place-items:center; border-radius:50%; background:#fef2f2; color:#dc2626; font-size:1.45rem; font-weight:800; line-height:1; }
    .alert-copy h3 { margin:0 0 .3rem; font-size:1rem; letter-spacing:-.01em; color:#152b47; }
    .alert-copy p { margin:0; font-size:.84rem; line-height:1.55; color:#64748b; }
    .alert-ok { margin-top:.35rem; min-width:130px; justify-content:center; }
    @keyframes fade-in { from { opacity:0; } to { opacity:1; } }

    @media (max-width: 980px) { .note-layout { grid-template-columns:1fr; } }
    @media (max-width: 620px) { .doc-head { padding:1.45rem 1.25rem 1.1rem; } .doc-body { padding:1.2rem 1.25rem 1.8rem; } .doc h1 { font-size:1.5rem; } .field-grid { grid-template-columns:1fr; } }
  `]
})
export class StudentNoteComponent implements OnInit {
  private id = '';
  allNotes = signal<Note[]>([]);
  allSubjects = signal<Subject[]>([]);
  subjects = signal<Subject[]>([]);
  loading = signal(true);
  editing = signal(false);
  saving = signal(false);
  confirming = signal(false);
  deleting = signal(false);
  error = signal('');
  notice = signal('');

  form = { subjectId: '', moduleTag: '', title: '', content: '' };

  note = computed(() => this.allNotes().find(n => n.id === this.id) ?? null);

  related = computed(() => {
    const n = this.note();
    if (!n) return [];
    return this.allNotes()
      .filter(x => x.id !== n.id && x.subjectId === n.subjectId)
      .sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt))
      .slice(0, 4);
  });

  constructor(
    public auth: AuthService,
    private data: DataService,
    private route: ActivatedRoute,
    private router: Router,
  ) {}

  async ngOnInit() {
    this.id = this.route.snapshot.paramMap.get('id') || '';
    await this.load();
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.notice()) this.closeNotice();
    else if (this.confirming()) this.cancelDelete();
    else if (this.editing()) this.cancelEdit();
  }

  closeNotice() { this.notice.set(''); }

  async load() {
    this.loading.set(true);
    try {
      const uid = this.auth.profile()?.uid;
      const profile = this.auth.studentProfile();
      const [notes, all, matched, enrollments] = await Promise.all([
        uid ? this.data.getNotes(uid) : Promise.resolve<Note[]>([]),
        this.data.getSubjects().catch(() => []),
        profile
          ? this.data.getSubjectsFor(profile.course, profile.yearLevel, profile.semester || '1st Semester').catch(() => [] as Subject[])
          : Promise.resolve<Subject[]>([]),
        uid ? this.data.getEnrollments(uid).catch(() => []) : Promise.resolve([]),
      ]);
      const enrolledIds = new Set(enrollments.filter(isApprovedEnrollment).map(e => e.subjectId));
      this.allNotes.set(notes);
      this.allSubjects.set(all);
      this.subjects.set(
        matched.filter(s => enrolledIds.has(s.id)).sort((a, b) => a.code.localeCompare(b.code))
      );
    } catch {
      this.allNotes.set([]);
    } finally {
      this.loading.set(false);
    }
  }

  startEdit() {
    const n = this.note();
    if (!n) return;
    if (!this.subjects().some(s => s.id === n.subjectId)) {
      const current = this.allSubjects().find(s => s.id === n.subjectId);
      if (current) this.subjects.update(list => [...list, current]);
    }
    this.form = { subjectId: n.subjectId, moduleTag: n.moduleTag, title: n.title, content: n.content };
    this.error.set('');
    this.notice.set('');
    this.editing.set(true);
  }

  cancelEdit() {
    this.editing.set(false);
    this.error.set('');
    this.notice.set('');
  }

  async saveEdit() {
    const n = this.note();
    if (!n) return;
    this.error.set('');
    if (!this.form.subjectId || !this.form.title.trim() || !this.form.moduleTag.trim()) {
      this.notice.set('Subject, module tag, and title are required.');
      return;
    }
    this.saving.set(true);
    try {
      await this.data.updateNote(n.id, {
        subjectId: this.form.subjectId,
        moduleTag: this.form.moduleTag.trim(),
        title: this.form.title.trim(),
        content: this.form.content.trim(),
        updatedAt: Date.now(),
      } as any);
      await this.load();
      this.editing.set(false);
    } catch (e: any) {
      this.error.set(e?.message || 'Failed to save the note.');
    } finally {
      this.saving.set(false);
    }
  }

  askDelete() { this.confirming.set(true); }
  cancelDelete() { this.confirming.set(false); }

  async confirmDelete() {
    const n = this.note();
    if (!n) return;
    this.deleting.set(true);
    try {
      await this.data.deleteNote(n.id);
      this.router.navigate(['/student/dashboard']);
    } catch (e: any) {
      this.error.set(e?.message || 'Failed to delete the note.');
      this.deleting.set(false);
    }
  }

  subjectCode(id: string) {
    return this.allSubjects().find(s => s.id === id)?.code || this.subjects().find(s => s.id === id)?.code || 'Note';
  }
  subjectName(id: string) {
    return this.allSubjects().find(s => s.id === id)?.name || this.subjects().find(s => s.id === id)?.name || 'Unknown subject';
  }

  paragraphs(content: string): string[] {
    return (content || '').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
  }

  words(content: string) {
    return (content || '').trim().split(/\s+/).filter(Boolean).length;
  }

  readTime(content: string) {
    return Math.max(1, Math.ceil(this.words(content) / 200));
  }

  date(ts: number) {
    return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }
}
