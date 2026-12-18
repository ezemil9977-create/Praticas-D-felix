import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { Seccion1Component } from './pages/seccion1/seccion1.component';
import { Seccion2Component } from './pages/seccion2/seccion2.component';

const routes: Routes = [
  { path: '', redirectTo: 'seccion1', pathMatch: 'full' },
  {
    path: 'seccion1',
    component: Seccion1Component,
    data: { page: 1 },
    title: 'Politécnico Cardenal Sancha Fe y Alegría — Prácticas D. Félix',
  },
  {
    path: 'seccion2',
    component: Seccion2Component,
    data: { page: 2 },
    title: 'TecnoDigital · Tienda tecnológica — Prácticas D. Félix',
  },
  {
    // Carga diferida: el contenido y su peso se descargan solo al entrar.
    // Requisito para que la futura experiencia 3D no agrande el bundle inicial.
    path: 'seccion3',
    loadComponent: () =>
      import('./pages/seccion3/seccion3').then((m) => m.Seccion3),
    data: { page: 3 },
    title: 'Explora República Dominicana · Agencia de viajes — Prácticas D. Félix',
  },
  { path: '**', redirectTo: 'seccion1' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { scrollPositionRestoration: 'top' })],
  exports: [RouterModule]
})
export class AppRoutingModule { }
