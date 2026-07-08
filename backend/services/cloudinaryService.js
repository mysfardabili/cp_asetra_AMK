// Upload file ke Cloudinary
import { v2 as cloudinary } from 'cloudinary';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
dotenv.config();

// Konfigurasi Cloudinary dari environment variables
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

/**
 * Upload file buffer ke Cloudinary (legacy — digunakan hanya jika memBuffer tersedia)
 * @param {Buffer} fileBuffer - Buffer file dari multer memoryStorage
 * @param {string} folder - Folder tujuan di Cloudinary
 * @param {Object} options - Opsi tambahan Cloudinary
 * @param {string} originalName - Nama file asli untuk deteksi tipe (opsional)
 */
export const uploadToCloudinary = (fileBuffer, folder, options = {}, originalName = '') => {
  return new Promise((resolve, reject) => {
    if (!process.env.CLOUDINARY_API_KEY || process.env.CLOUDINARY_API_KEY === 'demo') {
      return resolve({ url: 'https://res.cloudinary.com/demo/image/upload/v1312461204/sample.jpg', publicId: 'dummy_public_id' });
    }
    let resourceType = 'auto';
    let extraOpts = {};
    if (originalName) {
      const ext = path.extname(originalName).toLowerCase();
      const imageExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
      resourceType = imageExtensions.includes(ext) ? 'image' : 'raw';
      if (resourceType === 'raw' && ext) {
        extraOpts.public_id = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`;
      }
    }
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder, resource_type: resourceType, ...extraOpts, ...options },
      (error, result) => {
        if (error) {
          console.error('[Cloudinary] Upload error:', error.message);
          return reject(new Error(`Gagal mengunggah file: ${error.message}`));
        }
        resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );
    uploadStream.end(fileBuffer);
  });
};

/**
 * Upload file dari disk ke Cloudinary, lalu hapus file tmp setelah selesai.
 * Mencegah OOM — file tidak pernah dimuat penuh ke RAM Node.js.
 * @param {string} filePath - Path absolut ke file sementara di disk
 * @param {string} folder   - Folder tujuan di Cloudinary
 */
export const uploadFileToCloudinary = (filePath, folder, options = {}) => {
  return new Promise((resolve, reject) => {
    if (!process.env.CLOUDINARY_API_KEY || process.env.CLOUDINARY_API_KEY === 'demo') {
      try { fs.unlinkSync(filePath); } catch { /* empty */ }
      return resolve({ url: 'https://res.cloudinary.com/demo/image/upload/v1312461204/sample.jpg', publicId: 'dummy_public_id' });
    }

    const imageExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
    const ext = path.extname(filePath).toLowerCase();
    const resourceType = imageExtensions.includes(ext) ? 'image' : 'raw';

    let extraOpts = {};
    if (resourceType === 'raw' && ext) {
      extraOpts.public_id = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`;
    }

    const readStream = fs.createReadStream(filePath);
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder, resource_type: resourceType, ...extraOpts, ...options },
      (error, result) => {
        // Selalu hapus file tmp setelah proses selesai (sukses atau gagal)
        try { fs.unlinkSync(filePath); } catch { /* empty */ }

        if (error) {
          console.error('[Cloudinary] Upload error:', error.message);
          return reject(new Error(`Gagal mengunggah file: ${error.message}`));
        }
        resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );
    readStream.pipe(uploadStream);
  });
};

/**
 * Hapus file dari Cloudinary berdasarkan public_id
 */
export const deleteFromCloudinary = async (publicId) => {
  try {
    if (!publicId || !process.env.CLOUDINARY_API_KEY || process.env.CLOUDINARY_API_KEY === 'demo') return;
    await cloudinary.uploader.destroy(publicId);
    console.log(`[Cloudinary] File dihapus: ${publicId}`);
  } catch (error) {
    console.error('[Cloudinary] Gagal menghapus file:', error.message);
  }
};

export default cloudinary;
