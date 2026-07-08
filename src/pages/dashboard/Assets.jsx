// Tabel daftar aset dengan search, filter & pagination
import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Search, Edit2, Trash2, QrCode, Eye, Loader2, MoreVertical } from 'lucide-react';
import { api } from '../../services/api';
import Toast from '../../components/Toast';
import Pagination from '../../components/Pagination';

// Format angka ke Rupiah
const formatRupiah = (number) => {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(number);
};

const Assets = () => {
  // State search & filter
  const [searchParams, setSearchParams] = useSearchParams();
  const querySearch = searchParams.get('search') || '';
  const [searchTerm, setSearchTerm] = useState(querySearch);
  const [prevQuerySearch, setPrevQuerySearch] = useState(querySearch);
  const [assets, setAssets] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  // State UI
  const [showToast, setShowToast] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [qrModalAsset, setQrModalAsset] = useState(null);
  const [openDropdownId, setOpenDropdownId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  // Tutup dropdown saat klik di luar
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest('.action-dropdown')) {
        setOpenDropdownId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Search params sync
  if (querySearch !== prevQuerySearch) {
    setSearchTerm(querySearch);
    setPrevQuerySearch(querySearch);
  }

  // Fetch aset dengan debounce 300ms
  useEffect(() => {
    const fetchAssets = async () => {
      setIsLoading(true);
      try {
        const data = await api.get(`/assets?search=${searchTerm}`);
        setAssets(data);
        setCurrentPage(1);
      } catch (err) {
        console.error('Failed to fetch assets:', err);
      } finally {
        setIsLoading(false);
      }
    };

    const delayDebounceFn = setTimeout(() => {
      fetchAssets();
      if (searchTerm) {
        setSearchParams({ search: searchTerm }, { replace: true });
      } else {
        setSearchParams({}, { replace: true });
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm, setSearchParams]);

  const totalItems = assets.length;
  const paginatedAssets = assets.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  // Set target aset yang akan dihapus
  const handleDelete = (asset) => {
    setDeleteTarget(asset);
  };

  // Konfirmasi hapus aset
  const confirmDelete = async () => {
    try {
      await api.delete(`/assets/${deleteTarget.id}`);
      setAssets(prev => prev.filter(a => a.id !== deleteTarget.id));
      const deletedName = deleteTarget.name;
      setDeleteTarget(null);
      setToastMsg(`Aset "${deletedName}" berhasil dihapus.`);
      setShowToast(true);
    } catch (err) {
      alert(`Gagal menghapus aset: ${err.message}`);
    }
  };

  // Buka modal QR code
  // eslint-disable-next-line no-unused-vars
  const _handlePrintQR = (asset) => {
    setQrModalAsset(asset);
  };

  // Cetak label QR ke window baru
  const handlePrint = () => {
    if (!qrModalAsset) return;
    const qrUrl = 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=' + encodeURIComponent(window.location.origin + '/technician/scan?assetId=' + qrModalAsset.id);
    const printWindow = window.open('', '_blank');
    const roomName = qrModalAsset.room?.name || qrModalAsset.room || '-';
    printWindow.document.write('<html><head><title>Cetak QR - ' + qrModalAsset.id + '</title><style>@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&display=swap");body{font-family:"Inter",sans-serif;display:flex;justify-content:center;align-items:center;height:100vh;margin:0;background-color:#fff}.label-card{border:3px solid #0f172a;border-radius:16px;padding:20px;width:300px;text-align:center;box-shadow:0 4px 6px rgba(0,0,0,0.05)}.header{font-size:0.8rem;font-weight:800;color:#f97316;letter-spacing:1px;margin-bottom:12px;border-bottom:2px solid #f1f5f9;padding-bottom:8px}.qr-img{width:180px;height:180px;margin:10px auto}.asset-id{font-size:1.25rem;font-weight:800;color:#0f172a;margin:10px 0 5px 0}.asset-name{font-size:0.95rem;font-weight:600;color:#475569;margin:0 0 5px 0}.asset-room{font-size:0.8rem;font-weight:600;color:#64748b;margin:0}.footer-text{font-size:0.65rem;color:#94a3b8;margin-top:15px;border-top:1px solid #f1f5f9;padding-top:8px}</style></head><body><div class="label-card"><div class="header">ASETRA HOSPITAL MANAGEMENT</div><img class="qr-img" src="' + qrUrl + '" alt="QR Code" /><div class="asset-id">' + qrModalAsset.id + '</div><div class="asset-name">' + qrModalAsset.name + '</div><div class="asset-room">Ruangan: ' + roomName + '</div><div class="footer-text">Pindai dengan Kamera HP untuk Lapor / Detail</div></div><script>window.onload=function(){window.print();setTimeout(function(){window.close();},500);};</script></body></html>');
    printWindow.document.close();
  };

  return (
    <div className="flex flex-col gap-6 h-full">
      {/* Toast notification */}
      {showToast && <Toast message={toastMsg} onClose={() => setShowToast(false)} />}

      {/* Modal konfirmasi hapus */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/40 z-[1000] flex items-center justify-center backdrop-blur-sm">
          <div className="bg-surface rounded-[20px] p-8 max-w-[420px] w-[90%] shadow-[0_25px_50px_rgba(0,0,0,0.15)] text-center border border-gray-100 dark:border-gray-700">
            <div className="w-[60px] h-[60px] rounded-full bg-red-100 dark:bg-red-950/20 flex items-center justify-center mx-auto mb-6">
              <Trash2 size={28} className="text-red-500" />
            </div>
            <h3 className="m-0 mb-2 text-[1.3rem] text-text-main font-bold">Hapus Aset?</h3>
            <p className="text-text-muted mb-8 leading-relaxed">
              Anda yakin ingin menghapus <strong>"{deleteTarget.name}"</strong> ({deleteTarget.id})? Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="flex gap-2.5 justify-center">
              <button onClick={() => setDeleteTarget(null)} className="flex-1 bg-transparent text-text-main border border-gray-200 dark:border-gray-600 px-5 py-[0.6rem] rounded-custom-md font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-gray-100 dark:hover:bg-gray-700 transition-all">Batal</button>
              <button onClick={confirmDelete} className="flex-1 bg-red-500 text-white px-5 py-[0.6rem] rounded-custom-md font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-red-600 transition-colors">Ya, Hapus</button>
            </div>
          </div>
        </div>
      )}

      {/* Header & tombol tambah */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 md:gap-0">
        <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
          <Link to="/dashboard/assets/add?type=baru" className="bg-orange-500 text-white px-5 py-[0.6rem] rounded-custom-md font-semibold text-sm inline-flex items-center gap-2 no-underline hover:bg-orange-600 transition-colors disabled:opacity-70 justify-center sm:justify-start">
            <Plus size={18} /> Tambah Barang Baru
          </Link>
          <Link to="/dashboard/assets/add?type=lama" className="bg-orange-500 text-white px-5 py-[0.6rem] rounded-custom-md font-semibold text-sm inline-flex items-center gap-2 no-underline hover:bg-orange-600 transition-colors disabled:opacity-70 justify-center sm:justify-start">
            <Plus size={18} /> Tambah Barang Lama
          </Link>
        </div>
      </div>

      {/* Card tabel */}
      <div className="bg-surface rounded-xl shadow-custom-sm border border-border overflow-hidden flex flex-col flex-1 min-h-0">
        {/* Search bar */}
        <div className="px-4 md:px-6 py-4 flex flex-col md:flex-row justify-between gap-3 border-b border-border bg-gray-50 dark:bg-gray-800/50">
          <div className="relative w-full">
            <Search size={16} className="absolute left-[10px] top-[10px] text-text-muted" />
            <input
              type="text"
              className="pl-8 pr-4 py-2 border border-gray-200 dark:border-gray-600 rounded-custom-md w-full text-sm outline-none focus:border-orange-500 focus:shadow-[0_0_0_2px_rgba(249,115,22,0.2)] dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400"
              placeholder="Cari nama aset atau ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* Loading, list, atau kosong */}
        <div className="overflow-auto flex-1 min-h-0">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-16 gap-4 text-text-muted">
              <Loader2 size={36} className="animate-spin text-orange-500" />
              <span>Memuat data aset...</span>
            </div>
          ) : assets.length > 0 ? (
            <table className="w-full border-collapse text-left">
              <thead>
                <tr>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border sticky top-0 z-10">ID Aset</th>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border sticky top-0 z-10">Nama Aset</th>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border sticky top-0 z-10">Lokasi</th>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border sticky top-0 z-10">No. Seri</th>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border sticky top-0 z-10">Harga</th>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border sticky top-0 z-10">Status</th>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border sticky top-0 z-10">Kondisi</th>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border sticky top-0 z-10">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {paginatedAssets.map(asset => (
                  <tr key={asset.id} className="hover:bg-gray-50 dark:hover:bg-gray-900">
                    <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle font-medium">
                      <Link to={`/dashboard/assets/detail/${asset.id}`} className="text-orange-500 hover:underline">{asset.id}</Link>
                    </td>
                    <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle">
                      <Link to={`/dashboard/assets/detail/${asset.id}`} className="text-inherit hover:underline font-semibold">{asset.name}</Link>
                    </td>
                    <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle">{asset.room?.name || asset.room || '-'}</td>
                    <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle">{asset.serialNumber}</td>
                    <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle">{formatRupiah(asset.price)}</td>
                    <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle">
                      <span className={`px-3 py-1 rounded-[2rem] text-xs font-semibold inline-block ${asset.status === 'Tersedia' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' : 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400'}`}>
                        {asset.status === 'Dipinjam' ? 'Dipinjam RS Lain' : asset.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle">
                      <span className={`px-3 py-1 rounded-[2rem] text-xs font-semibold inline-block ${asset.condition === 'Baik' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' :
                          asset.condition === 'Rusak' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' : 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400'
                        }`}>
                        {asset.condition}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle">
                      <div className="relative action-dropdown inline-block">
                        <button 
                          onClick={() => setOpenDropdownId(openDropdownId === asset.id ? null : asset.id)}
                          className={`p-1.5 rounded-md transition-colors ${openDropdownId === asset.id ? 'text-orange-500 bg-orange-50 dark:bg-orange-900/30' : 'text-slate-400 hover:text-orange-500 hover:bg-orange-50 dark:hover:bg-orange-900/30 dark:hover:text-orange-400'}`}
                          title="Aksi"
                        >
                          <MoreVertical size={18} />
                        </button>
                        
                        {openDropdownId === asset.id && (
                          <div className="absolute right-4 top-1/2 -translate-y-1/2 bg-white dark:bg-slate-800 rounded-lg shadow-[0_5px_15px_rgba(0,0,0,0.1)] dark:shadow-[0_5px_15px_rgba(0,0,0,0.3)] border border-gray-100 dark:border-gray-700 w-36 z-50 overflow-hidden flex flex-col py-1">
                            <Link to={`/dashboard/assets/detail/${asset.id}`} className="px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-700 flex items-center gap-2.5 transition-colors no-underline">
                              <Eye size={16} className="text-blue-500" /> Detail
                            </Link>
                            <Link to={`/dashboard/assets/edit/${asset.id}`} className="px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-700 flex items-center gap-2.5 transition-colors no-underline">
                              <Edit2 size={16} className="text-green-500" /> Edit
                            </Link>
                            <button onClick={() => { setQrModalAsset(asset); setOpenDropdownId(null); }} className="px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-700 flex items-center gap-2.5 transition-colors w-full text-left border-none bg-transparent cursor-pointer">
                              <QrCode size={16} className="text-purple-500" /> Cetak QR
                            </button>
                            <button onClick={() => { handleDelete(asset); setOpenDropdownId(null); }} className="px-4 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-2.5 transition-colors w-full text-left font-medium border-none bg-transparent cursor-pointer">
                              <Trash2 size={16} /> Hapus
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="py-12 text-center text-text-muted">
              <div className="mb-4 flex justify-center">
                <Search size={48} className="text-border" />
              </div>
              <h3 className="text-[1.2rem] mb-2 text-text-main font-bold">Data tidak ditemukan</h3>
              <p>Maaf, kami tidak dapat menemukan aset dengan kata kunci "{searchTerm}".</p>
            </div>
          )}
        </div>

        {/* Pagination */}
        {!isLoading && assets.length > 0 && (
          <Pagination
            totalItems={totalItems}
            itemsPerPage={itemsPerPage}
            currentPage={currentPage}
            onPageChange={setCurrentPage}
          />
        )}
      </div>

      {/* Modal QR code */}
      {qrModalAsset && (
        <div className="fixed inset-0 bg-black/40 z-[1000] flex items-center justify-center backdrop-blur-sm">
          <div className="bg-surface rounded-[24px] p-6 max-w-[360px] w-[90%] shadow-[0_25px_50px_rgba(0,0,0,0.15)] text-center border border-gray-100 dark:border-gray-700 flex flex-col items-center">
            <h3 className="m-0 mb-4 text-[1.2rem] text-text-main font-bold font-sans">Label QR Code Aset</h3>
            
            <div className="border-2 border-slate-800 dark:border-slate-600 rounded-2xl p-5 w-full bg-white text-slate-900 flex flex-col items-center shadow-sm mb-6">
              <div className="text-[0.75rem] font-extrabold text-orange-500 tracking-wider mb-2">ASETRA HOSPITAL MANAGEMENT</div>
              <img 
                src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(`${window.location.origin}/technician/scan?assetId=${qrModalAsset.id}`)}`} 
                alt="QR Code Preview" 
                className="w-[160px] h-[160px] my-2"
              />
              <div className="text-lg font-black tracking-tight text-slate-900 mt-2">{qrModalAsset.id}</div>
              <div className="text-sm font-bold text-slate-700 mt-0.5">{qrModalAsset.name}</div>
              <div className="text-xs text-slate-500 mt-0.5">Ruangan: {qrModalAsset.room?.name || qrModalAsset.room || '-'}</div>
            </div>

            <div className="flex gap-2 w-full">
              <button 
                onClick={() => setQrModalAsset(null)} 
                className="flex-1 bg-transparent text-text-main border border-gray-200 dark:border-gray-600 px-5 py-[0.6rem] rounded-custom-md font-semibold text-sm inline-flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-700 transition-all"
              >
                Tutup
              </button>
              <button 
                onClick={handlePrint} 
                className="flex-1 bg-orange-500 hover:bg-orange-600 text-white px-5 py-[0.6rem] rounded-custom-md font-semibold text-sm inline-flex items-center justify-center gap-2 transition-all"
              >
                Cetak Label
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Assets;
