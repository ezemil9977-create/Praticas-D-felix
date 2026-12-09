import { Component, Input, AfterViewInit, OnDestroy, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import gsap from 'gsap';

@Component({
  selector: 'app-section-decor',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="decor" #root aria-hidden="true">
      <div class="orb" *ngFor="let o of orbs" [style.background]="accent"></div>
      <div class="grid"></div>
      <svg class="noise" preserveAspectRatio="none"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>
      <div class="guide" *ngFor="let g of guides"></div>
    </div>
  `,
  styles: [`
    .decor { position:absolute; inset:0; overflow:hidden; pointer-events:none; z-index:0; }
    .orb { position:absolute; width:280px; height:280px; border-radius:50%; filter:blur(80px); opacity:.35; }
    .grid { position:absolute; inset:0; background-image: linear-gradient(rgba(255,255,255,.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.03) 1px, transparent 1px); background-size: 40px 40px; }
    .noise { position:absolute; inset:0; width:100%; height:100%; opacity:.04; }
    .guide { position:absolute; top:0; bottom:0; width:1px; background:linear-gradient(to bottom, transparent, var(--accent), transparent); opacity:.25; }
  `]
})
export class SectionDecorComponent implements AfterViewInit, OnDestroy {
  @Input() accent = '#2196f3';
  @Input() variant: 'liceo' | 'tech' | 'travel' = 'liceo';
  @ViewChild('root') root!: ElementRef<HTMLElement>;

  orbs = [0, 1, 2];
  guides = [0, 1, 2];

  private tweens: any[] = [];

  ngAfterViewInit(): void {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const root = this.root.nativeElement;
    root.style.setProperty('--accent', this.accent);
    const orbs = root.querySelectorAll('.orb');
    orbs.forEach((o, i) => {
      (o as HTMLElement).style.left = (10 + i * 30) + '%';
      (o as HTMLElement).style.top = (10 + i * 20) + '%';
      (o as HTMLElement).style.background = this.accent;
      const t = gsap.to(o, { x: '+=40', y: '+=30', duration: 18 + i * 4, yoyo: true, repeat: -1, ease: 'sine.inOut' });
      this.tweens.push(t);
    });
    const guides = root.querySelectorAll('.guide');
    guides.forEach((g, i) => {
      (g as HTMLElement).style.left = (25 + i * 25) + '%';
    });
  }

  ngOnDestroy(): void {
    this.tweens.forEach((t) => t.kill());
  }
}