import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CartComponent } from './shared/ui/cart-component/cart-component';

/**
 * Root application component.
 * Renders the top navigation bar (via app.html), the persistent cart panel,
 * and the router outlet which loads the active route's component.
 */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, CartComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {}
