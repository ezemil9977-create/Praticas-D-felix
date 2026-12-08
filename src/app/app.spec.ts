import '../test-setup';

import { TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { App } from './app';
import { Navbar } from './core/navbar/navbar';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterModule.forRoot([])],
      declarations: [App, Navbar],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renders the navigation links for the three sections', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const links = fixture.nativeElement.querySelectorAll('app-navbar .nav-link');
    expect(links.length).toBe(3);
    const labels = fixture.nativeElement.querySelectorAll('app-navbar .nav-label--full');
    expect(Array.from(labels).map((a: any) => a.textContent.trim())).toEqual([
      'Liceo Sancha',
      'TecnoDigital',
      'Explora RD',
    ]);
  });

  it('shows three accessible page dots', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const dots = fixture.nativeElement.querySelectorAll('.page-dot') as NodeListOf<HTMLButtonElement>;
    expect(dots.length).toBe(3);
    expect(Array.from(dots).map((d) => d.getAttribute('aria-label'))).toEqual([
      'Ir a la sección 1',
      'Ir a la sección 2',
      'Ir a la sección 3',
    ]);
    expect(dots[0].classList.contains('active')).toBe(true);
  });

  it('shows the scroll hint initially', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    expect(fixture.componentInstance.showScrollHint()).toBe(true);
  });
});
