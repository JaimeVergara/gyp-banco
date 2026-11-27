import { Component, computed } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { MenuLateral, rutaConMenu, urlActual } from './menu-lateral';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, MenuLateral],
  template: `
    <div [class.con-menu]="conMenu()">
      @if (conMenu()) {
        <app-menu-lateral />
      }
      <router-outlet />
    </div>
  `,
})
export class App {
  private url = urlActual();
  protected readonly conMenu = computed(() => rutaConMenu(this.url()));
}
