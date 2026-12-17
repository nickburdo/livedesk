import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { RejectionBanner } from './notifications/rejection-banner';

@Component({
  imports: [RouterOutlet, RejectionBanner],
  selector: 'ld-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {}
