import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { DataService } from '../../../core/services/data.service';
import { Note, Subject } from '../../../core/models';

@Component({
  selector: 'app-student-notes',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
  <div class="head">
    <button class="btn btn-primary" style="margin-left:auto" type="button" (click)="toggleForm()">{{showForm() ? 'Close' : 'New note'}}</button>
  </div>

  <section class="card panel form-card" *ngIf="showForm()">
    <h3>New note</h3>
    <form class="form" (ngSubmit)="create()">
      <div class="field-grid">
        <div class="field">
          <label>Subject</label>
          <select [(ngModel)]="form.subjectId" name="noteSubject">
            <option value="">Select subject</option>
            <option *ngFor="let s of subjects()" [value]="s.id">{{s.code}} — {{s.name}}</option>
          </select>
        </div>
        <div class="field">
          <label>Module tag</label>
          <input [(ngModel)]="form.moduleTag" name="noteModule" placeholder="Module 1" />
        </div>
      </div>
      <div class="field">
        <label>Title</label>
        <input [(ngModel)]="form.title" name="noteTitle" placeholder="Note title" />
      </div>
      <div class="field">
        <label>Content</label>
        <textarea [(ngModel)]="form.content" name="noteContent" rows="6" placeholder="Write your note..."></textarea>
      </div>
      <p class="error" *ngIf="error()">{{error()}}</p>
      <div class="form-actions">
        <button class="btn btn-primary" type="submit" [disabled]="saving()">{{saving() ? 'Saving…' : 'Add note'}}</button>
        <button class="btn btn-outline" type="button" (click)="toggleForm()">Cancel</button>
      </div>
    </form>
  </section>

  <div class="toolbar">
    <input class="search" [(ngModel)]="search" placeholder="Search notes by title or content..." />
    <select [(ngModel)]="subjectFilter" aria-label="Filter by subject">
      <option value="">All subjects</option>
      <option *ngFor="let s of subjectOptions()" [value]="s.id">{{s.code}}</option>
    </select>
    <span class="count">{{filteredNotes.length}} note{{filteredNotes.length===1?'':'s'}}</span>
  </div>

  <div class="notes-grid" *ngIf="filteredNotes.length; else emptyState">
    <a class="note-card" *ngFor="let n of filteredNotes" [routerLink]="['/student/notes', n.id]">
      <div class="note-card-top">
        <span class="note-subject">{{subjectCode(n.subjectId)}}</span>
        <span class="note-module">{{n.moduleTag}}</span>
      </div>
      <strong class="note-title">{{n.title}}</strong>
      <p class="note-snippet">{{snippet(n.content)}}</p>
      <div class="note-foot">
        <span>{{date(n.updatedAt || n.createdAt)}}</span>
      </div>
    </a>
  </div>

  <ng-template #emptyState>
    <div class="empty-state">
      <p *ngIf="notes().length">No notes match your search or subject filter.</p>
      <ng-container *ngIf="!notes().length">
        <p>You have not created any notes yet.</p>
        <button class="btn btn-primary" type="button" (click)="showForm.set(true)">Create your first note</button>
      </ng-container>
    </div>
  </ng-template>
  `,
  styles: [`
    .head { display:flex; justify-content:space-between; align-items:flex-end; gap:1rem; flex-wrap:wrap; margin-bottom:1.25rem; }
    .eyebrow { margin:0 0 .35rem; font-size:.68rem; font-weight:700; letter-spacing:.1em; text-transform:uppercase; color:#7c8ba1; }
    .head h1 { margin:0; font-size:1.55rem; letter-spacing:-.03em; color:#10233d; }
    .head .muted { margin:.35rem 0 0; font-size:.88rem; }
    .head .btn { flex:0 0 auto; padding:.65rem 1rem; font-size:.85rem; border-radius:10px; }

    .panel { padding:1.25rem; }
    .form-card { margin-bottom:1rem; }
    .form-card:hover { transform:none; box-shadow:var(--shadow); }
    .form-card h3 { margin:0 0 1rem; font-size:1.05rem; }
    .form { display:flex; flex-direction:column; gap:.85rem; }
    .field-grid { display:grid; grid-template-columns:1fr 1fr; gap:.85rem; }
    .form-actions { display:flex; gap:.5rem; flex-wrap:wrap; }

    .toolbar { display:flex; align-items:center; gap:.6rem; flex-wrap:wrap; padding:.75rem .9rem; background:#fff; border:1px solid #e3ebf6; border-radius:12px; margin-bottom:1rem; }
    .toolbar .search { flex:1 1 240px; min-width:180px; padding:.55rem .7rem; border:1px solid #d7e2f0; border-radius:8px; font:inherit; font-size:.85rem; }
    .toolbar select { padding:.55rem .6rem; border:1px solid #d7e2f0; border-radius:8px; background:#fff; font:inherit; font-size:.83rem; color:#334c6b; }
    .toolbar .search:focus, .toolbar select:focus { outline:0; border-color:#93b8e8; box-shadow:0 0 0 3px rgba(37,99,235,.1); }
    .count { margin-left:auto; font-size:.74rem; font-weight:600; color:#93a1b5; }

    .notes-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(260px,1fr)); gap:.85rem; }
    .note-card { display:flex; flex-direction:column; gap:.4rem; padding:1rem 1.05rem; border:1px solid #e3ebf6; border-radius:12px; background:#fff; text-decoration:none; transition:border-color .15s ease, box-shadow .15s ease, transform .15s ease; }
    .note-card:hover { border-color:#cfe0f7; box-shadow:0 10px 24px rgba(15,35,70,.07); transform:translateY(-2px); }
    .note-card-top { display:flex; align-items:center; gap:.4rem; flex-wrap:wrap; }
    .note-subject { font-size:.64rem; font-weight:700; letter-spacing:.05em; text-transform:uppercase; color:#3563a8; background:#eef4fe; padding:.16rem .42rem; border-radius:5px; }
    .note-module { font-size:.66rem; font-weight:600; color:#6b7c92; background:#f1f5fa; padding:.16rem .42rem; border-radius:5px; }
    .note-title { font-size:.98rem; letter-spacing:-.01em; color:#152b47; }
    .note-snippet { margin:0; font-size:.82rem; line-height:1.55; color:#7b8ca1; display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden; }
    .note-foot { display:flex; align-items:center; justify-content:space-between; gap:.5rem; margin-top:auto; padding-top:.6rem; font-size:.72rem; color:#a3b0c1; }


    .empty-state { padding:2.5rem 1.5rem; text-align:center; background:#fff; border:1px dashed #d3e0f2; border-radius:14px; }
    .empty-state p { margin:0 0 .9rem; font-size:.86rem; line-height:1.6; color:#8494aa; }

    @media (max-width:620px){ .head{align-items:flex-start;} .head .btn{width:100%;} .field-grid{grid-template-columns:1fr;} .count{margin-left:0;} }
  `]
})
export class StudentNotesComponent implements OnInit {
  notes = signal<Note[]>([]);
  subjects = signal<Subject[]>([]);
  loading = signal(true);
  showForm = signal(false);
  saving = signal(false);
  error = signal('');

  search = '';
  subjectFilter = '';
  form = { subjectId: '', moduleTag: '', title: '', content: '' };

  subjectOptions = computed(() =>
    [...this.subjects()].sort((a, b) => a.code.localeCompare(b.code))
  );

  get filteredNotes(): Note[] {
    const q = this.search.toLowerCase().trim();
    return this.notes()
      .filter(n => !this.subjectFilter || n.subjectId === this.subjectFilter)
      .filter(n => !q || [n.title, n.content, n.moduleTag].some(v => (v || '').toLowerCase().includes(q)))
      .sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt));
  }

  constructor(public auth: AuthService, private data: DataService) {}

  async ngOnInit() { await this.load(); }

  async load() {
    this.loading.set(true);
    try {
      const uid = this.auth.profile()?.uid;
      const profile = this.auth.studentProfile();
      const [notes, matched] = await Promise.all([
        uid ? this.data.getNotes(uid) : Promise.resolve<Note[]>([]),
        profile
          ? this.data.getSubjectsFor(profile.course, profile.yearLevel, profile.semester || '1st Semester').catch(() => [] as Subject[])
          : Promise.resolve<Subject[]>([]),
      ]);
      let subjects = matched;
      if (!subjects.length) subjects = await this.data.getSubjects().catch(() => [] as Subject[]);
      this.notes.set(notes);
      this.subjects.set(subjects);
      this.form.subjectId = this.form.subjectId || subjects[0]?.id || '';
    } catch {
      this.notes.set([]);
    } finally {
      this.loading.set(false);
    }
  }

  toggleForm() {
    this.showForm.set(!this.showForm());
    this.error.set('');
    if (!this.showForm()) this.resetForm();
  }

  private resetForm() {
    this.form = { subjectId: this.subjects()[0]?.id || '', moduleTag: '', title: '', content: '' };
  }

  async create() {
    this.error.set('');
    const uid = this.auth.profile()?.uid;
    if (!uid || !this.form.subjectId || !this.form.title.trim() || !this.form.moduleTag.trim()) {
      this.error.set('Subject, module tag, and title are required.');
      return;
    }
    this.saving.set(true);
    try {
      await this.data.createNote({
        subjectId: this.form.subjectId,
        studentId: uid,
        moduleTag: this.form.moduleTag.trim(),
        title: this.form.title.trim(),
        content: this.form.content.trim(),
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
      this.showForm.set(false);
      this.resetForm();
      await this.load();
    } catch (e: any) {
      this.error.set(e?.message || 'Failed to save the note.');
    } finally {
      this.saving.set(false);
    }
  }

  subjectCode(id: string) { return this.subjects().find(s => s.id === id)?.code || 'Note'; }

  snippet(content: string) {
    const text = (content || '').replace(/\s+/g, ' ').trim();
    if (!text) return 'No content yet.';
    return text.length > 140 ? text.slice(0, 140).trimEnd() + '…' : text;
  }

  date(ts: number) {
    return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }
}
