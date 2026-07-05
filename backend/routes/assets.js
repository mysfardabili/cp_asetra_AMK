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

router.route('/')
  .get(authorize('admin', 'technician'), getAssets)
  .post(authorize('admin'), upload.fields([{ name: 'image', maxCount: 1 }, { name: 'document', maxCount: 1 }, { name: 'invoice', maxCount: 1 }]), validateAsset, createAsset);

router.route('/:id')
  .get(authorize('admin', 'technician'), getAssetById)
  .put(authorize('admin'), upload.fields([{ name: 'image', maxCount: 1 }, { name: 'document', maxCount: 1 }, { name: 'invoice', maxCount: 1 }]), validateAsset, updateAsset)
  .delete(authorize('admin'), deleteAsset);

export default router;
