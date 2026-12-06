import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  Output,
  ViewChild,
  signal,
} from '@angular/core';
import gsap from 'gsap';
import { LoaderService } from './loader.service';

@Component({
  selector: 'app-loader',
  standalone: false,
  styleUrl: './loader.scss',
  templateUrl: './loader.html',
})
export class Loader implements AfterViewInit {
  @Output() loaded = new EventEmitter<void>();

  @ViewChild('loader') loaderRef!: ElementRef<HTMLElement>;
  @ViewChild('title') titleRef!: ElementRef<HTMLElement>;
  @ViewChild('bar') barRef!: ElementRef<HTMLElement>;
  @ViewChild('sub') subRef!: ElementRef<HTMLElement>;

  readonly progress = signal(0);

  constructor(private readonly loaderService: LoaderService) {}

  ngAfterViewInit(): void {
    const loader = this.loaderRef.nativeElement;
    const title = this.titleRef.nativeElement;
    const bar = this.barRef.nativeElement;
    const sub = this.subRef.nativeElement;
    const counter = { value: 0 };

    const tl = gsap.timeline();

    tl.fromTo(
      title,
      { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out' }
    )
      .to(counter, {
        value: 100,
        duration: 1.3,
        ease: 'power2.inOut',
        snap: { value: 1 },
        onUpdate: () => this.progress.set(Math.round(counter.value)),
      })
      .fromTo(
        bar,
        { width: '0%' },
        { width: '100%', duration: 1.3, ease: 'power2.inOut' },
        '<'
      )
      .fromTo(
        sub,
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' },
        '-=0.45'
      )
      .to(loader, {
        yPercent: -100,
        duration: 0.8,
        ease: 'power4.in',
        delay: 0.25,
        onComplete: () => {
          gsap.set(loader, { display: 'none' });
          this.loaderService.complete();
          this.loaded.emit();
        },
      });
  }
}
