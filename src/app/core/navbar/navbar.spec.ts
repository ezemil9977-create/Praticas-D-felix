import '../../../test-setup';

import { TestBed } from '@angular/core/testing';
import { Router, RouterModule } from '@angular/router';
import { Navbar } from './navbar';
import { GsapAnimationService } from '../../shared/animations/gsap-animation.service';

describe('Navbar', () => {
  let router: Router;
  let animations: GsapAnimationService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterModule.forRoot([])],
      declarations: [Navbar],
    }).compileComponents();

    router = TestBed.inject(Router);
    animations = TestBed.inject(GsapAnimationService);
  });

  it('renders three labelled section links', () => {
    const fixture = TestBed.createComponent(Navbar);
    fixture.detectChanges();
    const links = fixture.nativeElement.querySelectorAll('.nav-link');
    expect(links.length).toBe(3);
    expect(links[0].getAttribute('href')).toBe('/seccion1');
    expect(links[1].getAttribute('href')).toBe('/seccion2');
    expect(links[2].getAttribute('href')).toBe('/seccion3');
  });

  it('marks the current section with aria-current', () => {
    const fixture = TestBed.createComponent(Navbar);
    const component = fixture.componentInstance;
    fixture.detectChanges();
    component.activePath.set('/seccion2');
    fixture.detectChanges();
    const links: HTMLAnchorElement[] = Array.from(
      fixture.nativeElement.querySelectorAll('.nav-link')
    );
    expect(links[1].getAttribute('aria-current')).toBe('page');
    expect(links[1].classList.contains('active')).toBe(true);
    expect(links[0].getAttribute('aria-current')).toBeNull();
  });

  it('navigates through the shared transition mechanism on click', () => {
    const fixture = TestBed.createComponent(Navbar);
    const component = fixture.componentInstance;
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    vi.spyOn(animations, 'navigateWithTransition').mockImplementation((callback) => callback());

    const event = new MouseEvent('click', { button: 0, bubbles: true, cancelable: true });
    component.go(event, '/seccion3');

    expect(event.defaultPrevented).toBe(true);
    expect(navigateSpy).toHaveBeenCalledWith(['/seccion3']);
  });

  it('does not navigate twice to the current route', () => {
    const fixture = TestBed.createComponent(Navbar);
    const component = fixture.componentInstance;
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    vi.spyOn(animations, 'navigateWithTransition').mockImplementation((callback) => callback());
    component.activePath.set('/seccion1');
    Object.defineProperty(router, 'url', { get: () => '/seccion1' });

    const event = new MouseEvent('click', { button: 0, bubbles: true, cancelable: true });
    component.go(event, '/seccion1');

    expect(event.defaultPrevented).toBe(true);
    expect(navigateSpy).not.toHaveBeenCalled();
  });
});
