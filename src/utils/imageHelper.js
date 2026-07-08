// Helper ambil URL gambar dari Cloudinary
/**
 * Mengubah path gambar/file (baik path relatif dari server atau URL eksternal)
 * menjadi URL yang valid secara dinamis sesuai dengan environment API saat ini.
 * 
 * @param {string} path - URL gambar atau relative path (misal: /uploads/...)
 * @returns {string} - URL lengkap yang valid untuk ditampilkan di browser
 */
export const getImageUrl = (path) => {
  if (!path) return '';

  // Jika path sudah berupa URL penuh (misal: Cloudinary, Unsplash, http/https)
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }

  // Jika path adalah relative path lokal (misal: /uploads/profile.jpg)
  // Ambil base URL dari API (VITE_API_URL, default: http://localhost:5000/api)
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
  
  // Hapus '/api' di bagian akhir URL jika ada untuk mendapatkan domain server utama
  const baseUrl = apiUrl.endsWith('/api') ? apiUrl.slice(0, -4) : apiUrl;

  // Gabungkan baseUrl dengan path (pastikan format / tidak dobel)
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  
  return `${baseUrl}${cleanPath}`;
};
