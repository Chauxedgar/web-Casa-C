import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth';

interface PreferenceResponse {
  id: string;
  init_point: string;
  sandbox_init_point: string;
}

@Component({
  selector: 'app-premium',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './premium.html',
  styleUrl: './premium.css'
})
export class Premium implements OnInit {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  userEmail = localStorage.getItem('casac_email') || 'Inversor';
  loading = signal(false);
  error = signal('');
  successMsg = signal('');
  isPremium = signal(localStorage.getItem('casac_plan') === 'Premium');

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      const status = params['status'] || params['collection_status'];
      const paymentId = params['payment_id'] || params['collection_id'];

      if (status === 'approved') {
        this.confirmPremiumActivation(paymentId, status);
      } else if (status === 'failure') {
        this.error.set('El pago fue rechazado o cancelado en el Sandbox de Mercado Pago.');
      } else if (status === 'pending') {
        this.error.set('Tu pago está pendiente de confirmación.');
      }
    });
  }

  startCheckout(): void {
    if (this.loading()) return;
    this.loading.set(true);
    this.error.set('');

    this.http
      .post<PreferenceResponse>('http://localhost:3000/api/payments/create-preference', {
        email: this.userEmail
      })
      .subscribe({
        next: (res) => {
          const checkoutUrl = res.sandbox_init_point || res.init_point;
          if (checkoutUrl) {
            window.location.href = checkoutUrl;
          } else {
            this.loading.set(false);
            this.error.set('Mercado Pago no devolvió una URL de pago válida.');
          }
        },
        error: (err) => {
          this.loading.set(false);
          if (err.status === 401 || err.status === 403) {
            this.onLogout();
          } else {
            this.error.set(err.error?.error || 'No se pudo conectar con Mercado Pago.');
          }
        }
      });
  }

  private confirmPremiumActivation(paymentId: string, status: string): void {
    this.http
      .post<{ message: string; plan: string }>('http://localhost:3000/api/payments/activate-premium', {
        paymentId,
        status
      })
      .subscribe({
        next: (res) => {
          localStorage.setItem('casac_plan', 'Premium');
          this.isPremium.set(true);
          this.successMsg.set(res.message);
        },
        error: () => {
          this.error.set('Pago aprobado, pero hubo un error al sincronizar tu plan en Firestore.');
        }
      });
  }

  onLogout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}