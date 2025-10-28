import { Component, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpClientModule } from '@angular/common/http';

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, FormsModule, HttpClientModule],
  templateUrl: './chat.component.html',
  styleUrls: ['./chat.component.css']
})
export class ChatComponent {
  userInput = '';
  messages: { role: 'user' | 'assistant'; content: string }[] = [];
  loading = false;
  listening = false;
  backendUrl = 'http://localhost:8000'; // FastAPI backend

  mediaRecorder?: MediaRecorder;
  audioChunks: BlobPart[] = [];

  @ViewChild('audioPlayer') audioPlayer!: ElementRef<HTMLAudioElement>;

  constructor(private http: HttpClient) {}

  // -------------------------------------------
  async sendMessage() {
    const text = this.userInput.trim();
    if (!text) return;

    this.messages.push({ role: 'user', content: text });
    this.userInput = '';
    this.loading = true;

    try {
      const formData = new FormData();
      formData.append('prompt', text);

      const res: any = await this.http.post(`${this.backendUrl}/chat/`, formData).toPromise();
      const reply = res?.reply || 'No response from assistant.';
      this.messages.push({ role: 'assistant', content: reply });

      // Speak reply (TTS)
      this.textToSpeech(reply);
    } catch (err) {
      console.error(err);
      this.messages.push({ role: 'assistant', content: '⚠️ Error connecting to server.' });
    } finally {
      this.loading = false;
    }
  }

  // -------------------------------------------
  async textToSpeech(text: string) {
    try {
      const formData = new FormData();
      formData.append('text', text);

      const res: any = await this.http.post(`${this.backendUrl}/text-to-speech/`, formData).toPromise();

      if (res?.audio_base64) {
        const audioSrc = 'data:audio/wav;base64,' + res.audio_base64;
        this.audioPlayer.nativeElement.src = audioSrc;
        this.audioPlayer.nativeElement.play();
      }
    } catch (err) {
      console.error('TTS error:', err);
    }
  }

  // -------------------------------------------
  async startListening() {
    if (this.listening) return;
    this.listening = true;
    this.audioChunks = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.mediaRecorder = new MediaRecorder(stream);

      this.mediaRecorder.ondataavailable = (event) => {
        this.audioChunks.push(event.data);
      };

      this.mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(this.audioChunks, { type: 'audio/wav' });
        const file = new File([audioBlob], 'input.wav', { type: 'audio/wav' });

        const formData = new FormData();
        formData.append('file', file);

        try {
          const res: any = await this.http.post(`${this.backendUrl}/speech-to-text/`, formData).toPromise();
          if (res?.transcript) {
            this.userInput = res.transcript; // Autofill recognized text
          } else {
            alert('No speech recognized.');
          }
        } catch (err) {
          console.error('Speech recognition failed:', err);
        } finally {
          this.listening = false;
        }
      };

      this.mediaRecorder.start();
      console.log('🎤 Recording started...');

      // Stop after 5 seconds automatically
      setTimeout(() => {
        this.mediaRecorder?.stop();
        console.log('🛑 Recording stopped.');
      }, 5000);
    } catch (err) {
      console.error('Microphone access denied:', err);
      this.listening = false;
    }
  }
}
