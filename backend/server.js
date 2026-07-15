// Entry point server Express
import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

// validateEnv sudah dipanggil di server.js sebelum ini
// Database and models
import { sequelize, seedDatabase, User, Room, Asset, Repair, Calibration, Mutation, Request, Notification, AuditLog } from './models/index.js';

// Rate limiter
import { globalRateLimiter } from './middleware/rateLimiter.js';

// Route imports
import authRoutes from './routes/auth.js';
import assetRoutes from './routes/assets.js';
import requestRoutes from './routes/requests.js';
import repairRoutes from './routes/repairs.js';
import calibrationRoutes from './routes/calibrations.js';
import mutationRoutes from './routes/mutations.js';
import dashboardRoutes from './routes/dashboard.js';
import notificationRoutes from './routes/notifications.js';
import userRoutes from './routes/users.js';
import roomRoutes from './routes/rooms.js';
import reportRoutes from './routes/reports.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.join(__dirname, '../dist');

const app = express();

// ============================================
// CORS — Batasi akses hanya dari domain yang diizinkan
// ============================================
const rawOrigins = process.env.ALLOWED_ORIGINS;
const allowedOrigins = rawOrigins
  ? rawOrigins.split(',').map(o => o.trim())
  : ['http://localhost:5173', 'http://localhost:3000'];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    console.warn(`[CORS] Blocked request from origin: ${origin}`);
    callback(new Error('Akses ditolak oleh kebijakan CORS'));
  },
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate limiter global — lindungi semua API dari abuse
app.use('/api', globalRateLimiter);

// Uploads directory (lokal, hanya untuk fallback dev)
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
app.use('/uploads', express.static(uploadsDir));

// ============================================
// API Routes
// ============================================
app.use('/api/auth', authRoutes);
app.use('/api/assets', assetRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/repairs', repairRoutes);
app.use('/api/calibrations', calibrationRoutes);
app.use('/api/mutations', mutationRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/users', userRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/reports', reportRoutes);

// Health check
app.get('/api', (req, res) => {
  res.json({ message: 'ASETRA API Service is running!', env: process.env.NODE_ENV || 'development' });
});

// Serve static frontend build files in production
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.json({ message: 'ASETRA API Service is running! (Frontend build folder dist not found)', env: process.env.NODE_ENV || 'development' });
  });
}

// ============================================
// Database Sync & Server Launch
// alter: true = sesuaikan skema tanpa hapus data
// ============================================
const PORT = process.env.PORT || 5000;

// ============================================
// Global Error Handler — catch all errors
// ============================================
// Global error handler — catch all unhandled errors
app.use((err, req, res) => {
  console.error('[Global Error]', err.message);
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ message: `Upload error: ${err.message}` });
  }
  if (err.message && err.message.includes('Hanya mendukung')) {
    return res.status(400).json({ message: err.message });
  }
  res.status(500).json({ message: err.message || 'Terjadi kesalahan internal server' });
});

// Inisialisasi database & jalankan server
const startServer = async () => {
  try {
    console.log('Menghubungkan ke database PostgreSQL (Supabase)...');
    await sequelize.authenticate();
    console.log('Koneksi database berhasil.');

    // Sync tabel dengan strategi aman:
    // force: false  → hanya buat tabel jika BELUM ADA (tidak ubah schema yang sudah ada)
    // Urutan tetap penting: parent (Rooms, Users) dulu, baru child (Assets, dll)
    try {
      await sequelize.query('ALTER TABLE IF EXISTS "Assets" DROP CONSTRAINT IF EXISTS "Assets_roomId_fkey";');
    } catch { /* constraint tidak ada, lanjutkan */ }

    await User.sync({ alter: true });
    await Room.sync({ alter: true });
    await Asset.sync({ alter: true });
    await Repair.sync({ alter: true });
    await Calibration.sync({ alter: true });
    await Mutation.sync({ alter: true });
    await Request.sync({ alter: true });
    await Notification.sync({ alter: true });
    await AuditLog.sync({ alter: true });
    console.log('Skema database tersinkronisasi.');

    await seedDatabase();

    app.listen(PORT, () => {
      console.log(`Server berjalan di port ${PORT} [${process.env.NODE_ENV || 'development'}]`);
      console.log(`CORS diizinkan untuk: ${allowedOrigins.join(', ')}`);
    });
  } catch (error) {
    console.error('Gagal menghubungkan ke database:', error.message);
    process.exit(1);
  }
};

startServer();
