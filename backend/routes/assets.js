import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import {
  getAssets,
  getAssetById,
  createAsset,
  updateAsset,
  deleteAsset,
} from '../controllers/assetController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validateAsset } from '../middleware/validator.js';

const router = express.Router();

// ============================================
// Multer: gunakan diskStorage agar file disimpan
// sementara ke disk (bukan RAM) sebelum dikirim
// ke Cloudinary — mencegah OOM pada upload massal
// ============================================
// Path ke folder tmp relatif terhadap root backend (process.cwd() saat dijalankan dari backend/)
const tmpDir = path.resolve('uploads', 'tmp');
if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, tmpDir),
    filename: (_req, file, cb) => {
      const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
      cb(null, `${unique}${path.extname(file.originalname)}`);
    },
  }),
  limits: {
    fileSize: 10 * 1024 * 1024, // Batas 10MB per file
  },
  fileFilter: (req, file, cb) => {
    const allowedExtensions = /jpeg|jpg|png|webp|pdf|doc|docx/;
    const extname = allowedExtensions.test(path.extname(file.originalname).toLowerCase());

    const allowedMimeTypes = [
      'image/jpeg', 'image/jpg', 'image/png', 'image/webp',
      'application/pdf', 'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];
    const mimetype = allowedMimeTypes.includes(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Hanya mendukung file gambar (JPEG/JPG/PNG/WEBP) dan dokumen PDF/Word (.doc/.docx)'));
    }
  },
});

// Protect all routes
router.use(protect);

// ============================================
// Proxy Download: stream file dari Cloudinary via backend
// Menghindari CORS block & HTTP 401 saat akses raw file Cloudinary dari browser
// GET /api/assets/download?url=<encoded_url>&filename=<name>
// ============================================
router.get('/download', authorize('admin', 'technician'), async (req, res) => {
  const { url, filename } = req.query;

  if (!url) {
    return res.status(400).json({ message: 'Parameter url diperlukan.' });
  }

  // Validasi hanya izinkan URL dari Cloudinary akun kita
  let decodedUrl;
  try {
    decodedUrl = decodeURIComponent(url);
  } catch {
    return res.status(400).json({ message: 'URL tidak valid.' });
  }

  const allowedHosts = ['res.cloudinary.com'];
  try {
    const parsed = new URL(decodedUrl);
    if (!allowedHosts.some(h => parsed.hostname === h)) {
      return res.status(403).json({ message: 'Host tidak diizinkan.' });
    }
  } catch {
    return res.status(400).json({ message: 'Format URL tidak valid.' });
  }

  try {
    // Fetch file dari Cloudinary (server-to-server, tidak ada CORS block)
    const response = await fetch(decodedUrl);

    if (!response.ok) {
      return res.status(response.status).json({ message: `Cloudinary mengembalikan error: ${response.status}` });
    }

    // Tentukan nama file unduhan
    const safeFilename = (filename || 'document').replace(/[^a-zA-Z0-9._-]/g, '_');
    // Ambil ekstensi dari URL jika belum ada di filename
    const urlExt = decodedUrl.match(/\.(\w{2,5})(?:\?|$)/)?.[1];
    const downloadName = safeFilename.includes('.') ? safeFilename : `${safeFilename}${urlExt ? '.' + urlExt : ''}`;

    // Set header agar browser mengunduh (bukan membuka) file
    const contentType = response.headers.get('content-type') || 'application/octet-stream';
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);

    const contentLength = response.headers.get('content-length');
    if (contentLength) res.setHeader('Content-Length', contentLength);

    // Stream body langsung ke response (tidak load semua ke RAM)
    const { Readable } = await import('stream');
    Readable.fromWeb(response.body).pipe(res);

  } catch (error) {
    console.error('[Download Proxy] Error:', error.message);
    res.status(500).json({ message: 'Gagal mengunduh file dari server.' });
  }
});

router.route('/')
  .get(authorize('admin', 'technician'), getAssets)
  .post(authorize('admin'), upload.fields([{ name: 'image', maxCount: 1 }, { name: 'document', maxCount: 1 }, { name: 'invoice', maxCount: 1 }]), validateAsset, createAsset);

router.route('/:id')
  .get(authorize('admin', 'technician'), getAssetById)
  .put(authorize('admin'), upload.fields([{ name: 'image', maxCount: 1 }, { name: 'document', maxCount: 1 }, { name: 'invoice', maxCount: 1 }]), validateAsset, updateAsset)
  .delete(authorize('admin'), deleteAsset);

export default router;
