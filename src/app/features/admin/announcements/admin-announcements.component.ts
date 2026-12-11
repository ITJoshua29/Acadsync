import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { DataService } from '../../../core/services/data.service';
import { NoticeService } from '../../../core/services/notice.service';
import { Announcement, AnnouncementComment, StudentProfile } from '../../../core/models';

@Component({
  selector: 'app-admin-announcements',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <div class="layout">
    <section class="card panel compose">
      <h3>Compose post</h3>
      <div class="field"><label>Title</label><input [(ngModel)]="form.title" name="title" placeholder="e.g. Exam schedule update" /></div>
      <div class="field"><label>Message</label><textarea [(ngModel)]="form.content" name="content" rows="5" placeholder="Write your announcement..."></textarea></div>
      <p class="error" *ngIf="error()">{{error()}}</p>
      <div class="actions">
        <button class="btn btn-primary" type="button" (click)="post()" [disabled]="saving()">{{saving() ? 'Posting...' : 'Post announcement'}}</button>
      </div>
    </section>

    <section class="card panel list">
      <div class="list-head"><h3>Published posts</h3><span class="muted">{{items().length}} total</span></div>
      <div class="empty" *ngIf="loading()">Loading...</div>
      <div class="empty" *ngIf="!loading() && !items().length">No announcements yet.</div>
      <article class="ann" *ngFor="let a of items()" [class.open]="isExpanded(a.id)">
        <div class="ann-head">
          <div class="ann-author">
            <div class="avatar">
              <img *ngIf="authorPhoto(a)" [src]="authorPhoto(a)" alt="" />
              <ng-container *ngIf="!authorPhoto(a)">{{initials(a.authorName)}}</ng-container>
            </div>
            <div class="ann-author-meta">
              <strong>{{a.authorName}}</strong>
              <span class="ann-meta">{{a.authorRole === 'admin' ? 'Administrator' : 'Student'}} · {{date(a.createdAt)}}</span>
            </div>
          </div>
          <div class="ann-actions">
            <button class="btn btn-outline btn-sm" type="button" (click)="startEdit(a)" *ngIf="editingId() !== a.id">Edit</button>
            <button class="btn btn-ghost-danger btn-sm" type="button" (click)="remove(a)" [disabled]="deleting()===a.id">Delete</button>
          </div>
        </div>

        <button class="ann-title-btn" type="button" (click)="toggle(a.id)" [attr.aria-expanded]="isExpanded(a.id)" *ngIf="editingId() !== a.id">
          <span class="ann-title">{{a.title}}</span>
          <svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
        </button>

        <div class="ann-body" *ngIf="isExpanded(a.id)">
          <div class="edit-form" *ngIf="editingId() === a.id; else viewBody">
            <div class="field">
              <label>Title</label>
              <input [(ngModel)]="editForm.title" [name]="'et_' + a.id" />
            </div>
            <div class="field">
              <label>Message</label>
              <textarea [(ngModel)]="editForm.content" [name]="'ec_' + a.id" rows="5"></textarea>
            </div>
            <div class="edit-actions">
              <button class="btn btn-outline btn-sm" type="button" (click)="cancelEdit()">Cancel</button>
              <button class="btn btn-primary btn-sm" type="button" (click)="saveEdit(a)" [disabled]="editSaving()">{{editSaving() ? 'Saving...' : 'Save changes'}}</button>
            </div>
          </div>
          <ng-template #viewBody>
            <p class="ann-content">{{a.content}}</p>
          </ng-template>

          <div class="comment-section" *ngIf="editingId() !== a.id">
            <div class="comment-input">
              <div class="avatar sm">
                <img *ngIf="auth.profile()?.photoURL" [src]="auth.profile()?.photoURL" alt="" />
                <ng-container *ngIf="!auth.profile()?.photoURL">{{initials(auth.profile()?.displayName || 'A')}}</ng-container>
              </div>
              <input [(ngModel)]="newComment[a.id]" [name]="'c_' + a.id" placeholder="Write a comment..." (keyup.enter)="postComment(a.id, null)" />
              <button class="btn btn-primary btn-sm" type="button" (click)="postComment(a.id, null)" [disabled]="posting()===a.id">Post</button>
            </div>
            <div class="comments" *ngIf="commentsOf(a.id).length">
              <div class="comment" *ngFor="let c of topLevel(a.id)">
                <div class="comment-main">
                  <div class="avatar sm">
                    <img *ngIf="photoOf(c)" [src]="photoOf(c)" alt="" />
                    <ng-container *ngIf="!photoOf(c)">{{initials(c.authorName)}}</ng-container>
                  </div>
                  <div class="bubble">
                    <div class="bubble-head">
                      <strong>{{c.authorName}}</strong>
                      <span class="meta">{{date(c.createdAt)}}</span>
                      <button class="link" (click)="removeComment(c)">Delete</button>
                    </div>
                    <p>{{c.content}}</p>
                    <button class="link reply-btn" (click)="toggleReply(c.id)">Reply</button>
                  </div>
                </div>
                <div class="reply-input" *ngIf="replyingTo() === c.id">
                  <input [(ngModel)]="replyText" [name]="'r_' + c.id" placeholder="Write a reply..." (keyup.enter)="postComment(a.id, c.id)" />
                  <button class="btn btn-primary btn-sm" type="button" (click)="postComment(a.id, c.id)" [disabled]="posting()===a.id">Reply</button>
                  <button class="btn btn-outline btn-sm" type="button" (click)="cancelReply()">Cancel</button>
                </div>
                <div class="replies" *ngIf="repliesOf(a.id, c.id).length">
                  <div class="comment reply" *ngFor="let r of repliesOf(a.id, c.id)">
                    <div class="comment-main">
                      <div class="avatar sm">
                        <img *ngIf="photoOf(r)" [src]="photoOf(r)" alt="" />
                        <ng-container *ngIf="!photoOf(r)">{{initials(r.authorName)}}</ng-container>
                      </div>
                      <div class="bubble">
                        <div class="bubble-head">
                          <strong>{{r.authorName}}</strong>
                          <span class="meta">{{date(r.createdAt)}}</span>
                          <button class="link" (click)="removeComment(r)">Delete</button>
                        </div>
                        <p>{{r.content}}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </article>
    </section>
  </div>
  `,
  styles: [`
    .head-row { display:flex; justify-content:space-between; align-items:flex-start; gap:1rem; margin-bottom:1.5rem; flex-wrap:wrap; }
    .head-row h1 { margin:0; font-size:2rem; letter-spacing:-.03em; } .head-row p { margin:.4rem 0 0; }
    .eyebrow { color:var(--primary); font-weight:700; text-transform:uppercase; letter-spacing:.08em; font-size:.75rem; margin:0 0 .4rem; }
    .layout { display:flex; flex-direction:column; gap:1rem; }
    .panel { padding:1.25rem; } h3 { margin:0 0 1rem; }
    .field { display:flex; flex-direction:column; gap:.3rem; margin-bottom:.8rem; }
    .field label { font-size:.72rem; font-weight:700; letter-spacing:.06em; text-transform:uppercase; color:#3b5b85; }
    .field input, .field textarea { border:1px solid #dbe6f5; border-radius:10px; padding:.6rem .8rem; font:inherit; }
    .field textarea { resize:vertical; }
    .actions { display:flex; justify-content:flex-end; }
    .list-head { display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem; }
    .empty { padding:1.2rem; text-align:center; color:#8a98ac; }
    .ann { border:1px solid #e3ebf6; border-radius:14px; padding:1.1rem 1.2rem; margin-bottom:1rem; background:#fff; box-shadow:0 1px 2px rgba(15,23,42,.03); transition:border-color .15s, box-shadow .15s; }
    .ann.open { border-color:#c7daf4; box-shadow:0 2px 8px rgba(15,23,42,.05); }
    .ann-head { display:flex; justify-content:space-between; align-items:flex-start; gap:1rem; margin-bottom:.75rem; }
    .ann-actions { display:flex; gap:.5rem; align-items:center; flex-shrink:0; }
    .edit-form { border:1px solid #dbe6f5; border-radius:12px; padding:1rem; background:#fbfdff; }
    .edit-form .field { margin-bottom:.75rem; }
    .edit-actions { display:flex; justify-content:flex-end; gap:.5rem; }
    .ann-author { display:flex; align-items:center; gap:.7rem; min-width:0; }
    .ann-author-meta { display:flex; flex-direction:column; min-width:0; }
    .ann-author-meta strong { font-size:.92rem; color:#10233d; line-height:1.2; }
    .ann-meta { font-size:.74rem; color:#8a98ac; margin-top:.15rem; }
    .ann-title-btn { width:100%; display:flex; align-items:center; justify-content:space-between; gap:.75rem; background:#f8fbff; border:1px solid #e6eef8; border-radius:10px; padding:.7rem .85rem; text-align:left; cursor:pointer; color:inherit; font:inherit; }
    .ann-title-btn:hover { background:#f1f7ff; border-color:#cfe0f5; }
    .ann-title-btn:hover .ann-title { color:#2563eb; }
    .ann-title-btn:focus-visible { outline:2px solid #93c5fd; outline-offset:2px; }
    .ann-title { font-size:1rem; font-weight:700; color:#10233d; line-height:1.4; }
    .chevron { width:18px; height:18px; flex:0 0 18px; color:#64748b; transition:transform .18s ease; }
    .ann.open .chevron { transform:rotate(180deg); color:#2563eb; }
    .ann-body { margin-top:.85rem; }
    .ann-content { margin:0 0 1rem; font-size:.92rem; line-height:1.65; color:#334c6b; white-space:pre-wrap; }
    .btn-ghost-danger { background:#fff; border:1px solid #f1d0d0; color:#b91c1c; font-weight:600; }
    .btn-ghost-danger:hover:not(:disabled) { background:#fef2f2; border-color:#fca5a5; }
    .btn-sm { padding:.35rem .6rem; font-size:.78rem; }
    .error { color:#b3261e; font-size:.82rem; }
    .comment-section { border-top:1px solid #eef2f8; padding-top:1rem; }
    .comment-input, .reply-input { display:flex; gap:.5rem; align-items:center; margin-bottom:.8rem; }
    .comment-input input, .reply-input input { flex:1; padding:.55rem .8rem; border:1px solid #dbe6f5; border-radius:999px; font:inherit; font-size:.85rem; }
    .comment-input input:focus, .reply-input input:focus { outline:0; border-color:#93c5fd; box-shadow:0 0 0 3px rgba(37,99,235,.12); }
    .comments { display:flex; flex-direction:column; gap:.7rem; }
    .comment { display:flex; flex-direction:column; gap:.35rem; }
    .comment-main { display:flex; gap:.6rem; align-items:flex-start; }
    .avatar { width:40px; height:40px; border-radius:50%; background:linear-gradient(135deg,#60a5fa,#2563eb); color:#fff; display:grid; place-items:center; font-weight:700; font-size:.82rem; flex:0 0 40px; overflow:hidden; }
    .avatar img { width:100%; height:100%; object-fit:cover; display:block; border-radius:50%; }
    .avatar.sm { width:32px; height:32px; font-size:.72rem; flex:0 0 32px; }
    .bubble { flex:1; min-width:0; background:#f5f8fd; border:1px solid #e3ebf6; border-radius:12px; padding:.55rem .8rem; }
    .bubble-head { display:flex; align-items:center; gap:.5rem; flex-wrap:wrap; margin-bottom:.2rem; }
    .bubble-head strong { font-size:.82rem; color:#1e3a8a; }
    .bubble-head .meta { font-size:.7rem; color:#8a98ac; }
    .bubble-head .link { background:none; border:0; color:#b91c1c; font-size:.7rem; cursor:pointer; padding:0; }
    .bubble p { margin:0; font-size:.85rem; line-height:1.5; color:#334c6b; white-space:pre-wrap; }
    .reply-btn { background:none; border:0; color:#2563eb; font-size:.72rem; font-weight:600; cursor:pointer; padding:.2rem 0 0; }
    .replies { margin-left:2.4rem; margin-top:.4rem; display:flex; flex-direction:column; gap:.5rem; }
    .comment.reply .bubble { background:#eef4ff; }
    .link { background:none; border:0; color:#2563eb; font-size:.72rem; cursor:pointer; }
    @media (max-width:900px){ .layout{gap:.85rem;} }
  `]
})
export class AdminAnnouncementsComponent implements OnInit {
  items = signal<Announcement[]>([]);
  loading = signal(true);
  saving = signal(false);
  deleting = signal<string | null>(null);
  error = signal('');
  form = { title: '', content: '' };
  editingId = signal<string | null>(null);
  editForm = { title: '', content: '' };
  editSaving = signal(false);

  comments = signal<Record<string, AnnouncementComment[]>>({});
  /** uid -> profile photo URL, so older comments still show the author's picture. */
  private photoMap = new Map<string, string>();
  newComment: Record<string, string> = {};
  replyText = '';
  replyingTo = signal<string | null>(null);
  posting = signal<string | null>(null);
  expanded = signal<Set<string>>(new Set());

  constructor(private data: DataService, public auth: AuthService, private notice: NoticeService) {}
  async ngOnInit() { await this.load(); }
  async load() {
    this.loading.set(true);
    try {
      const [anns, students] = await Promise.all([this.data.getAnnouncements(), this.data.getStudents()]);
      this.items.set(anns);
      this.photoMap = new Map(students.map(s => [s.uid, s.photoURL || '']));
      const me = this.auth.profile();
      if (me?.photoURL) this.photoMap.set(me.uid, me.photoURL);
      const map: Record<string, AnnouncementComment[]> = {};
      await Promise.all(anns.map(async a => { map[a.id] = await this.data.getAnnouncementComments(a.id); }));
      this.comments.set(map);
    } finally { this.loading.set(false); }
  }
  async post() {
    if (!this.form.title.trim() || !this.form.content.trim()) { this.error.set('Title and message are required.'); return; }
    this.saving.set(true); this.error.set('');
    try {
      const created = await this.data.createAnnouncement({
        title: this.form.title.trim(),
        content: this.form.content.trim(),
        authorId: this.auth.profile()!.uid,
        authorName: this.auth.profile()!.displayName,
        authorPhotoURL: this.auth.profile()?.photoURL || '',
        authorRole: 'admin',
        createdAt: Date.now(),
      });
      // notify all approved students
      try {
        const students = await this.data.getStudents();
        await Promise.all(students.filter(s => s.status === 'approved').map(s =>
          this.data.createInboxItem({
            recipientUid: s.uid,
            type: 'announcement',
            title: 'New announcement: ' + this.form.title.trim(),
            body: this.form.content.trim().slice(0, 140),
            refId: created.id,
            read: false,
            createdAt: Date.now(),
          })
        ));
      } catch { /* notification is best-effort */ }
      this.form = { title: '', content: '' };
      this.notice.success('Announcement posted.');
      await this.load();
    } catch (e: any) { this.error.set(e?.message || 'Failed to post.'); }
    finally { this.saving.set(false); }
  }
  async remove(a: Announcement) {
    if (!confirm('Are you sure you want to delete this?')) return;
    this.deleting.set(a.id);
    try { await this.data.deleteAnnouncement(a.id); await this.load(); }
    catch (e: any) { this.error.set(e?.message || 'Failed to delete.'); }
    finally { this.deleting.set(null); }
  }
  startEdit(a: Announcement) {
    this.editingId.set(a.id);
    this.editForm = { title: a.title, content: a.content };
    this.expanded.update(s => new Set(s).add(a.id));
    this.error.set('');
  }
  cancelEdit() {
    this.editingId.set(null);
    this.editForm = { title: '', content: '' };
  }
  async saveEdit(a: Announcement) {
    const title = this.editForm.title.trim();
    const content = this.editForm.content.trim();
    if (!title || !content) { this.error.set('Title and message are required.'); return; }
    this.editSaving.set(true);
    this.error.set('');
    try {
      await this.data.updateAnnouncement(a.id, { title, content, updatedAt: Date.now() });
      this.editingId.set(null);
      this.notice.success('Announcement updated.');
      await this.load();
    } catch (e: any) {
      this.error.set(e?.message || 'Failed to update announcement.');
    } finally {
      this.editSaving.set(false);
    }
  }
  toggle(id: string) {
    this.expanded.update(s => {
      const next = new Set(s);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }
  isExpanded(id: string) { return this.expanded().has(id); }
  commentsOf(id: string) { return this.comments()[id] || []; }
  topLevel(id: string) { return this.commentsOf(id).filter(c => !c.parentId); }
  repliesOf(annId: string, parentId: string) { return this.commentsOf(annId).filter(c => c.parentId === parentId); }
  toggleReply(id: string) { this.replyingTo.set(this.replyingTo() === id ? null : id); this.replyText = ''; }
  cancelReply() { this.replyingTo.set(null); this.replyText = ''; }
  async postComment(annId: string, parentId: string | null) {
    const text = parentId ? this.replyText : (this.newComment[annId] || '');
    if (!text.trim()) return;
    this.posting.set(annId);
    try {
      await this.data.createAnnouncementComment({
        announcementId: annId,
        parentId,
        authorId: this.auth.profile()!.uid,
        authorName: this.auth.profile()!.displayName,
        authorPhotoURL: this.auth.profile()?.photoURL || '',
        content: text.trim(),
        createdAt: Date.now(),
      });
      if (parentId) { this.replyText = ''; this.replyingTo.set(null); }
      else { this.newComment[annId] = ''; }
      const updated = await this.data.getAnnouncementComments(annId);
      this.comments.update(m => ({ ...m, [annId]: updated }));
    } catch { /* ignore */ }
    finally { this.posting.set(null); }
  }
  async removeComment(c: AnnouncementComment) {
    if (!confirm('Are you sure you want to delete this?')) return;
    try {
      await this.data.deleteAnnouncementComment(c.id);
      const updated = await this.data.getAnnouncementComments(c.announcementId);
      this.comments.update(m => ({ ...m, [c.announcementId]: updated }));
    } catch { /* ignore */ }
  }
  initials(name: string) {
    const parts = (name || 'A').trim().split(/\s+/).filter(Boolean);
    const first = parts[0]?.[0] || 'A';
    const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
    return (first + last).toUpperCase();
  }
  /** Resolve a comment author's picture: stored on the comment, else from profiles. */
  photoOf(c: AnnouncementComment) {
    return c.authorPhotoURL || this.photoMap.get(c.authorId) || '';
  }
  /** Resolve an announcement author's picture: stored on the announcement, else from profiles. */
  authorPhoto(a: Announcement) {
    return a.authorPhotoURL || this.photoMap.get(a.authorId) || '';
  }
  date(ts: number) { return new Date(ts).toLocaleString(); }
}
