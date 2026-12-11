import { Component, HostListener, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { DataService } from '../../../core/services/data.service';
import { Note, Subject } from '../../../core/models';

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
    <section class="card panel edit-card" *ngIf="editing()">
      <h2>Edit note</h2>
      <form class="form" (ngSubmit)="saveEdit()">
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
          <textarea [(ngModel)]="form.content" name="editContent" rows="10" placeholder="Write your note..."></textarea>
        </div>
        <p class="error" *ngIf="error()">{{error()}}</p>
        <div class="form-actions">
          <button class="btn btn-primary" type="submit" [disabled]="saving()">{{saving() ? 'Saving…' : 'Save changes'}}</button>
          <button class="btn btn-outline" type="button" (click)="cancelEdit()">Cancel</button>
        </div>
      </form>
    </section>

    <div class="note-layout" *ngIf="!editing()">
      <article class="card doc">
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

  <!-- Delete confirmation -->
  <div class="modal-backdrop" *ngIf="confirming() && note() as n" (click)="cancelDelete()">
    <div class="confirm" role="dialog" aria-modal="true" aria-labelledby="deleteNoteTitle" (click)="$event.stopPropagation()">
      <div class="confirm-head">
        <span class="trash" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M4 7h16"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M6 7l1 13h10l1-13"/><path d="M9 7V4h6v3"/></svg>
        </span>
        <div>
          <h3 id="deleteNoteTitle">Delete note?</h3>
          <p>Are you sure you want to delete this? This action cannot be undone.</p>
        </div>
        <button class="x" type="button" (click)="cancelDelete()" aria-label="Close">×</button>
      </div>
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
  `,
  styles: [`
    :host { display:block; }
    .crumb { display:flex; justify-content:space-between; align-items:center; gap:1rem; flex-wrap:wrap; margin-bottom:1rem; }
    .back { display:inline-flex; align-items:center; gap:.4rem; font-size:.82rem; font-weight:600; color:#4b6485; text-decoration:none; }
    .back:hover { color:#1d4ed8; }
    .back svg { width:15px; height:15px; fill:none; stroke:currentColor; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; }
    .crumb-actions { display:flex; gap:.5rem; }
    .btn-sm { padding:.45rem .75rem; font-size:.82rem; border-radius:9px; }

    .panel { padding:1.2rem; }
    .state { padding:2.4rem; text-align:center; }
    .state h2 { margin:0 0 .4rem; }
    .state p { margin:0 0 1rem; }
    .state:hover { transform:none; }

    .note-layout { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,300px); gap:1rem; align-items:start; }

    .doc { padding:2rem 2.2rem 2.4rem; }
    .doc:hover { transform:none; box-shadow:var(--shadow); }
    .doc-tags { display:flex; gap:.4rem; flex-wrap:wrap; margin-bottom:.9rem; }
    .tag-subject { font-size:.66rem; font-weight:700; letter-spacing:.06em; text-transform:uppercase; color:#3563a8; background:#eef4fe; padding:.22rem .5rem; border-radius:5px; }
    .tag-module { font-size:.66rem; font-weight:700; letter-spacing:.05em; text-transform:uppercase; color:#6b7c92; background:#f1f5fa; padding:.22rem .5rem; border-radius:5px; }
    .doc h1 { margin:0; font-size:1.9rem; line-height:1.2; letter-spacing:-.03em; color:#10233d; }
    .doc-sub { margin:.35rem 0 0; font-size:.9rem; color:#64748b; }
    .doc-meta { display:flex; flex-wrap:wrap; gap:.4rem; margin-top:.75rem; padding-bottom:1.1rem; border-bottom:1px solid #eef3f9; font-size:.76rem; color:#8a98ac; }
    .doc-body { margin-top:1.3rem; }
    .doc-body p { margin:0 0 1rem; font-size:.95rem; line-height:1.75; color:#334155; white-space:pre-wrap; }
    .doc-body p:last-child { margin-bottom:0; }
    .doc-empty { color:#94a3b8; font-style:italic; }

    .side { display:flex; flex-direction:column; gap:1rem; }
    .side .panel { padding:1.15rem 1.2rem; }
    .side .panel:hover { transform:none; box-shadow:var(--shadow); }
    .side h3 { margin:0 0 .85rem; font-size:.95rem; letter-spacing:-.01em; }
    .details { margin:0; display:flex; flex-direction:column; gap:.7rem; }
    .details div { display:flex; flex-direction:column; gap:.1rem; }
    .details dt { font-size:.68rem; font-weight:700; text-transform:uppercase; letter-spacing:.05em; color:#93a1b5; }
    .details dd { margin:0; font-size:.85rem; color:#334155; }

    .related { display:flex; flex-direction:column; gap:.55rem; }
    .related-item { display:flex; flex-direction:column; gap:.12rem; padding:.6rem .7rem; border:1px solid #e8eff8; border-radius:9px; text-decoration:none; transition:border-color .15s ease, background .15s ease; }
    .related-item:hover { border-color:#cfe0f7; background:#f8fbff; }
    .r-module { font-size:.62rem; font-weight:700; letter-spacing:.05em; text-transform:uppercase; color:#7b8ca1; }
    .related-item strong { font-size:.83rem; color:#152b47; }
    .related-item small { font-size:.7rem; color:#a3b0c1; }

    .edit-card { padding:1.6rem 1.8rem; }
    .edit-card:hover { transform:none; box-shadow:var(--shadow); }
    .edit-card h2 { margin:0 0 1.1rem; font-size:1.2rem; letter-spacing:-.02em; }
    .form { display:flex; flex-direction:column; gap:.85rem; }
    .field-grid { display:grid; grid-template-columns:1fr 1fr; gap:.85rem; }
    .form-actions { display:flex; gap:.5rem; flex-wrap:wrap; margin-top:.2rem; }

    .modal-backdrop { z-index:120; }
    .confirm { width:min(460px,100%); background:#fff; border:1px solid #e3ebf6; border-radius:16px; padding:1.4rem 1.5rem 1.3rem; box-shadow:0 24px 60px rgba(8,20,40,.3); }
    .confirm-head { display:flex; gap:.8rem; align-items:flex-start; }
    .trash { width:38px; height:38px; flex:0 0 38px; border-radius:10px; background:#fdeeec; color:#b3261e; display:grid; place-items:center; }
    .trash svg { width:18px; height:18px; fill:none; stroke:currentColor; stroke-width:1.7; stroke-linecap:round; stroke-linejoin:round; }
    .confirm-head h3 { margin:0; font-size:1.05rem; }
    .confirm-head p { margin:.3rem 0 0; font-size:.82rem; line-height:1.5; color:#5b708c; }
    .x { margin-left:auto; border:0; background:none; font-size:1.2rem; line-height:1; color:#93a1b5; cursor:pointer; padding:.1rem .2rem; }
    .confirm-summary { margin-top:1rem; padding:.75rem .85rem; border:1px solid #e3ebf6; border-radius:10px; background:#fbfcfe; }
    .confirm-summary strong { display:block; font-size:.9rem; color:#152b47; }
    .confirm-summary span { display:block; margin-top:.15rem; font-size:.76rem; color:#8a98ac; }
    .confirm-actions { display:flex; justify-content:flex-end; gap:.5rem; margin-top:1.1rem; }
    .btn-danger-solid { background:#dc2626; color:#fff; border-color:#dc2626; }
    .btn-danger-solid:hover:not(:disabled) { background:#b91c1c; border-color:#b91c1c; }

    @media (max-width: 980px) { .note-layout { grid-template-columns:1fr; } }
    @media (max-width: 620px) { .doc { padding:1.4rem 1.25rem 1.8rem; } .doc h1 { font-size:1.5rem; } .field-grid { grid-template-columns:1fr; } }
  `]
})
export class StudentNoteComponent implements OnInit {
  private id = '';
  allNotes = signal<Note[]>([]);
  subjects = signal<Subject[]>([]);
  loading = signal(true);
  editing = signal(false);
  saving = signal(false);
  confirming = signal(false);
  deleting = signal(false);
  error = signal('');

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
    if (this.confirming()) this.cancelDelete();
    else if (this.editing()) this.cancelEdit();
  }

  async load() {
    this.loading.set(true);
    try {
      const uid = this.auth.profile()?.uid;
      const [notes, subjects] = await Promise.all([
        uid ? this.data.getNotes(uid) : Promise.resolve<Note[]>([]),
        this.data.getSubjects().catch(() => []),
      ]);
      this.allNotes.set(notes);
      this.subjects.set(subjects);
    } catch {
      this.allNotes.set([]);
    } finally {
      this.loading.set(false);
    }
  }

  startEdit() {
    const n = this.note();
    if (!n) return;
    this.form = { subjectId: n.subjectId, moduleTag: n.moduleTag, title: n.title, content: n.content };
    this.error.set('');
    this.editing.set(true);
  }

  cancelEdit() {
    this.editing.set(false);
    this.error.set('');
  }

  async saveEdit() {
    const n = this.note();
    if (!n) return;
    this.error.set('');
    if (!this.form.subjectId || !this.form.title.trim() || !this.form.moduleTag.trim()) {
      this.error.set('Subject, module tag, and title are required.');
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

  subjectCode(id: string) { return this.subjects().find(s => s.id === id)?.code || 'Note'; }
  subjectName(id: string) { return this.subjects().find(s => s.id === id)?.name || 'Unknown subject'; }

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
