import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { DataService } from '../../../core/services/data.service';
import { StudyMode, StudyPost } from '../../../core/models';

@Component({
  selector: 'app-student-discovery',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
  <section class="filters">
    <input class="search" [(ngModel)]="search" placeholder="Search topic, subject, or student..." />
    <select [(ngModel)]="subjectFilter" aria-label="Filter by subject">
      <option value="">All subjects</option>
      <option *ngFor="let s of subjectOptions()" [value]="s">{{s}}</option>
    </select>
    <select [(ngModel)]="modeFilter" aria-label="Filter by mode">
      <option value="">Any mode</option>
      <option value="online">Online</option>
      <option value="face-to-face">Face-to-face</option>
      <option value="either">Either</option>
    </select>
    <label class="toggle">
      <input type="checkbox" [(ngModel)]="openOnly" />
      <span>Open only</span>
    </label>
    <span class="result-count">{{filtered.length}} request{{filtered.length===1?'':'s'}}</span>
  </section>

  <div class="board" *ngIf="filtered.length; else emptyState">
    <article class="post" *ngFor="let p of filtered">
      <div class="post-top">
        <span class="subject">{{p.subjectName}}</span>
        <span class="state" [class.closed]="p.status==='closed'">{{p.status==='open' ? 'Open' : 'Closed'}}</span>
      </div>
      <h3>{{p.topic}}</h3>
      <p class="details" *ngIf="p.details">{{p.details}}</p>
      <div class="tags">
        <span class="tag">{{modeLabel(p.mode)}}</span>
        <span class="tag" *ngIf="p.schedule">{{p.schedule}}</span>
        <span class="tag own" *ngIf="p.studentId === auth.profile()?.uid">Your request</span>
      </div>
      <div class="post-foot">
        <span class="student">{{p.studentName}}</span>
        <span class="meta">{{p.course}} • {{p.yearLevel}} • Section {{p.section}}</span>
        <span class="date">Posted {{date(p.createdAt)}}</span>
      </div>
    </article>
  </div>

  <ng-template #emptyState>
    <div class="empty-board">
      <p *ngIf="posts().length">No requests match your filters. Try clearing the search or subject filter.</p>
      <ng-container *ngIf="!posts().length">
        <p>No study requests yet. Be the first — post one and let classmates find you.</p>
        <a class="btn btn-primary" routerLink="/student/profile">Post a request</a>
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

    .filters { display:flex; align-items:center; gap:.6rem; flex-wrap:wrap; padding:.75rem .9rem; background:#fff; border:1px solid #e3ebf6; border-radius:12px; margin-bottom:1rem; }
    .filters input.search { flex:1 1 220px; min-width:180px; padding:.55rem .7rem; border:1px solid #d7e2f0; border-radius:8px; font:inherit; font-size:.85rem; }
    .filters select { padding:.55rem .6rem; border:1px solid #d7e2f0; border-radius:8px; background:#fff; font:inherit; font-size:.83rem; color:#334c6b; }
    .filters input.search:focus, .filters select:focus { outline:0; border-color:#93b8e8; box-shadow:0 0 0 3px rgba(37,99,235,.1); }
    .toggle { display:inline-flex; align-items:center; gap:.4rem; font-size:.82rem; color:#5b708c; cursor:pointer; }
    .toggle input { accent-color:#2563eb; }
    .result-count { margin-left:auto; font-size:.74rem; font-weight:600; color:#93a1b5; }

    .board { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.75rem; }
    .post { display:flex; flex-direction:column; padding:1rem 1.05rem; background:#fff; border:1px solid #e3ebf6; border-radius:12px; transition:border-color .15s ease, box-shadow .15s ease; }
    .post:hover { border-color:#cfe0f7; box-shadow:0 6px 18px rgba(15,35,70,.05); }
    .post-top { display:flex; align-items:center; justify-content:space-between; gap:.6rem; margin-bottom:.5rem; }
    .subject { font-size:.66rem; font-weight:700; letter-spacing:.05em; text-transform:uppercase; color:#3563a8; background:#eef4fe; padding:.2rem .45rem; border-radius:5px; }
    .state { font-size:.64rem; font-weight:700; letter-spacing:.04em; text-transform:uppercase; padding:.2rem .45rem; border-radius:5px; background:#e9f7ef; color:#0f7a45; }
    .state.closed { background:#f1f5fa; color:#7b8ba0; }
    .post h3 { margin:0; font-size:.98rem; letter-spacing:-.01em; color:#152b47; }
    .details { margin:.35rem 0 0; font-size:.83rem; line-height:1.55; color:#4a6383; white-space:pre-wrap; }
    .tags { display:flex; flex-wrap:wrap; gap:.35rem; margin-top:.65rem; }
    .tag { font-size:.7rem; font-weight:600; color:#5b708c; background:#f4f7fb; border-radius:5px; padding:.16rem .4rem; }
    .tag.own { color:#1d4ed8; background:#e8f1ff; }
    .post-foot { display:flex; flex-wrap:wrap; align-items:baseline; gap:.35rem .55rem; margin-top:.8rem; padding-top:.7rem; border-top:1px solid #f0f4fa; font-size:.73rem; color:#8a98ac; }
    .student { font-weight:700; color:#3563a8; text-decoration:none; }
    .student:hover { text-decoration:underline; }
    .date { margin-left:auto; color:#a3b0c1; }

    .empty-board { padding:2.5rem 1.5rem; text-align:center; background:#fff; border:1px dashed #d3e0f2; border-radius:14px; }
    .empty-board p { margin:0 0 .9rem; font-size:.86rem; line-height:1.6; color:#8494aa; }

    @media (max-width:900px){ .board{grid-template-columns:1fr;} }
    @media (max-width:620px){ .head{align-items:flex-start;} .head .btn{width:100%;} .result-count{margin-left:0;} }
  `]
})
export class StudentDiscoveryComponent implements OnInit {
  posts = signal<StudyPost[]>([]);
  search = '';
  subjectFilter = '';
  modeFilter = '';
  openOnly = true;

  subjectOptions = computed(() => [...new Set(this.posts().map(p => p.subjectName))].sort((a, b) => a.localeCompare(b)));

  get filtered(): StudyPost[] {
    const q = this.search.toLowerCase().trim();
    return this.posts()
      .filter(p => !this.openOnly || p.status === 'open')
      .filter(p => !this.subjectFilter || p.subjectName === this.subjectFilter)
      .filter(p => !this.modeFilter || p.mode === this.modeFilter)
      .filter(p => !q || [p.topic, p.details, p.subjectName, p.studentName, p.course, p.yearLevel, p.section]
        .some(v => (v || '').toLowerCase().includes(q)))
      .sort((a, b) => b.createdAt - a.createdAt);
  }

  constructor(public auth: AuthService, private data: DataService) {}
  async ngOnInit() {
    try { this.posts.set(await this.data.getStudyPosts()); } catch { this.posts.set([]); }
  }

  modeLabel(mode: StudyMode) {
    return mode === 'online' ? 'Online' : mode === 'face-to-face' ? 'Face-to-face' : 'Either';
  }

  date(ts: number) {
    return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }
}
