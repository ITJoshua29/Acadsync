import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { DataService } from '../../../core/services/data.service';
import { Announcement, AnnouncementComment } from '../../../core/models';

@Component({
  selector: 'app-student-announcements',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <div class="empty" *ngIf="loading()">Loading announcements...</div>
  <div class="empty" *ngIf="!loading() && !items().length">No announcements yet.</div>

  <article class="ann" *ngFor="let a of items()">
    <div class="ann-head">
      <div class="ann-author">
        <div class="avatar">
          <img *ngIf="a.authorPhotoURL" [src]="a.authorPhotoURL" alt="" />
          <ng-container *ngIf="!a.authorPhotoURL">{{initials(a.authorName)}}</ng-container>
        </div>
        <div>
          <strong>{{a.authorName}}</strong>
          <div class="ann-meta">{{a.authorRole === 'admin' ? 'Administrator' : 'Student'}} · {{date(a.createdAt)}}</div>
        </div>
      </div>
    </div>
    <h3 class="ann-title">{{a.title}}</h3>
    <p class="ann-content">{{a.content}}</p>

    <div class="comment-section">
      <div class="comment-input">
        <div class="avatar sm">
          <img *ngIf="auth.profile()?.photoURL" [src]="auth.profile()?.photoURL" alt="" />
          <ng-container *ngIf="!auth.profile()?.photoURL">{{initials(auth.profile()?.displayName || 'S')}}</ng-container>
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
                <button class="link" *ngIf="c.authorId === auth.profile()?.uid" (click)="removeComment(c)">Delete</button>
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
                    <button class="link" *ngIf="r.authorId === auth.profile()?.uid" (click)="removeComment(r)">Delete</button>
                  </div>
                  <p>{{r.content}}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </article>
  `,
  styles: [`
    .head { margin-bottom:1.5rem; } .eyebrow { color:var(--primary); font-weight:700; text-transform:uppercase; letter-spacing:.08em; font-size:.75rem; margin:0 0 .4rem; } h1{margin:0;font-size:2rem;letter-spacing:-.03em;} .head p{margin:.4rem 0 0;}
    .empty { padding:2rem; text-align:center; color:#8a98ac; border:1px dashed #dbe6f5; border-radius:12px; }
    .ann { border:1px solid #e3ebf6; border-radius:14px; padding:1.2rem 1.3rem; margin-bottom:1.2rem; background:#fff; box-shadow:0 1px 2px rgba(15,23,42,.03); }
    .ann-head { margin-bottom:.6rem; }
    .ann-author { display:flex; gap:.7rem; align-items:center; }
    .avatar { width:40px; height:40px; border-radius:50%; background:linear-gradient(135deg,#60a5fa,#2563eb); color:#fff; display:grid; place-items:center; font-weight:700; font-size:.85rem; flex:0 0 40px; overflow:hidden; }
    .avatar img { width:100%; height:100%; object-fit:cover; display:block; border-radius:50%; }
    .avatar.sm { width:32px; height:32px; font-size:.72rem; flex:0 0 32px; }
    .ann-author strong { display:block; font-size:.9rem; color:#10233d; }
    .ann-meta { font-size:.72rem; color:#8a98ac; }
    .ann-title { margin:.2rem 0 .5rem; font-size:1.15rem; color:#10233d; letter-spacing:-.01em; }
    .ann-content { margin:0 0 1rem; font-size:.92rem; line-height:1.6; color:#334c6b; white-space:pre-wrap; }
    .comment-section { border-top:1px solid #eef2f8; padding-top:1rem; }
    .comment-input, .reply-input { display:flex; gap:.5rem; align-items:center; margin-bottom:.8rem; }
    .comment-input input, .reply-input input { flex:1; padding:.55rem .8rem; border:1px solid #dbe6f5; border-radius:999px; font:inherit; font-size:.85rem; }
    .comment-input input:focus, .reply-input input:focus { outline:0; border-color:#93c5fd; box-shadow:0 0 0 3px rgba(37,99,235,.12); }
    .comments { display:flex; flex-direction:column; gap:.7rem; }
    .comment { display:flex; flex-direction:column; gap:.35rem; }
    .comment-main { display:flex; gap:.6rem; align-items:flex-start; }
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
    .btn-sm { padding:.35rem .6rem; font-size:.78rem; }
  `]
})
export class StudentAnnouncementsComponent implements OnInit {
  items = signal<Announcement[]>([]);
  loading = signal(true);
  comments = signal<Record<string, AnnouncementComment[]>>({});
  /** uid -> profile photo URL, so older comments still show the author's picture. */
  private photoMap = new Map<string, string>();
  newComment: Record<string, string> = {};
  replyText = '';
  replyingTo = signal<string | null>(null);
  posting = signal<string | null>(null);

  constructor(public auth: AuthService, private data: DataService) {}
  async ngOnInit() { await this.load(); }
  async load() {
    this.loading.set(true);
    try {
      // Comments carry their author's photo, so students never need to read
      // other students' private profiles to render the thread.
      const anns = await this.data.getAnnouncements();
      this.items.set(anns);
      const me = this.auth.profile();
      if (me?.photoURL) this.photoMap.set(me.uid, me.photoURL);
      const map: Record<string, AnnouncementComment[]> = {};
      await Promise.all(anns.map(async a => { map[a.id] = await this.data.getAnnouncementComments(a.id); }));
      this.comments.set(map);
    } finally { this.loading.set(false); }
  }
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
      const ann = this.items().find(a => a.id === annId);
      const comment = await this.data.createAnnouncementComment({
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
      // notify admin of the comment
      try {
        const p = this.auth.studentProfile();
        await this.data.createAdminNotification({
          id: `comment_${comment.id}`,
          taskId: annId,
          title: `New comment on "${ann?.title || 'announcement'}"`,
          subjectName: ann?.title || 'Announcement',
          dueDate: '',
          type: 'comment',
          createdAt: Date.now(),
          studentId: this.auth.profile()!.uid,
          course: p?.course || '',
          yearLevel: p?.yearLevel || '',
          section: p?.section || '',
          read: false,
        });
      } catch { /* best-effort */ }
    } catch (e) { /* ignore */ }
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
    const parts = (name || 'S').trim().split(/\s+/).filter(Boolean);
    const first = parts[0]?.[0] || 'S';
    const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
    return (first + last).toUpperCase();
  }
  /** Resolve a comment author's picture: stored on the comment, else from profiles. */
  photoOf(c: AnnouncementComment) {
    return c.authorPhotoURL || this.photoMap.get(c.authorId) || '';
  }
  date(ts: number) { return new Date(ts).toLocaleString(); }
}
