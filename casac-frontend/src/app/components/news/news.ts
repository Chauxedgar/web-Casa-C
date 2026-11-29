import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth';

export interface NewsArticle {
  id: string;
  title: string;
  source: string;
  url: string;
  publishedAt: string;
  category: string;
}

@Component({
  selector: 'app-news',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './news.html',
  styleUrl: './news.css'
})
export class News implements OnInit {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private router = inject(Router);

  userEmail = localStorage.getItem('casac_email') || 'Inversor';
  selectedCategory = signal<string>('mercados');
  searchQuery = '';
  loading = signal<boolean>(false);
  error = signal<string>('');
  articles = signal<NewsArticle[]>([]);

  // Análisis rápido de impacto con Nexo Advisor
  analyzingId = signal<string | null>(null);
  aiSummary = signal<{ title: string; reply: string } | null>(null);

  categories = [
    { id: 'mercados', label: 'Mercados Globales' },
    { id: 'colombia', label: 'Colombia · BVC & Dólar' },
    { id: 'cripto', label: 'Criptoactivos' },
    { id: 'tecnologia', label: 'Tech & IA' }
  ];

  ngOnInit(): void {
    this.fetchNews('mercados');
  }

  fetchNews(category: string, customQuery = ''): void {
    this.selectedCategory.set(category);
    this.loading.set(true);
    this.error.set('');

    const params = customQuery
      ? `?q=${encodeURIComponent(customQuery)}`
      : `?category=${encodeURIComponent(category)}`;

    this.http.get<{ articles: NewsArticle[] }>(`http://localhost:3000/api/news${params}`).subscribe({
      next: (res) => {
        this.articles.set(res.articles || []);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        if (err.status === 401 || err.status === 403) {
          this.onLogout();
        } else {
          this.error.set('No se pudieron cargar las noticias financieras en este momento.');
        }
      }
    });
  }

  onSearch(): void {
    if (!this.searchQuery.trim()) {
      this.fetchNews(this.selectedCategory());
      return;
    }
    this.fetchNews('busqueda', this.searchQuery.trim());
  }

  analyzeImpact(article: NewsArticle): void {
    if (this.analyzingId()) return;
    this.analyzingId.set(article.id);
    this.aiSummary.set(null);

    const prompt = `Analiza brevemente (en máximo 4 viñetas) el impacto financiero de esta noticia para mi perfil de riesgo y capital: "${article.title}" (Fuente: ${article.source}).`;

    this.http.post<{ reply: string }>('http://localhost:3000/api/ai/ask', { message: prompt }).subscribe({
      next: (res) => {
        this.analyzingId.set(null);
        this.aiSummary.set({ title: article.title, reply: res.reply });
      },
      error: () => {
        this.analyzingId.set(null);
        this.error.set('No se pudo generar el análisis de impacto con Nexo Advisor.');
      }
    });
  }

  onLogout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}