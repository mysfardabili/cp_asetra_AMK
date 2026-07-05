import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, FileText, Wrench, RefreshCw, Activity,
  MapPin, Box, Hash, Calendar, QrCode, Image as ImageIcon, Download, Loader2
} from 'lucide-react';
import Toast from '../../components/Toast';
import { getImageUrl } from '../../utils/imageHelper';

import { api } from '../../services/api';

const AssetDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('info');
  const [showToast, setShowToast] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [asset, setAsset] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showQrModal, setShowQrModal] = useState(false);

  const showNotification = (msg) => {
    setToastMsg(msg);
    setShowToast(true);
  };

  const handleDownload = (url, type) => {
    if (!url) {
      showNotification(`File ${type} tidak tersedia untuk aset ini.`);
      return;
    }
    const resolvedUrl = getImageUrl(url);

    // Untuk file Cloudinary: tambahkan fl_attachment agar browser mengunduh langsung
    // tanpa perlu fetch() yang bisa diblokir oleh CORS Cloudinary untuk file raw
    if (resolvedUrl.includes('res.cloudinary.com')) {
      // Sisipkan fl_attachment ke URL Cloudinary untuk force download
      // Format: .../upload/v1234.../file.pdf → .../upload/fl_attachment/v1234.../file.pdf
      const downloadUrl = resolvedUrl.replace('/upload/', '/upload/fl_attachment/');
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.target = '_blank'; // buka di tab baru sebagai fallback
      a.rel = 'noopener noreferrer';
      a.download = type; // hint nama file
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showNotification(`Mengunduh file ${type}...`);
      return;
    }

    // Untuk file lokal (relative path): gunakan fetch + blob
    showNotification(`Mengunduh file ${type}...`);
    fetch(resolvedUrl)
      .then(resp => resp.blob())
      .then(blob => {
        const extMap = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/webp': 'webp' };
        const extCandidates = [blob.type && extMap[blob.type], resolvedUrl.match(/\.(\w+)(?:\?|$)/)?.[1]];
        const ext = extCandidates.find(Boolean) || 'file';
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `${type}.${ext}`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      })
      .catch(() => showNotification('Gagal mengunduh file. Silakan coba lagi.'));
  };

  const handlePrint = () => {
    const qrUrl = 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=' + encodeURIComponent(window.location.origin + '/technician/scan?assetId=' + asset.id);
    const printWindow = window.open('', '_blank');
    const roomName = asset.room?.name || asset.room || '-';
    printWindow.document.write('<html><head><title>Cetak QR - ' + asset.id + '</title><style>@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&display=swap");body{font-family:"Inter",sans-serif;display:flex;justify-content:center;align-items:center;height:100vh;margin:0;background-color:#fff}.label-card{border:3px solid #0f172a;border-radius:16px;padding:20px;width:300px;text-align:center;box-shadow:0 4px 6px rgba(0,0,0,0.05)}.header{font-size:0.8rem;font-weight:800;color:#f97316;letter-spacing:1px;margin-bottom:12px;border-bottom:2px solid #f1f5f9;padding-bottom:8px}.qr-img{width:180px;height:180px;margin:10px auto}.asset-id{font-size:1.25rem;font-weight:800;color:#0f172a;margin:10px 0 5px 0}.asset-name{font-size:0.95rem;font-weight:600;color:#475569;margin:0 0 5px 0}.asset-room{font-size:0.8rem;font-weight:600;color:#64748b;margin:0}.footer-text{font-size:0.65rem;color:#94a3b8;margin-top:15px;border-top:1px solid #f1f5f9;padding-top:8px}</style></head><body><div class="label-card"><div class="header">ASETRA HOSPITAL MANAGEMENT</div><img class="qr-img" src="' + qrUrl + '" alt="QR Code" /><div class="asset-id">' + asset.id + '</div><div class="asset-name">' + asset.name + '</div><div class="asset-room">Ruangan: ' + roomName + '</div><div class="footer-text">Pindai dengan Kamera HP untuk Lapor / Detail</div></div><script>window.onload=function(){window.print();setTimeout(function(){window.close();},500);};</script></body></html>');
    printWindow.document.close();
  };

  useEffect(() => {
    const fetchAssetDetail = async () => {
      try {
        const data = await api.get(`/assets/${id}`);
        setAsset(data);
      } catch (err) {
        console.error(err);
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };
    fetchAssetDetail();
  }, [id]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4 text-text-muted">
        <Loader2 size={40} className="animate-spin" color="#f97316" />
        <span>Memuat detail aset...</span>
      </div>
    );
  }

  if (error || !asset) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center', color: '#ef4444' }}>
        <h3>Gagal Memuat Detail Aset</h3>
        <p>{error || 'Aset tidak ditemukan'}</p>
        <button onClick={() => navigate(-1)} className="bg-orange-500 text-white px-5 py-[0.6rem] rounded-custom-md font-semibold text-sm inline-flex items-center gap-2 no-underline hover:bg-orange-600 transition-colors disabled:opacity-70" style={{ margin: '1rem auto' }}>Kembali</button>
      </div>
    );
  }

  const formatRupiah = (number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(number);
  };

  const mutationHistory = (asset.mutations || []).map(m => ({
    id: m.id,
    date: new Date(m.date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }),
    from: m.sourceLocation,
    to: m.targetLocation,
    by: m.requesterName,
  }));

  const repairHistory = (asset.repairs || []).map(r => ({
    id: r.id,
    date: new Date(r.date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }),
    issue: r.description,
    technician: r.technicianName || 'Belum ditunjuk',
    status: r.status === 'Selesai' || r.status === 'Completed' ? 'Selesai' : r.status === 'Proses' || r.status === 'In Progress' ? 'Diproses' : 'Menunggu',
  }));

  const calibrationHistory = (asset.calibrations || []).map(c => ({
    id: c.id,
    date: c.calibrationDate ? new Date(c.calibrationDate).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Menunggu',
    result: c.status,
    nextDue: new Date(c.nextCalibrationDate).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }),
    agency: c.vendor,
  }));

  return (
    <div className="flex flex-col gap-6" style={{ paddingBottom: '3rem', minHeight: '100%' }}>
      {showToast && <Toast message={toastMsg} onClose={() => setShowToast(false)} />}
      <style>{`
        .detail-header-card { display: flex; gap: 2.5rem; margin-bottom: 2rem; align-items: center; }
        .detail-image-container {
          width: 320px;
          height: 320px;
          border-radius: 24px;
          overflow: hidden;
          flex-shrink: 0;
          box-shadow: 0 10px 40px rgba(0,0,0,0.06);
          border: 8px solid #ffffff;
          background: #f8fafc;
          position: relative;
        }
        .detail-info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 2rem; }
        .tabs-container { display: flex; gap: 1rem; border-bottom: 1px solid var(--border); margin-bottom: 2rem; overflow-x: auto; white-space: nowrap; padding-bottom: 5px; }
        .tabs-container::-webkit-scrollbar { height: 4px; }
        .tabs-container::-webkit-scrollbar-thumb { background-color: #cbd5e1; border-radius: 4px; }
        .badge-container { display: flex; gap: 10px; margin-bottom: 1.5rem; }
        .meta-info { color: #64748b; margin: 0 0 2rem 0; display: flex; align-items: center; gap: 12px; flex-wrap: wrap; font-size: 1.1rem; }
        
        .loc-serial-wrapper { display: flex; gap: 1rem; }
        .info-card-small {
          background: #ffffff;
          padding: 1.2rem 1.5rem;
          border-radius: 16px;
          box-shadow: 0 2px 10px rgba(0,0,0,0.02);
          border: 1px solid #f1f5f9;
          flex: 1;
        }
        .dark .info-card-small { background: #1e293b; border-color: #334155; }

        .btn-action-group { display: flex; gap: 10px; }
        
        .data-table th, .data-table td { white-space: nowrap; }
        
        @media (max-width: 768px) {
          .detail-header-card { flex-direction: column; align-items: center; text-align: center; }
          .detail-image-container { width: 100%; max-width: 320px; height: auto; aspect-ratio: 1/1; }
          .badge-container, .meta-info { justify-content: center; }
          .loc-serial-wrapper { flex-direction: column; width: 100%; }
          .detail-info-grid { grid-template-columns: 1fr; }
          .page-header { flex-direction: column; align-items: flex-start; gap: 1rem; }
          .btn-action-group { width: 100%; justify-content: space-between; }
        }
      `}</style>

      {/* Header with Back Button */}
      <div className="flex justify-between items-center" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Link to="/dashboard/assets" className="bg-transparent text-text-main border border-gray-200 dark:border-gray-600 px-5 py-[0.6rem] rounded-custom-md font-semibold text-sm inline-flex items-center gap-2 no-underline hover:bg-gray-100 dark:hover:bg-gray-700 transition-all" style={{ padding: '8px', border: 'none', borderRadius: '10px' }}>
            <ArrowLeft size={20} />
          </Link>
          <h1 className="text-2xl font-bold text-text-main" style={{ margin: 0 }}>Detail Aset</h1>
        </div>
        <div className="btn-action-group">
          <button className="bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400 border border-orange-200 dark:border-orange-800 px-5 py-[0.6rem] rounded-custom-md font-semibold text-sm inline-flex items-center gap-2 hover:bg-orange-200 dark:hover:bg-orange-800/50 transition-all" onClick={() => setShowQrModal(true)}><QrCode size={18} /> Cetak Label QR</button>
          <button className="bg-orange-500 text-white px-5 py-[0.6rem] rounded-custom-md font-semibold text-sm inline-flex items-center gap-2 no-underline hover:bg-orange-600 transition-colors disabled:opacity-70" onClick={() => navigate(`/dashboard/repairs/add?assetId=${asset.id}`)}><Wrench size={18} /> Lapor Kerusakan</button>
        </div>
      </div>

      {/* Asset Profile Header */}
      <div className="detail-header-card">
        <div className="detail-image-container">
          {asset.img ? (
            <img src={getImageUrl(asset.img)} alt={asset.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center', color: '#cbd5e1' }}>
              <ImageIcon size={64} />
            </div>
          )}
        </div>

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', width: '100%' }}>
          <div className="badge-container">
            <span className={`px-3 py-1 rounded-[2rem] text-xs font-semibold inline-block ${asset.status === 'Tersedia' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' : 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400'}`} style={{ fontSize: '0.9rem', padding: '6px 14px' }}>{asset.status}</span>
            <span className={`px-3 py-1 rounded-[2rem] text-xs font-semibold inline-block ${asset.condition === 'Baik' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' : asset.condition === 'Rusak' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' : 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400'}`} style={{ fontSize: '0.9rem', padding: '6px 14px' }}>{asset.condition}</span>
          </div>
          <h2 className="text-2xl font-bold text-text-main" style={{ fontSize: '2.4rem', margin: '0 0 0.8rem 0', lineHeight: 1.2 }}>{asset.name}</h2>
          <p className="meta-info">
            <Hash size={20} color="#cbd5e1" /> <strong className="text-text-main">{asset.id}</strong> &nbsp;|&nbsp;
            <Box size={20} color="#cbd5e1" /> <strong className="text-text-main">{asset.category}</strong>
          </p>

          <div className="loc-serial-wrapper">
            <div className="info-card-small">
              <p className="text-text-muted text-xs uppercase tracking-wider mb-2">Lokasi Saat Ini</p>
              <p className="text-text-main font-bold flex items-center gap-2 text-lg">
                <MapPin size={20} color="#f97316" /> {asset.room?.name || asset.room || '-'}
              </p>
            </div>
            <div className="info-card-small">
              <p className="text-text-muted text-xs uppercase tracking-wider mb-2">Nomor Seri</p>
              <p className="text-text-main font-bold text-lg">{asset.serialNumber}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="tabs-container">
        {[
          { id: 'info', icon: <FileText size={18} />, label: 'Info Lengkap' },
          { id: 'mutasi', icon: <RefreshCw size={18} />, label: 'Riwayat Mutasi' },
          { id: 'perbaikan', icon: <Wrench size={18} />, label: 'Riwayat Perbaikan' },
          { id: 'kalibrasi', icon: <Activity size={18} />, label: 'Histori Kalibrasi' }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              padding: '1rem 1.5rem', background: 'none', border: 'none', cursor: 'pointer',
              fontWeight: activeTab === tab.id ? 700 : 500,
              color: activeTab === tab.id ? '#f97316' : '#64748b',
              borderBottom: activeTab === tab.id ? '3px solid #f97316' : '3px solid transparent',
              display: 'flex', alignItems: 'center', gap: '8px', transition: 'all 0.2s'
            }}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="bg-surface rounded-xl shadow-custom-sm border border-border overflow-hidden flex flex-col" style={{ padding: '2rem', overflow: 'visible' }}>
        {activeTab === 'info' && (
          <div className="detail-info-grid">
            <div>
              <h3 className="text-xl font-bold text-text-main border-b border-border pb-2 mb-6">Detail Pembelian</h3>
              <div className="grid grid-cols-[150px_1fr] gap-x-6 gap-y-3 mb-4 text-text-main">
                <span className="text-text-muted">Harga Beli</span>
                <span className="font-semibold">{formatRupiah(asset.price)}</span>

                <span className="text-text-muted">Tanggal Beli</span>
                <span className="font-semibold">{asset.purchaseDate}</span>

                <span className="text-text-muted">Vendor / Supplier</span>
                <span className="font-semibold">{asset.vendor}</span>

                <span className="text-text-muted">Garansi Habis</span>
                <span className="font-semibold">{asset.warrantyEnd}</span>
              </div>
            </div>
            <div>
               <h3 className="text-xl font-bold text-text-main border-b border-border pb-2 mb-6">Dokumen Tambahan</h3>
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between p-4 border border-border rounded-xl">
                  <div className="flex items-center gap-3 font-medium text-text-main"><FileText size={20} color="#f97316" /> Manual Book.pdf</div>
                  <button className="bg-transparent text-text-main border border-gray-200 dark:border-gray-600 px-5 py-[0.6rem] rounded-custom-md font-semibold text-sm inline-flex items-center gap-2 no-underline hover:bg-gray-100 dark:hover:bg-gray-700 transition-all text-xs px-3 py-1.5" onClick={() => handleDownload(asset.manualBook, 'Manual Book')}><Download size={14} /> Unduh</button>
                </div>
                <div className="flex items-center justify-between p-4 border border-border rounded-xl">
                  <div className="flex items-center gap-3 font-medium text-text-main"><FileText size={20} color="#f97316" /> Invoice Pembelian.pdf</div>
                  <button className="bg-transparent text-text-main border border-gray-200 dark:border-gray-600 px-5 py-[0.6rem] rounded-custom-md font-semibold text-sm inline-flex items-center gap-2 no-underline hover:bg-gray-100 dark:hover:bg-gray-700 transition-all text-xs px-3 py-1.5" onClick={() => handleDownload(asset.invoice, 'Invoice Pembelian')}><Download size={14} /> Unduh</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'mutasi' && (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border">ID Mutasi</th>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border">Tanggal</th>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border">Dari Ruangan</th>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border">Ke Ruangan</th>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border">Penanggung Jawab</th>
                </tr>
              </thead>
              <tbody>
                {mutationHistory.map(mut => (
                  <tr key={mut.id} className="hover:bg-gray-50 dark:hover:bg-gray-900">
                    <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle font-semibold">{mut.id}</td>
                    <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle">{mut.date}</td>
                    <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle">{mut.from}</td>
                    <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle font-semibold"><MapPin size={14} color="#f97316" style={{ display: 'inline', marginRight: '4px' }} /> {mut.to}</td>
                    <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle">{mut.by}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'perbaikan' && (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border">ID Tiket</th>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border">Tanggal Lapor</th>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border">Kendala / Kerusakan</th>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border">Teknisi</th>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border">Status</th>
                </tr>
              </thead>
              <tbody>
                {repairHistory.map(rep => (
                  <tr key={rep.id} className="hover:bg-gray-50 dark:hover:bg-gray-900">
                    <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle font-semibold">{rep.id}</td>
                    <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle">{rep.date}</td>
                    <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle">{rep.issue}</td>
                    <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle">{rep.technician}</td>
                    <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle">
                      <span className={`px-3 py-1 rounded-[2rem] text-xs font-semibold inline-block ${
                        rep.status === 'Selesai' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' :
                        rep.status === 'Diproses' || rep.status === 'Proses' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400' :
                        'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400'
                      }`}>{rep.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'kalibrasi' && (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border">ID Kalibrasi</th>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border">Tanggal Uji</th>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border">Lembaga Penguji</th>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border">Hasil</th>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border">Jadwal Berikutnya</th>
                </tr>
              </thead>
              <tbody>
                {calibrationHistory.map(cal => (
                  <tr key={cal.id} className="hover:bg-gray-50 dark:hover:bg-gray-900">
                    <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle font-semibold">{cal.id}</td>
                    <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle">{cal.date}</td>
                    <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle">{cal.agency}</td>
                    <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle">
                      <span className={`px-3 py-1 rounded-[2rem] text-xs font-semibold inline-block ${
                        cal.result === 'Lulus' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' :
                        cal.result === 'Gagal' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' :
                        'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400'
                      }`}>{cal.result}</span>
                    </td>
                    <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle font-bold text-orange-500"><Calendar size={14} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'text-bottom' }} /> {cal.nextDue}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>

      {showQrModal && (
        <div className="fixed inset-0 bg-black/40 z-[1000] flex items-center justify-center backdrop-blur-sm">
          <div className="bg-surface rounded-[24px] p-6 max-w-[360px] w-[90%] shadow-[0_25px_50px_rgba(0,0,0,0.15)] text-center border border-gray-100 dark:border-gray-700 flex flex-col items-center">
            <h3 className="m-0 mb-4 text-[1.2rem] text-text-main font-bold">Label QR Code Aset</h3>
            
            <div className="border-2 border-slate-800 dark:border-slate-600 rounded-2xl p-5 w-full bg-white text-slate-900 flex flex-col items-center shadow-sm mb-6">
              <div className="text-[0.75rem] font-extrabold text-orange-500 tracking-wider mb-2">ASETRA HOSPITAL MANAGEMENT</div>
              <img 
                src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(`${window.location.origin}/technician/scan?assetId=${asset.id}`)}`} 
                alt="QR Code Preview" 
                className="w-[160px] h-[160px] my-2"
              />
              <div className="text-lg font-black tracking-tight text-slate-900 mt-2">{asset.id}</div>
              <div className="text-sm font-bold text-slate-700 mt-0.5">{asset.name}</div>
              <div className="text-xs text-slate-500 mt-0.5">Ruangan: {asset.room?.name || asset.room || '-'}</div>
            </div>

            <div className="flex gap-2 w-full">
              <button 
                onClick={() => setShowQrModal(false)} 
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

export default AssetDetail;
