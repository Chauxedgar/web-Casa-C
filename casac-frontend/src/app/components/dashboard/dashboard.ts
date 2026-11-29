import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth';

interface ContextoCartera {
  perfilRiesgo: string;
  nivelRiesgo: string;
  horizontePrincipal: string;
  objetivo: string;
  capitalInicial?: number;
}

interface AdvisorResponse {
  advisor: string;
  reply: string;
  contextoCartera: ContextoCartera;
  timestamp: string;
}

interface HistoryItem {
  id: string;
  question: string;
  reply: string;
  contextoCartera: ContextoCartera;
  timestamp: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard implements OnInit {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private router = inject(Router);

  userEmail = localStorage.getItem('casac_email') || 'Inversor';
  prompt = '';
  loading = signal(false);
  loadingHistory = signal(false);
  error = signal('');
  response = signal<AdvisorResponse | null>(null);
  history = signal<HistoryItem[]>([]);

  ngOnInit(): void {
    this.loadHistory();
  }

  loadHistory(): void {
    this.loadingHistory.set(true);
    this.http.get<any>('http://localhost:3000/api/ai/history').subscribe({
      next: (res) => {
        const rawList = Array.isArray(res) ? res : (res?.history || []);
        const normalized: HistoryItem[] = rawList.map((item: any, index: number) => ({
          id: item.id || String(index),
          question: item.question || item.message || 'Consulta financiera',
          reply: item.reply || item.response || '',
          contextoCartera: {
            perfilRiesgo: item.contextoCartera?.perfilRiesgo || 'Moderado',
            nivelRiesgo: item.contextoCartera?.nivelRiesgo || '4/7',
            horizontePrincipal: item.contextoCartera?.horizontePrincipal || '5-10 años',
            objetivo: item.contextoCartera?.objetivo || 'Crecimiento',
            capitalInicial: item.contextoCartera?.capitalInicial || 0
          },
          timestamp: item.timestamp || new Date().toISOString()
        }));

        this.history.set(normalized);
        this.loadingHistory.set(false);
      },
      error: (err) => {
        this.loadingHistory.set(false);
        if (err.status === 401 || err.status === 403) {
          this.onLogout();
        }
      }
    });
  }

  askNexo(): void {
    const questionText = this.prompt.trim();
    if (!questionText || this.loading()) return;

    this.loading.set(true);
    this.error.set('');

    this.http
      .post<AdvisorResponse>('http://localhost:3000/api/ai/ask', { message: questionText })
      .subscribe({
        next: (res) => {
          this.response.set(res);
          this.prompt = '';
          this.loading.set(false);
          this.loadHistory();
        },
        error: (err) => {
          this.loading.set(false);
          if (err.status === 401 || err.status === 403) {
            this.onLogout();
          } else {
            this.error.set(err.error?.error || 'Error al comunicarse con el asesor financiero.');
          }
        }
      });
  }

  onLogout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}