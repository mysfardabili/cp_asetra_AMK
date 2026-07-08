// Form mutasi aset antar ruang
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { RefreshCw, ArrowLeft, Loader2 } from 'lucide-react';
import { api } from '../../services/api';
import Toast from '../../components/Toast';
import AssetAutocomplete from '../../components/AssetAutocomplete';

const AddMutation = () => {
  const navigate = useNavigate();
  // State form
  const [assetId, setAssetId] = useState('');
  const [assetName, setAssetName] = useState('');
  const [sourceLocation, setSourceLocation] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [rooms, setRooms] = useState([]);

  useEffect(() => {
    const fetchRooms = async () => {
      try {
        const data = await api.get('/rooms');
        setRooms(data.filter(r => r.status === 'Aktif'));
      } catch (err) {
        console.error(err);
      }
    };
    fetchRooms();
  }, []);

  useEffect(() => {
    const fetchAssetLocation = async () => {
      if (!assetId.trim()) {
        setSourceLocation('');
        setAssetName('');
        return;
      }
      try {
        const data = await api.get(`/assets/${assetId.trim()}`);
        setSourceLocation(data.room?.name || data.room || 'Gudang Alat');
        setAssetName(data.name || 'Tidak diketahui');
      } catch (err) {
        setSourceLocation('Aset tidak ditemukan');
        setAssetName('');
      }
    };

    const delayDebounceFn = setTimeout(() => {
      fetchAssetLocation();
    }, 400);

    return () => clearTimeout(delayDebounceFn);
  }, [assetId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (sourceLocation === 'Aset tidak ditemukan' || !sourceLocation) {
      setErrorMsg('ID Aset tidak valid. Silakan periksa kembali.');
      return;
    }
    setIsLoading(true);
    setErrorMsg('');

    try {
      const form = e.currentTarget;
      const formData = new FormData(form);
      const data = {
        assetId: assetId.trim(),
        targetLocation: formData.get('targetLocation'),
        notes: formData.get('notes'),
        requesterName: formData.get('requesterName'),
      };

      await api.post('/mutations', data);

      setIsLoading(false);
      setShowToast(true);

      setTimeout(() => {
        navigate('/dashboard/mutation');
      }, 1500);
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Gagal mengajukan mutasi.');
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 h-full">
      {showToast && <Toast message="Pengajuan mutasi berhasil dikirim!" onClose={() => setShowToast(false)} />}
      <div className="flex items-center gap-4">
        <button className="bg-transparent text-text-main border border-gray-200 dark:border-gray-600 p-2.5 rounded-custom-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-all flex items-center justify-center shrink-0" onClick={() => navigate(-1)}>
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-2xl font-bold text-text-main m-0 leading-tight">Form Pengajuan Mutasi Aset</h1>
      </div>

      <div className="bg-surface p-8 rounded-xl shadow-custom-sm border border-border max-w-[800px]">
        {errorMsg && (
          <div className="text-red-500 bg-red-100 p-3 rounded-[10px] mb-6 text-[0.9rem] font-medium">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="flex flex-col md:flex-row gap-6 mb-6">
            <div className="flex flex-col gap-2 flex-1">
              <label className="text-sm font-semibold text-text-main">ID Aset / Scan QR</label>
              <AssetAutocomplete 
                value={assetId}
                onChange={setAssetId}
                placeholder="Contoh: AST-001" 
                required 
              />
            </div>
            <div className="flex flex-col gap-2 flex-1">
              <label className="text-sm font-semibold text-text-main">Penanggung Jawab Pemindahan</label>
              <input type="text" name="requesterName" className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main transition-all focus:border-orange-500 focus:shadow-[0_0_0_3px_rgba(249,115,22,0.2)]" placeholder="Nama petugas/perawat" required />
            </div>
          </div>

          <div className="flex flex-col md:flex-row gap-6 mb-6">
            <div className="flex flex-col gap-2 flex-1">
              <label className="text-sm font-semibold text-text-main">Nama Aset (Otomatis)</label>
              <input 
                type="text" 
                className={`w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface transition-all focus:border-orange-500 focus:shadow-[0_0_0_3px_rgba(249,115,22,0.2)] ${
                  !assetName && sourceLocation === 'Aset tidak ditemukan' ? 'text-red-500 font-bold' : 'text-text-main'
                }`} 
                value={assetName || (sourceLocation === 'Aset tidak ditemukan' ? 'Aset tidak ditemukan' : '')} 
                disabled 
              />
            </div>
            <div className="flex flex-col gap-2 flex-1">
              <label className="text-sm font-semibold text-text-main">Lokasi Asal (Otomatis)</label>
              <input 
                type="text" 
                className={`w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface transition-all focus:border-orange-500 focus:shadow-[0_0_0_3px_rgba(249,115,22,0.2)] ${
                  sourceLocation === 'Aset tidak ditemukan' ? 'text-red-500 font-bold' : 'text-text-main'
                }`} 
                value={sourceLocation} 
                disabled 
              />
            </div>
          </div>

          <div className="flex flex-col md:flex-row gap-6 mb-6">
            <div className="flex flex-col gap-2 flex-1 w-full md:w-1/2">
              {/* Spacer so it aligns with standard layout if needed, or just let target take half */}
              <label className="text-sm font-semibold text-text-main">Lokasi Tujuan</label>
              <select name="targetLocation" className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main transition-all focus:border-orange-500 focus:shadow-[0_0_0_3px_rgba(249,115,22,0.2)]" required defaultValue="">
                <option value="" disabled>Pilih Ruangan Tujuan</option>
                {rooms.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-2 flex-1 mb-6">
            <label className="text-sm font-semibold text-text-main">Alasan Mutasi</label>
            <textarea name="notes" className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main transition-all focus:border-orange-500 focus:shadow-[0_0_0_3px_rgba(249,115,22,0.2)]" placeholder="Jelaskan alasan pemindahan (misal: permintaan dokter bedah, perbaikan ruangan, dll)" required></textarea>
          </div>

          <div className="flex justify-end gap-4 mt-8 pt-6 border-t border-border">
            <Link to="/dashboard/mutation" className="bg-transparent text-text-main border border-gray-200 dark:border-gray-600 px-5 py-[0.6rem] rounded-custom-md font-semibold text-sm inline-flex items-center gap-2 no-underline hover:bg-gray-100 dark:hover:bg-gray-700 transition-all">Batal</Link>
            <button type="submit" className="bg-orange-500 text-white px-5 py-[0.6rem] rounded-custom-md font-semibold text-sm inline-flex items-center gap-2 no-underline hover:bg-orange-600 transition-colors disabled:opacity-70" disabled={isLoading || sourceLocation === 'Aset tidak ditemukan' || !sourceLocation}>
              {isLoading ? (
                <><Loader2 size={18} className="spin" /> Mengajukan...</>
              ) : (
                <><RefreshCw size={18} /> Ajukan Mutasi</>
              )}
            </button>
          </div>
        </form>
      </div>

      <style>{`
        .spin { animation: spin 1s linear infinite; }
        @keyframes spin { 100% { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
};

export default AddMutation;
