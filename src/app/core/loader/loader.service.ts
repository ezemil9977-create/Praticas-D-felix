import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class LoaderService {
  private readonly loadedSubject = new BehaviorSubject<boolean>(false);

  readonly loaded$: Observable<boolean> = this.loadedSubject.asObservable();

  complete(): void {
    this.loadedSubject.next(true);
  }
}
