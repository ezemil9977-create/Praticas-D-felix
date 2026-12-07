import '../test-setup';

import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterModule } from '@angular/router';
import { App } from './app';

describe('App', () => {
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterModule.forRoot([])],
      declarations: [App],
    }).compileComponents();

    router = TestBed.inject(Router);
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renders the navigation links for the three sections', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const links = fixture.nativeElement.querySelectorAll('.nav-links a');
    expect(links.length).toBe(3);
    expect(Array.from(links).map((a: any) => a.textContent.trim())).toEqual([
      'Liceo Sancha',
      'TecnoDigital',
      'Explora RD',
    ]);
  });

  it('renders three section page dots', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.pdot').length).toBe(3);
  });

  it('shows the scroll hint initially', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    expect(fixture.componentInstance.showScrollHint).toBe(true);
  });

  it('navigates to the selected section route', () => {
    const fixture = TestBed.createComponent(App);
    const component = fixture.componentInstance;
    const navigateSpy = vi.spyOn(router, 'navigate');

    component.goTo(2);

    expect(navigateSpy).toHaveBeenCalledWith(['/seccion3']);
  });
});
