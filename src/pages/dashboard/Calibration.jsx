// Jadwal kalibrasi aset + modal edit
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Calendar, CheckCircle, AlertTriangle, Download, Loader2, Edit2, Save, X, UploadCloud } from 'lucide-react';
import { api } from '../../services/api';
import Toast from '../../components/Toast';

const STATUS_FILTERS = ['Semua', 'Aman', 'Akan Datang', 'Kadaluarsa', 'Gagal Uji'];

const Calibration = () => {
  // State search & filter
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [calibrations, setCalibrations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  // State UI
  const [showToast, setShowToast] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [editTarget, setEditTarget] = useState(null);
  // State form edit
  const [editLoading, setEditLoading] = useState(false);
  const [editFetching, setEditFetching] = useState(false);
  const [editData, setEditData] = useState({
    assetId: '',
    calibrationDate: '',
    nextCalibrationDate: '',
    vendorSelect: '',
    vendorManual: '',
    status: 'Menunggu',
    certificateNumber: '',
    notes: '',
  });
  const [editFile, setEditFile] = useState(null);
  const [editFileName, setEditFileName] = useState('');
  const [editError, setEditError] = useState('');

  const fetchCalibrations = async () => {
    try {
      const data = await api.get('/calibrations');
      setCalibrations(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchCalibrations();
  }, []);

  const openEditModal = async (cal) => {
    setEditTarget(cal);
    setEditFetching(true);
    setEditError('');
    setEditFile(null);
    setEditFileName('');
    try {
      const detail = await api.get(`/calibrations/${cal.id}`);
      const predefinedVendors = ['BPFK (Balai Pengamanan Fasilitas Kesehatan)', 'PT Indofarma Global Medika', 'PT Global Nuansa Nusantara', 'Teknisi Internal RS'];
      const vendorVal = detail.vendor || '';
      const isPredefined = predefinedVendors.includes(vendorVal) || vendorVal === '';
      setEditData({
        assetId: detail.assetId || '',
        calibrationDate: detail.calibrationDate || '',
        nextCalibrationDate: detail.nextCalibrationDate || '',
        vendorSelect: isPredefined ? vendorVal : 'Lainnya',
        vendorManual: isPredefined ? '' : vendorVal,
        status: detail.status || 'Menunggu',
        certificateNumber: detail.certificateNumber || '',
        notes: detail.notes || '',
      });
    } catch {
      setEditError('Gagal memuat data kalibrasi');
    } finally {
      setEditFetching(false);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setEditLoading(true);
    setEditError('');
    try {
      const formData = new FormData();
      const vendor = editData.vendorSelect === 'Lainnya' ? editData.vendorManual : editData.vendorSelect;
      formData.append('status', editData.status);
      formData.append('vendor', vendor);
      formData.append('calibrationDate', editData.calibrationDate);
      formData.append('nextCalibrationDate', editData.nextCalibrationDate);
      formData.append('certificateNumber', editData.certificateNumber);
      formData.append('notes', editData.notes);
      if (editFile) {
        formData.append('certificate', editFile);
      }
      await api.put(`/calibrations/${editTarget.id}`, formData, true);
      setToastMsg('Data kalibrasi berhasil diperbarui!');
      setShowToast(true);
      setEditTarget(null);
      fetchCalibrations();
    } catch (err) {
      setEditError(err.message || 'Gagal menyimpan perubahan');
    } finally {
      setEditLoading(false);
    }
  };

  const getStatus = (cal) => {
    if (cal.status === 'Lulus') return 'Aman';
    if (cal.status === 'Gagal') return 'Gagal Uji';
    const now = new Date();
    const nextDate = new Date(cal.nextCalibrationDate);
    if (nextDate < now) return 'Kadaluarsa';
    return 'Akan Datang';
  };

  const filteredCalibrations = calibrations.filter(cal => {
    const term = (searchTerm || '').toLowerCase();
    const idMatch = (cal.id || '').toLowerCase().includes(term);
    const assetMatch = (cal.assetId || '').toLowerCase().includes(term) || (cal.asset?.name || '').toLowerCase().includes(term);
    if (!idMatch && !assetMatch) return false;
    if (statusFilter === 'Semua') return true;
    return getStatus(cal) === statusFilter;
  });

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Belum diuji';
    return new Date(dateStr).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  return (
    <div className="flex flex-col gap-6 h-full">
      {/* Toast notification */}
      {showToast && <Toast message={toastMsg} onClose={() => setShowToast(false)} />}
      {/* Header & add button */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 md:gap-0">
        <h1 className="text-xl md:text-2xl font-bold text-text-main">Kalibrasi & Maintenance Rutin</h1>
        <Link to="/dashboard/calibration/add" className="bg-orange-500 text-white px-5 py-[0.6rem] rounded-custom-md font-semibold text-sm inline-flex items-center gap-2 no-underline hover:bg-orange-600 transition-colors disabled:opacity-70 justify-center w-full md:w-auto">
          <Plus size={18} /> Catat Kalibrasi Baru
        </Link>
      </div>

      {/* Card table */}
      <div className="bg-surface rounded-xl shadow-custom-sm border border-border overflow-hidden flex flex-col">
        {/* Search & filter bar */}
        <div className="px-4 md:px-6 py-4 flex flex-col md:flex-row justify-between gap-3 border-b border-border bg-gray-50 dark:bg-gray-800/50">
          <div className="relative w-full md:w-1/2">
            <Search size={16} className="text-text-muted absolute left-[10px] top-[10px]" />
            <input 
              type="text" 
              className="px-4 py-2 border border-gray-200 dark:border-gray-600 rounded-custom-md w-full text-sm outline-none focus:border-orange-500 focus:shadow-[0_0_0_2px_rgba(249,115,22,0.2)] pl-8 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400" 
              placeholder="Cari nama aset..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            {STATUS_FILTERS.map(s => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 rounded-[2rem] text-xs font-semibold border transition-all ${
                  statusFilter === s
                    ? 'bg-orange-500 text-white border-orange-500'
                    : 'bg-transparent text-text-muted border-gray-200 dark:border-gray-600 hover:border-orange-300 dark:hover:border-orange-500'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Loading / table / empty state */}
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-16 gap-4 text-text-muted">
              <Loader2 size={36} className="spin text-orange-500" />
              <span>Memuat data kalibrasi...</span>
              <style>{`
                .spin { animation: spin 1s linear infinite; }
                @keyframes spin { 100% { transform: rotate(360deg); } }
              `}</style>
            </div>
          ) : (
            <table className="w-full border-collapse text-left">
              <thead>
                <tr>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border">ID Kalibrasi</th>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border">Nama Aset Terkait</th>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border">Tgl Kalibrasi Terakhir</th>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border">Jadwal Berikutnya (1 Tahun)</th>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border">Status Notifikasi</th>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border">Sertifikat</th>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredCalibrations.length > 0 ? filteredCalibrations.map(cal => {
                  const statusLabel = getStatus(cal);
                  return (
                    <tr key={cal.id} className="hover:bg-gray-50 dark:hover:bg-gray-900">
                      <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle font-medium">{cal.id}</td>
                      <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle">{cal.asset?.name || `Aset (${cal.assetId})`}</td>
                      <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle">
                        <div className="flex items-center gap-[5px]">
                          <Calendar size={14} className="text-text-muted" />
                          {formatDate(cal.calibrationDate)}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle">
                        <div className="flex items-center gap-[5px]">
                          <Calendar size={14} className="text-orange-500" />
                          {formatDate(cal.nextCalibrationDate)}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle">
                        <span className={`px-3 py-1 rounded-[2rem] text-xs font-semibold inline-flex items-center gap-1 ${
                          statusLabel === 'Aman' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' : 
                          statusLabel === 'Akan Datang' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400' :
                          statusLabel === 'Kadaluarsa' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                        }`}>
                          {statusLabel === 'Aman' ? <CheckCircle size={14} /> : <AlertTriangle size={14} />}
                          {statusLabel}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle">
                        {cal.certificateUrl ? (
                          <a 
                            href={cal.certificateUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="bg-transparent text-text-main border border-gray-200 dark:border-gray-600 rounded-custom-md font-semibold hover:bg-gray-100 dark:hover:bg-gray-700 transition-all no-underline inline-flex items-center gap-1 p-[0.2rem_0.5rem] text-[0.8rem]"
                          >
                            <Download size={14} /> {cal.certificateNumber || 'Unduh'}
                          </a>
                        ) : cal.certificateNumber ? (
                          <span className="text-[0.85rem] text-text-muted font-medium">{cal.certificateNumber}</span>
                        ) : (
                          <span className="text-text-muted text-[0.9rem]">Belum ada</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle">
                        <button
                          onClick={() => openEditModal(cal)}
                          className="p-[0.4rem] rounded-custom-md text-text-muted transition-all inline-flex hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-primary"
                          title="Edit"
                        >
                          <Edit2 size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                }) : (
                  <tr className="hover:bg-gray-50 dark:hover:bg-gray-900">
                    <td colSpan="7" className="px-6 py-4 text-sm border-b border-border text-text-muted align-middle text-center p-8">
                      Tidak ada jadwal kalibrasi yang sesuai dengan pencarian "{searchTerm}".
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* EDIT MODAL */}
      {editTarget && (
        <div className="fixed inset-0 bg-black/40 z-[1000] flex items-center justify-center backdrop-blur-sm" onClick={() => !editLoading && setEditTarget(null)}>
          <div className="bg-surface rounded-[20px] max-w-[600px] w-[95%] max-h-[90vh] overflow-y-auto shadow-[0_25px_50px_rgba(0,0,0,0.15)] border border-gray-100 dark:border-gray-700" onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-border">
              <h3 className="m-0 text-[1.2rem] font-bold text-text-main">Edit Kalibrasi ({editTarget.id})</h3>
              <button onClick={() => setEditTarget(null)} className="bg-transparent border-none p-1 cursor-pointer text-text-muted hover:text-text-main">
                <X size={20} />
              </button>
            </div>

            {editFetching ? (
              <div className="flex flex-col items-center justify-center py-16 gap-4 text-text-muted">
                <Loader2 size={36} className="animate-spin text-orange-500" />
                <span>Memuat data...</span>
              </div>
            ) : (
              <form onSubmit={handleEditSubmit} className="p-6">
                {editError && (
                  <div className="text-red-500 bg-red-100 p-3 rounded-[10px] mb-6 text-[0.9rem] font-medium">{editError}</div>
                )}

                <div className="flex flex-col md:flex-row gap-4 mb-4">
                  <div className="flex flex-col gap-2 flex-1">
                    <label className="text-sm font-semibold text-text-main">Aset Terkait</label>
                    <input type="text" className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-gray-100 dark:bg-gray-900 text-text-main font-medium" value={editData.assetId} disabled />
                  </div>
                </div>

                <div className="flex flex-col md:flex-row gap-4 mb-4">
                  <div className="flex flex-col gap-2 flex-1">
                    <label className="text-sm font-semibold text-text-main">Status Kalibrasi</label>
                    <select value={editData.status} onChange={(e) => setEditData({...editData, status: e.target.value})} className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main" required>
                      <option value="Menunggu">Menunggu</option>
                      <option value="Lulus">Lulus</option>
                      <option value="Gagal">Gagal</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-2 flex-1">
                    <label className="text-sm font-semibold text-text-main">Teknisi / Lembaga</label>
                    <select value={editData.vendorSelect} onChange={(e) => setEditData({...editData, vendorSelect: e.target.value})} className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main" required>
                      <option value="" disabled>-- Pilih Lembaga/Vendor --</option>
                      <option value="BPFK (Balai Pengamanan Fasilitas Kesehatan)">BPFK</option>
                      <option value="PT Indofarma Global Medika">PT Indofarma</option>
                      <option value="PT Global Nuansa Nusantara">PT Global Nuansa Nusantara</option>
                      <option value="Teknisi Internal RS">Teknisi Internal RS</option>
                      <option value="Lainnya">Lainnya</option>
                    </select>
                    {editData.vendorSelect === 'Lainnya' && (
                      <input type="text" value={editData.vendorManual} onChange={(e) => setEditData({...editData, vendorManual: e.target.value})} className="w-full px-4 py-3 mt-2 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main" placeholder="Ketik nama vendor manual..." required />
                    )}
                  </div>
                </div>

                <div className="flex flex-col md:flex-row gap-4 mb-4">
                  <div className="flex flex-col gap-2 flex-1">
                    <label className="text-sm font-semibold text-text-main">Tanggal Pelaksanaan</label>
                    <input type="date" value={editData.calibrationDate} onChange={(e) => setEditData({...editData, calibrationDate: e.target.value})} className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main" />
                  </div>
                  <div className="flex flex-col gap-2 flex-1">
                    <label className="text-sm font-semibold text-text-main">Jadwal Berikutnya</label>
                    <input type="date" value={editData.nextCalibrationDate} onChange={(e) => setEditData({...editData, nextCalibrationDate: e.target.value})} className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main" required />
                  </div>
                </div>

                <div className="flex flex-col gap-2 mb-4">
                  <label className="text-sm font-semibold text-text-main">Nomor Sertifikat</label>
                  <input type="text" value={editData.certificateNumber} onChange={(e) => setEditData({...editData, certificateNumber: e.target.value})} className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main" placeholder="Contoh: CERT-USG-2026-001" />
                </div>

                <div className="flex flex-col gap-2 mb-4">
                  <label className="text-sm font-semibold text-text-main">Upload Sertifikat Baru (PDF) - Opsional</label>
                  <div className="border-2 border-dashed border-border rounded-lg p-6 text-center bg-gray-50 dark:bg-gray-800/50 cursor-pointer relative">
                    <input type="file" accept=".pdf,image/*" className="absolute top-0 left-0 w-full h-full opacity-0 cursor-pointer" onChange={(e) => { if (e.target.files[0]) { setEditFile(e.target.files[0]); setEditFileName(e.target.files[0].name); } }} />
                    <UploadCloud size={28} className="text-orange-500 mb-2" />
                    <p className="m-0 text-sm font-medium text-text-main">{editFileName || 'Klik untuk upload sertifikat baru'}</p>
                  </div>
                </div>

                <div className="flex flex-col gap-2 mb-6">
                  <label className="text-sm font-semibold text-text-main">Catatan</label>
                  <textarea value={editData.notes} onChange={(e) => setEditData({...editData, notes: e.target.value})} className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main" placeholder="Tuliskan catatan atau rekomendasi" rows={3}></textarea>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-border">
                  <button type="button" onClick={() => setEditTarget(null)} className="px-5 py-[0.6rem] rounded-custom-md font-semibold text-sm text-text-main bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-all">Batal</button>
                  <button type="submit" disabled={editLoading} className="bg-orange-500 text-white px-5 py-[0.6rem] rounded-custom-md font-semibold text-sm inline-flex items-center gap-2 hover:bg-orange-600 transition-colors disabled:opacity-70">
                    {editLoading ? <><Loader2 size={18} className="animate-spin" /> Menyimpan...</> : <><Save size={18} /> Simpan Perubahan</>}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Calibration;
