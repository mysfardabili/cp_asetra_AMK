// Halaman login admin & teknisi
import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Activity, ArrowLeft, Moon, Sun } from 'lucide-react';
import { api } from '../services/api';

const Login = () => {
  // State form login
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  // State & toggle dark mode
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('theme');
    if (saved) return saved === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  // Terapkan tema gelap/terang ke body
  useEffect(() => {
    if (isDark) {
      document.body.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.body.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  // Kirim data login ke API
  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);

    try {
      const response = await api.post('/auth/login', { email, password });
      
      // Store token and user data
      localStorage.setItem('token', response.token);
      localStorage.setItem('user', JSON.stringify({
        id: response.id,
        name: response.name,
        email: response.email,
        role: response.role,
        profilePicture: response.profilePicture || null,
      }));

      if (response.role === 'technician') {
        navigate('/technician');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Login gagal, silakan periksa kembali email dan kata sandi Anda.');
    } finally {
      setIsSubmitting(false);
    }
  };


  return (
    {/* Container login */}
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 to-orange-200 dark:from-slate-900 dark:to-slate-800 p-3 md:p-4">
      <div className="bg-white/95 dark:bg-slate-800/95 backdrop-blur-[10px] p-6 md:p-12 rounded-custom-lg shadow-custom-lg w-full max-w-[450px] border border-white/50 dark:border-slate-700/50">
        <div className="text-center mb-8 relative">
          {/* Tombol toggle dark mode */}
          <button
            onClick={() => setIsDark(!isDark)}
            className="absolute top-0 right-0 bg-gray-100 dark:bg-slate-700 p-2 rounded-full flex items-center justify-center transition-colors border-none cursor-pointer"
            title={isDark ? 'Mode Terang' : 'Mode Gelap'}
          >
            {isDark ? <Sun size={16} className="text-amber-400" /> : <Moon size={16} className="text-stone-600" />}
          </button>
          {/* Logo & judul */}
          <div className="flex justify-center mb-4">
            <img 
              src="/asetra-oren.png" 
              alt="Logo ASETRA" 
              className="w-[160px] md:w-[200px] object-contain"
            />
          </div>
          <h2 className="text-xl md:text-[1.75rem] text-text-main mb-2">Selamat Datang Kembali</h2>
          <p className="text-text-muted">Silakan masuk ke akun Anda</p>
        </div>
        
        {/* Pesan error login */}
        {errorMsg && (
          <div className="text-red-500 bg-red-100 dark:text-red-400 dark:bg-red-900/30 p-3 rounded-[10px] mb-4 text-sm text-center font-medium">
            {errorMsg}
          </div>
        )}

        {/* Form login */}
        <form className="flex flex-col gap-6" onSubmit={handleLogin}>
          {/* Input email */}
          <div className="flex flex-col gap-2">
            <label htmlFor="email" className="text-sm font-medium text-text-main">Email / ID Pengguna</label>
            <input 
              type="text" 
              id="email"
              className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md outline-none transition-[border-color,box-shadow] duration-200 focus:border-orange-500 focus:shadow-[0_0_0_3px_rgba(249,115,22,0.2)] bg-surface text-text-main" 
              placeholder="Masukkan email atau ID Anda"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          
          {/* Input password */}
          <div className="flex flex-col gap-2">
            <label htmlFor="password" className="text-sm font-medium text-text-main">Kata Sandi</label>
            <input 
              type="password" 
              id="password"
              className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md outline-none transition-[border-color,box-shadow] duration-200 focus:border-orange-500 focus:shadow-[0_0_0_3px_rgba(249,115,22,0.2)] bg-surface text-text-main" 
              placeholder="Masukkan kata sandi"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          
          {/* Tombol submit */}
          <button type="submit" className="bg-orange-500 text-white py-[0.875rem] rounded-custom-md font-semibold text-base transition-colors duration-200 mt-2 hover:bg-orange-600 active:scale-[0.98] disabled:opacity-70" disabled={isSubmitting}>
            {isSubmitting ? 'Memproses Masuk...' : 'Masuk'}
          </button>
        </form>

        {/* Link kembali ke beranda */}
        <Link to="/" className="flex items-center justify-center gap-2 mt-6 text-text-muted text-sm hover:text-orange-500 transition-colors">
          <ArrowLeft size={16} /> Kembali ke Beranda
        </Link>
      </div>
    </div>
  );
};

export default Login;
