import { NgModule, provideBrowserGlobalErrorListeners } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { provideAnimations } from '@angular/platform-browser/animations';
import { AppRoutingModule } from './app-routing.module';
import { App } from './app';
import { Seccion1 } from './pages/seccion1/seccion1';
import { Seccion2 } from './pages/seccion2/seccion2';
import { Seccion3 } from './pages/seccion3/seccion3';
import { Navbar } from './core/navbar/navbar';
import { Loader } from './core/loader/loader';
import { SwarmIntroComponent } from './core/swarm-intro/swarm-intro';

@NgModule({
  declarations: [App, Seccion1, Seccion2, Seccion3, Navbar, Loader, SwarmIntroComponent],
  imports: [BrowserModule, AppRoutingModule],
  providers: [provideBrowserGlobalErrorListeners(), provideAnimations()],
  bootstrap: [App],
})
export class AppModule {}
