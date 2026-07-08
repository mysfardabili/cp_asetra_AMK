// Route aset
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

  let decodedUrl;
  try {
    decodedUrl = decodeURIComponent(url);
  } catch {
    return res.status(400).json({ message: 'URL tidak valid.' });
  }

  // Validasi hanya izinkan URL dari Cloudinary
  try {
    const parsed = new URL(decodedUrl);
    if (parsed.hostname !== 'res.cloudinary.com') {
      return res.status(403).json({ message: 'Host tidak diizinkan.' });
    }
  } catch {
    return res.status(400).json({ message: 'Format URL tidak valid.' });
  }

  console.log('[Download Proxy] Original URL:', decodedUrl);

  try {
    // Untuk file Cloudinary raw: generate signed URL menggunakan SDK
    // URL format: https://res.cloudinary.com/<cloud>/raw/upload/v<version>/<public_id>
    const cloudinaryRawMatch = decodedUrl.match(/res\.cloudinary\.com\/[^/]+\/raw\/upload\/(?:v\d+\/)?(.+)$/);
    let fetchUrl = decodedUrl;

    if (cloudinaryRawMatch) {
      const { default: cloudinary } = await import('../services/cloudinaryService.js');
      const publicId = cloudinaryRawMatch[1]; // e.g., asetra/assets/documents/1783263431467_wdwre9.pdf
      fetchUrl = cloudinary.url(publicId, {
        resource_type: 'raw',
        sign_url: true,
        type: 'authenticated',
      });
      console.log('[Download Proxy] Trying authenticated signed URL:', fetchUrl);
      
      let response = await fetch(fetchUrl);
      
      // Jika authenticated type gagal, coba dengan type upload + signed
      if (!response.ok) {
        console.log('[Download Proxy] Authenticated failed, trying upload signed URL...');
        fetchUrl = cloudinary.url(publicId, {
          resource_type: 'raw',
          sign_url: true,
          type: 'upload',
        });
        console.log('[Download Proxy] Upload signed URL:', fetchUrl);
        response = await fetch(fetchUrl);
      }

      // Jika signed juga gagal, coba URL langsung (mungkin file sudah public)
      if (!response.ok) {
        console.log('[Download Proxy] Signed URLs failed, trying original URL directly...');
        response = await fetch(decodedUrl);
      }

      console.log('[Download Proxy] Final status:', response.status, response.statusText);

      if (!response.ok) {
        return res.status(response.status).json({ 
          message: `Cloudinary error: ${response.status} ${response.statusText}. File mungkin perlu di-upload ulang.` 
        });
      }

      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      console.log('[Download Proxy] File size:', buffer.length, 'bytes');

      const safeFilename = (filename || 'document').replace(/[^a-zA-Z0-9._\- ]/g, '_');
      const urlExt = decodedUrl.match(/\.(\w{2,5})(?:\?|$)/)?.[1];
      const downloadName = safeFilename.includes('.') ? safeFilename : `${safeFilename}${urlExt ? '.' + urlExt : ''}`;

      const contentType = response.headers.get('content-type') || 'application/octet-stream';
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
      res.setHeader('Content-Length', buffer.length);
      return res.send(buffer);
    }

    // Fallback: file Cloudinary non-raw (image, video) — akses langsung
    const response = await fetch(decodedUrl);
    console.log('[Download Proxy] Direct fetch status:', response.status);

    if (!response.ok) {
      return res.status(response.status).json({ message: `Cloudinary error: ${response.status} ${response.statusText}` });
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const safeFilename = (filename || 'document').replace(/[^a-zA-Z0-9._\- ]/g, '_');
    const urlExt = decodedUrl.match(/\.(\w{2,5})(?:\?|$)/)?.[1];
    const downloadName = safeFilename.includes('.') ? safeFilename : `${safeFilename}${urlExt ? '.' + urlExt : ''}`;

    const contentType = response.headers.get('content-type') || 'application/octet-stream';
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
    res.setHeader('Content-Length', buffer.length);
    res.send(buffer);

  } catch (error) {
    console.error('[Download Proxy] Error:', error);
    res.status(500).json({ message: 'Gagal mengunduh file dari server.', detail: error.message });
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
