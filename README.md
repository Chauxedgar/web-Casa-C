# Casa C · Finanzas Inteligentes

Plataforma web integral de asesoría financiera personalizada impulsada por Inteligencia Artificial, monitoreo de mercados en tiempo real y suscripción mediante pasarela de pagos. Construida con **Angular** (componentes standalone y Signals) en el frontend y **Node.js / Express + Firebase** en el backend.

---

## Arquitectura del Proyecto

```text
Casa-c/
├── casac-backend/                 # API RESTful en Node.js + Express
│   ├── config/
│   │   └── firebase.js            # Inicialización de Firebase Admin SDK y Firestore
│   ├── controllers/
│   │   ├── aiController.js        # Lógica de Nexo Advisor (Groq API + historial Firestore)
│   │   ├── authController.js      # Registro e inicio de sesión con Firebase Auth
│   │   ├── newsController.js      # Agregador de noticias financieras RSS por categoría
│   │   ├── paymentController.js   # Creación de preferencias y activación Premium (Mercado Pago)
│   │   └── userController.js      # Lectura y actualización del perfil de riesgo en Firestore
│   ├── middlewares/
│   │   └── authMiddleware.js      # Verificación de JWT (Firebase ID Token)
│   ├── routes/
│   │   ├── aiRoutes.js
│   │   ├── authRoutes.js
│   │   ├── newsRoutes.js
│   │   ├── paymentRoutes.js
│   │   └── userRoutes.js
│   ├── .env                       # Variables de entorno (excluido en .gitignore)
│   └── server.js                  # Punto de entrada del servidor Express (Puerto 3000)
│
└── casac-frontend/                # Aplicación SPA en Angular (Puerto 4200)
    └── src/app/
        ├── components/
        │   ├── dashboard/         # Nexo Advisor IA + historial de consultas + banner Premium
        │   ├── login/             # Autenticación de usuarios
        │   ├── news/              # Market Intelligence (noticias + análisis de impacto con IA)
        │   ├── premium/           # Planes de suscripción y checkout con Mercado Pago Sandbox
        │   ├── profile/           # Gestión del perfil de riesgo, horizonte y capital en Firestore
        │   └── register/          # Registro de nuevos inversores
        ├── guards/
        │   └── auth-guard.ts      # Protección de rutas y validación de expiración de token
        ├── interceptors/
        │   └── auth-interceptor.ts# Inyección automática de cabecera Authorization: Bearer
        ├── services/
        │   └── auth.ts            # Gestión de sesión y almacenamiento local
        └── app.routes.ts          # Enrutamiento principal
