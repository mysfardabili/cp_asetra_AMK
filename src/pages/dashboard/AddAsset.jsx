// Form tambah aset baru
import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Save, Loader2 } from 'lucide-react';
import { api } from '../../services/api';
import Toast from '../../components/Toast';

const AddAsset = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const type = searchParams.get('type') || 'baru';
  const isLama = type === 'lama';

  const [isLoading, setIsLoading] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [rooms, setRooms] = useState([]);
  const [displayPrice, setDisplayPrice] = useState('');

  const handlePriceChange = (e) => {
    const value = e.target.value.replace(/\D/g, '');
    setDisplayPrice(value ? new Intl.NumberFormat('id-ID').format(value) : '');
  };

  React.useEffect(() => {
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');

    try {
      const form = e.currentTarget;
      const formData = new FormData(form);

      await api.post('/assets', formData, true);

      setIsLoading(false);
      setShowToast(true);

      setTimeout(() => {
        navigate('/dashboard/assets');
      }, 1500);
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Gagal menyimpan aset');
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 h-full">
      {/* Toast notification */}
      {showToast && <Toast message="Aset berhasil ditambahkan!" onClose={() => setShowToast(false)} />}
      {/* Header with back button */}
      <div className="flex items-center gap-4">
        <button className="bg-transparent text-text-main border border-gray-200 dark:border-gray-600 p-2.5 rounded-custom-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-all flex items-center justify-center shrink-0" onClick={() => navigate(-1)}>
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-2xl font-bold text-text-main m-0 leading-tight">{isLama ? 'Tambah Aset Lama' : 'Tambah Aset Baru'}</h1>
      </div>

      {/* Form card */}
      <div className="bg-surface p-8 rounded-xl shadow-custom-sm border border-border max-w-[800px]">
        {/* Error message */}
        {errorMsg && (
          <div className="text-red-500 bg-red-100 dark:bg-red-900/30 p-3 rounded-[10px] mb-6 text-sm font-medium">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Nama Aset & Serial Number */}
          <div className="flex flex-col md:flex-row gap-6 mb-6">
            <div className="flex flex-col gap-2 flex-1">
              <label className="text-sm font-semibold text-text-main">Nama Aset</label>
              <input type="text" name="name" className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main transition-all focus:border-orange-500 focus:shadow-[0_0_0_3px_rgba(249,115,22,0.2)]" placeholder="Masukkan nama aset" required />
            </div>
            <div className="flex flex-col gap-2 flex-1">
              <label className="text-sm font-semibold text-text-main">Nomor Seri / SN</label>
              <input type="text" name="serialNumber" className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main transition-all focus:border-orange-500 focus:shadow-[0_0_0_3px_rgba(249,115,22,0.2)]" placeholder="Masukkan nomor seri" />
            </div>
          </div>

          {/* Kondisi & Kategori */}
          <div className="flex flex-col md:flex-row gap-6 mb-6">
            <div className="flex flex-col gap-2 flex-1">
              <label className="text-sm font-semibold text-text-main">Kondisi Fisik</label>
              <select name="condition" className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main transition-all focus:border-orange-500 focus:shadow-[0_0_0_3px_rgba(249,115,22,0.2)]" required defaultValue="">
                <option value="" disabled>Pilih Kondisi</option>
                <option value="Baik">Baik</option>
                <option value="Rusak">Rusak</option>
                <option value="Perbaikan">Sedang Perbaikan</option>
              </select>
            </div>
            <div className="flex flex-col gap-2 flex-1">
              <label className="text-sm font-semibold text-text-main">Kategori Aset</label>
              <select name="category" className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main transition-all focus:border-orange-500 focus:shadow-[0_0_0_3px_rgba(249,115,22,0.2)]" required defaultValue="">
                <option value="" disabled>Pilih Kategori</option>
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
              <select name="room" className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main transition-all focus:border-orange-500 focus:shadow-[0_0_0_3px_rgba(249,115,22,0.2)]" required defaultValue="">
                <option value="" disabled>Pilih Ruangan</option>
                {rooms.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-2 flex-1">
              <label className="text-sm font-semibold text-text-main">Harga (Rp)</label>
              <input type="hidden" name="price" value={displayPrice.replace(/\D/g, '')} />
              <input type="text" value={displayPrice} onChange={handlePriceChange} className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main transition-all focus:border-orange-500 focus:shadow-[0_0_0_3px_rgba(249,115,22,0.2)]" placeholder="Masukkan harga aset" required />
            </div>
          </div>

          {/* Status & Vendor */}
          <div className="flex flex-col md:flex-row gap-6 mb-6">
            <div className="flex flex-col gap-2 flex-1">
              <label className="text-sm font-semibold text-text-main">Status Ketersediaan</label>
              <select name="status" className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main transition-all focus:border-orange-500 focus:shadow-[0_0_0_3px_rgba(249,115,22,0.2)]" required defaultValue="Tersedia">
                <option value="Tersedia">Tersedia</option>
                <option value="Dipinjam">Dipinjam RS Lain</option>
              </select>
            </div>
            <div className="flex flex-col gap-2 flex-1">
              <label className="text-sm font-semibold text-text-main">Vendor / Supplier</label>
              <input type="text" name="vendor" className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main transition-all focus:border-orange-500 focus:shadow-[0_0_0_3px_rgba(249,115,22,0.2)]" placeholder="Nama perusahaan penyedia" />
            </div>
          </div>

          {/* Purchase Date & Warranty */}
          <div className="flex flex-col md:flex-row gap-6 mb-6">
            <div className="flex flex-col gap-2 flex-1">
              <label className="text-sm font-semibold text-text-main">Tanggal Pembelian</label>
              <input type="date" name="purchaseDate" className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main transition-all focus:border-orange-500 focus:shadow-[0_0_0_3px_rgba(249,115,22,0.2)]" required />
            </div>
            <div className="flex flex-col gap-2 flex-1">
              <label className="text-sm font-semibold text-text-main">Masa Garansi Habis</label>
              <input type="date" name="warrantyEnd" className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main transition-all focus:border-orange-500 focus:shadow-[0_0_0_3px_rgba(249,115,22,0.2)]" required />
            </div>
          </div>

          {/* Foto & Manual Book */}
          <div className="flex flex-col md:flex-row gap-6 mb-6">
            <div className="flex flex-col gap-2 flex-1">
              <label className="text-sm font-semibold text-text-main">Foto Aset</label>
              <input type="file" name="image" accept="image/*" className="file:mr-4 file:py-2 file:px-4 file:rounded-custom-md file:border-0 file:text-sm file:font-semibold file:bg-orange-50 dark:file:bg-orange-900/30 file:text-orange-700 dark:file:text-orange-400 hover:file:bg-orange-100 dark:hover:file:bg-orange-900/50 w-full px-4 py-[0.6rem] border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm bg-surface text-text-main transition-all focus:border-orange-500 focus:shadow-[0_0_0_3px_rgba(249,115,22,0.2)] file:cursor-pointer cursor-pointer" />
            </div>
            <div className="flex flex-col gap-2 flex-1">
              <label className="text-sm font-semibold text-text-main">Buku Manual (PDF)</label>
              <input type="file" name="document" accept=".pdf,image/*" className="file:mr-4 file:py-2 file:px-4 file:rounded-custom-md file:border-0 file:text-sm file:font-semibold file:bg-orange-50 dark:file:bg-orange-900/30 file:text-orange-700 dark:file:text-orange-400 hover:file:bg-orange-100 dark:hover:file:bg-orange-900/50 w-full px-4 py-[0.6rem] border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm bg-surface text-text-main transition-all focus:border-orange-500 focus:shadow-[0_0_0_3px_rgba(249,115,22,0.2)] file:cursor-pointer cursor-pointer" />
            </div>
          </div>

          {/* Upload Invoice */}
          <div className="flex flex-col gap-2 flex-1 mb-6">
            <label className="text-sm font-semibold text-text-main">Upload Invoice (Opsional)</label>
            <input type="file" name="invoice" accept=".pdf,image/*" className="file:mr-4 file:py-2 file:px-4 file:rounded-custom-md file:border-0 file:text-sm file:font-semibold file:bg-orange-50 dark:file:bg-orange-900/30 file:text-orange-700 dark:file:text-orange-400 hover:file:bg-orange-100 dark:hover:file:bg-orange-900/50 w-full px-4 py-[0.6rem] border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm bg-surface text-text-main transition-all focus:border-orange-500 focus:shadow-[0_0_0_3px_rgba(249,115,22,0.2)] file:cursor-pointer cursor-pointer" />
          </div>

          {/* Deskripsi Tambahan */}
          <div className="flex flex-col gap-2 flex-1 mb-6">
            <label className="text-sm font-semibold text-text-main">Deskripsi Tambahan</label>
            <textarea name="description" className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main transition-all focus:border-orange-500 focus:shadow-[0_0_0_3px_rgba(249,115,22,0.2)] resize-y min-h-[100px]" placeholder="Tuliskan spesifikasi atau catatan tambahan"></textarea>
          </div>

          {/* Form actions */}
          <div className="flex justify-end gap-4 mt-8 pt-6 border-t border-border">
            <Link to="/dashboard/assets" className="bg-transparent text-text-main border border-gray-200 dark:border-gray-600 px-5 py-[0.6rem] rounded-custom-md font-semibold text-sm inline-flex items-center gap-2 no-underline hover:bg-gray-100 dark:hover:bg-gray-700 transition-all">Batal</Link>
            <button type="submit" className="bg-orange-500 text-white px-5 py-[0.6rem] rounded-custom-md font-semibold text-sm inline-flex items-center gap-2 no-underline hover:bg-orange-600 transition-colors disabled:opacity-70" disabled={isLoading} style={{ opacity: isLoading ? 0.7 : 1 }}>
              {isLoading ? (
                <><Loader2 size={18} className="animate-spin" /> Menyimpan...</>
              ) : (
                <><Save size={18} /> Simpan Aset</>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddAsset;
