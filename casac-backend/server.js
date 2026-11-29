require('dotenv').config();
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const aiRoutes = require('./routes/aiRoutes');
const newsRoutes = require('./routes/newsRoutes');

const app = express();

// 1. CORS completo (incluyendo preflight OPTIONS para POST/PUT)
app.use(cors({
  origin: 'http://localhost:4200',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// 2. Parser JSON
app.use(express.json());

// 3. Rutas principales
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/news', newsRoutes);

// 4. Ruta base de verificación
app.get('/', (req, res) => {
  res.json({ status: 'Casa C Backend activo' });
});

const PORT = process.env.PORT || 3000;
const paymentRoutes = require('./routes/paymentRoutes');
app.use('/api/payments', paymentRoutes);
app.listen(PORT, () => {
  console.log(`Servidor Casa C corriendo en http://localhost:${PORT}`);
});