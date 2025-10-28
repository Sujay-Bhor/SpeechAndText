import { Component } from '@angular/core';
import { ChatComponent } from './chat/chat.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [ChatComponent],  // 👈 add this line
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {}
