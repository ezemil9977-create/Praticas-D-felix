import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { Seccion1Component } from './pages/seccion1/seccion1.component';
import { Seccion2Component } from './pages/seccion2/seccion2.component';
import { Seccion3Component } from './pages/seccion3/seccion3.component';

const routes: Routes = [
  { path: '', redirectTo: 'seccion1', pathMatch: 'full' },
  { path: 'seccion1', component: Seccion1Component, data: { page: 1 } },
  { path: 'seccion2', component: Seccion2Component, data: { page: 2 } },
  { path: 'seccion3', component: Seccion3Component, data: { page: 3 } },
  { path: '**', redirectTo: 'seccion1' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { scrollPositionRestoration: 'top' })],
  exports: [RouterModule]
})
export class AppRoutingModule {}
