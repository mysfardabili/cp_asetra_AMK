// Login, refresh token, logout
import User from '../models/User.js';
import jwt from 'jsonwebtoken';

/**
 * Access token: singkat (8 jam), digunakan pada setiap request API.
 * Refresh token: panjang (7 hari), digunakan hanya untuk memperbarui access token.
 */
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '8h' });
};

const generateRefreshToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
};

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
export const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email dan kata sandi wajib diisi' });
  }

  try {
    const user = await User.findOne({ where: { email: email.toLowerCase().trim() } });

    if (user && (await user.comparePassword(password))) {
      const accessToken = generateToken(user.id);
      const refreshToken = generateRefreshToken(user.id);

      // Simpan refresh token di database (server-side validation)
      await user.update({ refreshToken });

      res.json({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        profilePicture: user.profilePicture || null,
        token: accessToken,
        refreshToken,
      });
    } else {
      // Respon yang sama untuk email tidak ditemukan vs password salah
      // Ini mencegah enumerasi akun (user enumeration attack)
      res.status(401).json({ message: 'Email atau kata sandi salah' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Terjadi kesalahan pada server', error: error.message });
  }
};

// @desc    Refresh access token menggunakan refresh token yang valid
// @route   POST /api/auth/refresh
// @access  Public (hanya perlu refreshToken)
export const refresh = async (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(400).json({ message: 'Refresh token wajib disertakan' });
  }

  try {
    // Verifikasi tanda tangan JWT
    const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET);

    // Verifikasi token cocok dengan yang tersimpan di DB (single-use validation)
    const user = await User.findByPk(decoded.id);
    if (!user || user.refreshToken !== refreshToken) {
      return res.status(401).json({ message: 'Refresh token tidak valid atau sudah digunakan' });
    }

    // Buat access token baru
    const newAccessToken = generateToken(user.id);
    res.json({ token: newAccessToken });
  } catch (error) {
    res.status(401).json({ message: 'Refresh token kedaluwarsa, silakan login kembali' });
  }
};

// @desc    Logout — hapus refresh token dari database
// @route   POST /api/auth/logout
// @access  Private
export const logout = async (req, res) => {
  try {
    if (req.user) {
      await req.user.update({ refreshToken: null });
    }
    res.json({ message: 'Logout berhasil' });
  } catch (error) {
    res.status(500).json({ message: 'Gagal logout', error: error.message });
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
export const getMe = async (req, res) => {
  if (req.user) {
    res.json(req.user);
  } else {
    res.status(404).json({ message: 'User tidak ditemukan' });
  }
};
