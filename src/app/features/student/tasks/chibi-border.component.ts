import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-chibi-border',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="cat-border" aria-hidden="true">
      <div class="row" *ngFor="let row of rows" [ngClass]="row">
        <svg class="cat" *ngFor="let cat of cats" viewBox="0 0 80 70">
          <path d="M18 30 16 6l17 12h14L64 6l-2 24c6 6 6 20-2 26H20c-8-6-8-20-2-26Z" fill="#93b4f8" stroke="#1e3a8a" stroke-width="2.5" stroke-linejoin="round"/>
          <path d="M34 19v7M40 18v9M46 19v7" stroke="#2563eb" stroke-width="2.5" stroke-linecap="round"/>
          <g fill="#fff" stroke="#1e3a8a" stroke-width="2"><circle cx="30" cy="35" r="8"/><circle cx="50" cy="35" r="8"/></g>
          <path d="M38 35h4" stroke="#1e3a8a" stroke-width="2"/>
          <g fill="#1e3a8a"><circle cx="30" cy="36" r="2.8"/><circle cx="50" cy="36" r="2.8"/><path d="M37 43h6l-3 4Z"/></g>
          <path d="M8 52q16-6 32 4 16-10 32-4v14q-16-5-32 2-16-7-32-2Z" fill="#fff" stroke="#1e3a8a" stroke-width="2.5" stroke-linejoin="round"/>
          <path d="M40 56v12" stroke="#1e3a8a" stroke-width="2"/>
          <g fill="#93b4f8" stroke="#1e3a8a" stroke-width="2"><ellipse cx="14" cy="55" rx="6" ry="5"/><ellipse cx="66" cy="55" rx="6" ry="5"/></g>
        </svg>
      </div>
    </div>
  `,
  styles: [`
    :host { position:absolute; inset:0; z-index:0; display:block; pointer-events:none; user-select:none; }
    .cat-border { position:absolute; inset:0; }
    .row { position:absolute; left:12px; right:12px; display:flex; justify-content:space-between; }
    .top { top:4px; }
    .bottom { bottom:4px; }
    .cat { height:calc(var(--chibi-pad, 70px) - 8px); width:auto; }
    @media (max-width:700px){ .cat:nth-child(even) { display:none; } }
  `]
})
export class ChibiBorderComponent {
  rows = ['top', 'bottom'];
  cats = [1, 2, 3, 4, 5];
}