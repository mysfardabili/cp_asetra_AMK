// Form edit aset + upload manual & invoice
import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Save, Loader2, ArrowLeft } from 'lucide-react';
import { api } from '../../services/api';
import Toast from '../../components/Toast';

const EditAsset = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingFetch, setIsLoadingFetch] = useState(true);
  const [errorFetch, setErrorFetch] = useState(null);
  const [showToast, setShowToast] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [rooms, setRooms] = useState([]);

  const [assetData, setAssetData] = useState({
    name: '',
    serialNumber: '',
    condition: 'Baik',
    category: '',
    room: '',
    price: 0,
    status: 'Tersedia',
    vendor: '',
    purchaseDate: '',
    warrantyEnd: '',
    description: ''
  });

  useEffect(() => {
    const fetchAsset = async () => {
      try {
        const data = await api.get(`/assets/${id}`);
        const roomData = await api.get('/rooms');
        setRooms(roomData.filter(r => r.status === 'Aktif'));

        const catMap = {
          'Alat Medis': 'medis',
          'Non-Medis': 'non-medis',
          'Fasilitas': 'fasilitas',
          'Perangkat IT': 'it'
        };

        const selectedRoom = roomData.find(r => r.id === data.room || r.name === data.room);

        setAssetData({
          name: data.name || '',
          serialNumber: data.serialNumber || '',
          condition: data.condition || 'Baik',
          category: catMap[data.category] || 'medis',
          room: selectedRoom ? selectedRoom.id : '',
          price: data.price || 0,
          status: data.status || 'Tersedia',
          vendor: data.vendor || '',
          purchaseDate: data.purchaseDate || '',
          warrantyEnd: data.warrantyEnd || '',
          description: data.description || ''
        });
      } catch (err) {
        console.error(err);
        setErrorFetch(err.message || 'Gagal memuat data aset');
      } finally {
        setIsLoadingFetch(false);
      }
    };
    fetchAsset();
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');

    try {
      const form = e.currentTarget;
      const formData = new FormData(form);

      await api.put(`/assets/${id}`, formData, true);

      setIsLoading(false);
      setShowToast(true);

      setTimeout(() => {
        navigate('/dashboard/assets');
      }, 1500);
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Gagal menyimpan perubahan');
      setIsLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setAssetData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  if (isLoadingFetch) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4 text-text-muted">
        <Loader2 size={40} className="animate-spin" color="#f97316" />
        <span>Memuat data aset untuk diedit...</span>
      </div>
    );
  }

  if (errorFetch) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center', color: '#ef4444' }}>
        <h3>Gagal Memuat Data Aset</h3>
        <p>{errorFetch}</p>
        <button onClick={() => navigate(-1)} className="bg-orange-500 text-white px-5 py-[0.6rem] rounded-custom-md font-semibold text-sm inline-flex items-center gap-2 no-underline hover:bg-orange-600 transition-colors disabled:opacity-70" style={{ margin: '1rem auto' }}>Kembali</button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 h-full">
      {/* Toast notification */}
      {showToast && <Toast message="Perubahan berhasil disimpan!" onClose={() => setShowToast(false)} />}
      {/* Header with back button */}
      <div className="flex items-center gap-4">
        <button className="bg-transparent text-text-main border border-gray-200 dark:border-gray-600 p-2.5 rounded-custom-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-all flex items-center justify-center shrink-0" onClick={() => navigate(-1)}>
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-2xl font-bold text-text-main m-0 leading-tight">Edit Data Aset {id ? `(${id})` : ''}</h1>
      </div>

      {/* Form card */}
      <div className="bg-surface p-8 rounded-xl shadow-custom-sm border border-border max-w-[800px]">
        {/* Error message */}
        {errorMsg && (
          <div style={{ color: '#ef4444', backgroundColor: '#fee2e2', padding: '0.75rem', borderRadius: '10px', marginBottom: '1.5rem', fontSize: '0.9rem', fontWeight: '500' }}>
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Nama Aset & Serial Number */}
          <div className="flex flex-col md:flex-row gap-6 mb-6">
            <div className="flex flex-col gap-2 flex-1">
              <label className="text-sm font-semibold text-text-main">Nama Aset</label>
              <input type="text" name="name" value={assetData.name} onChange={handleChange} className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main transition-all focus:border-orange-500 focus:shadow-[0_0_0_3px_rgba(249,115,22,0.2)]" placeholder="Masukkan nama aset" required />
            </div>
            <div className="flex flex-col gap-2 flex-1">
              <label className="text-sm font-semibold text-text-main">Nomor Seri / SN</label>
              <input type="text" name="serialNumber" value={assetData.serialNumber} onChange={handleChange} className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main transition-all focus:border-orange-500 focus:shadow-[0_0_0_3px_rgba(249,115,22,0.2)]" placeholder="Masukkan nomor seri" />
            </div>
          </div>

          {/* Kondisi & Kategori */}
          <div className="flex flex-col md:flex-row gap-6 mb-6">
            <div className="flex flex-col gap-2 flex-1">
              <label className="text-sm font-semibold text-text-main">Kondisi Fisik</label>
              <select name="condition" value={assetData.condition} onChange={handleChange} className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main transition-all focus:border-orange-500 focus:shadow-[0_0_0_3px_rgba(249,115,22,0.2)]" required>
                <option value="" disabled>Pilih Kondisi</option>
                <option value="Baik">Baik</option>
                <option value="Rusak">Rusak</option>
                <option value="Perbaikan">Sedang Perbaikan</option>
              </select>
            </div>
            <div className="flex flex-col gap-2 flex-1">
              <label className="text-sm font-semibold text-text-main">Kategori Aset</label>
              <select name="category" value={assetData.category} onChange={handleChange} className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main transition-all focus:border-orange-500 focus:shadow-[0_0_0_3px_rgba(249,115,22,0.2)]" required>
                <option value="">Pilih Kategori</option>
                <option value="medis">Alat Medis</option>
                <option value="non-medis">Non-Medis</option>
                <option value="fasilitas">Fasilitas / Furnitur</option>
                <option value="it">Perangkat IT</option>
              </select>
            </div>
          </div>

          {/* Ruangan & Harga */}
          <div className="flex flex-col md:flex-row gap-6 mb-6">
            <div className="flex flex-col gap-2 flex-1">
              <label className="text-sm font-semibold text-text-main">Ruangan / Lokasi Awal</label>
              <select name="room" value={assetData.room} onChange={handleChange} className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main transition-all focus:border-orange-500 focus:shadow-[0_0_0_3px_rgba(249,115,22,0.2)]" required>
                <option value="">Pilih Ruangan</option>
                {rooms.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-2 flex-1">
              <label className="text-sm font-semibold text-text-main">Harga (Rp)</label>
              <input type="hidden" name="price" value={assetData.price} />
              <input type="text" value={assetData.price ? new Intl.NumberFormat('id-ID').format(assetData.price) : ''} onChange={(e) => setAssetData(prev => ({...prev, price: e.target.value.replace(/\D/g, '')}))} className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main transition-all focus:border-orange-500 focus:shadow-[0_0_0_3px_rgba(249,115,22,0.2)]" placeholder="Masukkan harga aset" required />
            </div>
          </div>

          {/* Status & Vendor */}
          <div className="flex flex-col md:flex-row gap-6 mb-6">
            <div className="flex flex-col gap-2 flex-1">
              <label className="text-sm font-semibold text-text-main">Status Ketersediaan</label>
              <select name="status" value={assetData.status} onChange={handleChange} className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main transition-all focus:border-orange-500 focus:shadow-[0_0_0_3px_rgba(249,115,22,0.2)]" required>
                <option value="Tersedia">Tersedia</option>
                <option value="Dipinjam">Dipinjam RS Lain</option>
              </select>
            </div>
            <div className="flex flex-col gap-2 flex-1">
              <label className="text-sm font-semibold text-text-main">Vendor / Supplier</label>
              <input type="text" name="vendor" value={assetData.vendor} onChange={handleChange} className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main transition-all focus:border-orange-500 focus:shadow-[0_0_0_3px_rgba(249,115,22,0.2)]" placeholder="Nama perusahaan penyedia" />
            </div>
          </div>

          {/* Purchase Date & Warranty */}
          <div className="flex flex-col md:flex-row gap-6 mb-6">
            <div className="flex flex-col gap-2 flex-1">
              <label className="text-sm font-semibold text-text-main">Tanggal Pembelian</label>
              <input type="date" name="purchaseDate" value={assetData.purchaseDate} onChange={handleChange} className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main transition-all focus:border-orange-500 focus:shadow-[0_0_0_3px_rgba(249,115,22,0.2)]" required />
            </div>
            <div className="flex flex-col gap-2 flex-1">
              <label className="text-sm font-semibold text-text-main">Masa Garansi Habis</label>
              <input type="date" name="warrantyEnd" value={assetData.warrantyEnd} onChange={handleChange} className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main transition-all focus:border-orange-500 focus:shadow-[0_0_0_3px_rgba(249,115,22,0.2)]" required />
            </div>
          </div>

          {/* Foto & Manual Book */}
          <div className="flex flex-col md:flex-row gap-6 mb-6">
            <div className="flex flex-col gap-2 flex-1">
              <label className="text-sm font-semibold text-text-main">Foto Aset</label>
              <input type="file" name="image" accept="image/*" className="file:mr-4 file:py-2 file:px-4 file:rounded-custom-md file:border-0 file:text-sm file:font-semibold file:bg-orange-50 dark:file:bg-orange-900/30 file:text-orange-700 dark:file:text-orange-400 hover:file:bg-orange-100 dark:hover:file:bg-orange-900/50 w-full px-4 py-[0.6rem] border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm bg-surface text-text-main transition-all file:cursor-pointer cursor-pointer" />
            </div>
            <div className="flex flex-col gap-2 flex-1">
              <label className="text-sm font-semibold text-text-main">Buku Manual (PDF)</label>
              <input type="file" name="document" accept=".pdf,image/*" className="file:mr-4 file:py-2 file:px-4 file:rounded-custom-md file:border-0 file:text-sm file:font-semibold file:bg-orange-50 dark:file:bg-orange-900/30 file:text-orange-700 dark:file:text-orange-400 hover:file:bg-orange-100 dark:hover:file:bg-orange-900/50 w-full px-4 py-[0.6rem] border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm bg-surface text-text-main transition-all file:cursor-pointer cursor-pointer" />
            </div>
          </div>

          {/* Upload Invoice */}
          <div className="flex flex-col gap-2 flex-1 mb-6">
            <label className="text-sm font-semibold text-text-main">Upload Invoice (Opsional)</label>
            <input type="file" name="invoice" accept=".pdf,image/*" className="file:mr-4 file:py-2 file:px-4 file:rounded-custom-md file:border-0 file:text-sm file:font-semibold file:bg-orange-50 dark:file:bg-orange-900/30 file:text-orange-700 dark:file:text-orange-400 hover:file:bg-orange-100 dark:hover:file:bg-orange-900/50 w-full px-4 py-[0.6rem] border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm bg-surface text-text-main transition-all file:cursor-pointer cursor-pointer" />
          </div>

          {/* Deskripsi Tambahan */}
          <div className="flex flex-col gap-2 flex-1 mb-6">
            <label className="text-sm font-semibold text-text-main">Deskripsi Tambahan</label>
            <textarea name="description" value={assetData.description} onChange={handleChange} className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main transition-all focus:border-orange-500 focus:shadow-[0_0_0_3px_rgba(249,115,22,0.2)] resize-y min-h-[100px]" placeholder="Tuliskan spesifikasi atau catatan tambahan"></textarea>
          </div>

          {/* Form actions */}
          <div className="flex justify-end gap-4 mt-8 pt-6 border-t border-border">
            <Link to="/dashboard/assets" className="bg-transparent text-text-main border border-gray-200 dark:border-gray-600 px-5 py-[0.6rem] rounded-custom-md font-semibold text-sm inline-flex items-center gap-2 no-underline hover:bg-gray-100 dark:hover:bg-gray-700 transition-all">Batal</Link>
            <button type="submit" className="bg-orange-500 text-white px-5 py-[0.6rem] rounded-custom-md font-semibold text-sm inline-flex items-center gap-2 no-underline hover:bg-orange-600 transition-colors disabled:opacity-70" disabled={isLoading} style={{ opacity: isLoading ? 0.7 : 1 }}>
              {isLoading ? (
                <><Loader2 size={18} className="animate-spin" /> Menyimpan...</>
              ) : (
                <><Save size={18} /> Simpan Perubahan</>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditAsset;
