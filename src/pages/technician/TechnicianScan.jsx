// Scan QR aset & lapor perbaikan
import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Search, CheckCircle2, RotateCcw, Loader2, QrCode, X, Wrench, Image as ImageIcon, Zap, ZapOff, BookOpen, ExternalLink } from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import { api } from '../../services/api';
import { getImageUrl } from '../../utils/imageHelper';

// Ekstrak ID aset dari teks QR
const extractAssetId = (text) => {
  const trimmed = text.trim();
  try {
    const url = new URL(trimmed);
    const id = url.searchParams.get('assetId') || url.searchParams.get('id');
    if (id) return id.toUpperCase();
    const paths = url.pathname.split('/');
    const last = paths[paths.length - 1];
    if (last && last.toUpperCase().startsWith('AST-')) return last.toUpperCase();
  } catch { /* empty */ }
  return trimmed.toUpperCase();
};

const TechnicianScan = () => {
  // State kamera & hasil scan
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [scanState, setScanState] = useState('camera');
  // State aset hasil scan
  const [scannedAsset, setScannedAsset] = useState(null);
  const [assetIdInput, setAssetIdInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  // eslint-disable-next-line no-unused-vars
  const [isLoading, setIsLoading] = useState(false);
  const [isFlashOn, setIsFlashOn] = useState(false);
  // State modal perbaikan
  const [showRepairModal, setShowRepairModal] = useState(false);
  const [repairDescription, setRepairDescription] = useState('');
  const [repairPriority, setRepairPriority] = useState('sedang');
  const [isSubmittingRepair, setIsSubmittingRepair] = useState(false);
  const [repairSuccess, setRepairSuccess] = useState(false);

  const html5QrcodeRef = useRef(null);
  const isMounted = useRef(true);
  const scannerDivId = 'qr-reader';

  // ── Cleanup on unmount ──
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
      if (html5QrcodeRef.current) {
        try {
          if (html5QrcodeRef.current.getState() === 2) {
            html5QrcodeRef.current.stop().catch(() => {});
          }
          html5QrcodeRef.current.clear();
        } catch { /* empty */ }
        html5QrcodeRef.current = null;
      }
    };
  }, []);

  const fetchAsset = async (assetId) => {
    setIsLoading(true);
    setScanState('loading');
    setErrorMsg('');
    try {
      const fullDetail = await api.get(`/assets/${assetId}`);
      if (!isMounted.current) return;
      setScannedAsset(fullDetail);
      setScanState('result');
      const isBroken = fullDetail.condition === 'Rusak';
      const hasActiveRepair = (fullDetail.repairs || []).some(r =>
        ['Pending', 'Menunggu', 'Proses', 'In Progress'].includes(r.status)
      );
      if (isBroken && !hasActiveRepair) setShowRepairModal(true);
    } catch {
      if (!isMounted.current) return;
      setErrorMsg(`Aset dengan ID "${assetId}" tidak ditemukan.`);
      setScanState('error');
    } finally {
      setIsLoading(false);
    }
  };

  // ── Check URL params ──
  useEffect(() => {
    const assetId = searchParams.get('assetId') || searchParams.get('id');
    if (assetId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchAsset(assetId.trim().toUpperCase());
    }
  }, [searchParams]);

  // ── Start camera when scanState becomes 'camera' and div is ready ──
  useEffect(() => {
    if (scanState !== 'camera') return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      if (cancelled || !isMounted.current) return;

      const el = document.getElementById(scannerDivId);
      if (!el) return;

      // Cleanup previous instance
      if (html5QrcodeRef.current) {
        try {
          if (html5QrcodeRef.current.getState() === 2) {
            await html5QrcodeRef.current.stop();
          }
          html5QrcodeRef.current.clear();
        } catch { /* empty */ }
        html5QrcodeRef.current = null;
      }

      try {
        const scanner = new Html5Qrcode(scannerDivId);
        html5QrcodeRef.current = scanner;

        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 250, height: 250 }, aspectRatio: 1.0 },
          async (decodedText) => {
            try { scanner.pause(true); } catch { /* empty */ }
            try {
              if (scanner.getState() === 2) await scanner.stop();
              scanner.clear();
            } catch { /* empty */ }
            html5QrcodeRef.current = null;
            if (isMounted.current) {
              fetchAsset(extractAssetId(decodedText));
            }
          },
          () => {} // ignore scan errors
        );
      } catch (err) {
        console.error('Camera start failed:', err);
        if (isMounted.current) {
          setScanState('idle');
        }
      }
    }, 500); // Tunggu 500ms agar DOM sudah pasti ter-render

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [scanState]);

  const stopScanner = useCallback(async () => {
    if (html5QrcodeRef.current) {
      try {
        if (html5QrcodeRef.current.getState() === 2) {
          await html5QrcodeRef.current.stop();
        }
        html5QrcodeRef.current.clear();
      } catch { /* empty */ }
      html5QrcodeRef.current = null;
    }
    setIsFlashOn(false);
  }, []);

  const handleManualSearch = async (e) => {
    e.preventDefault();
    const query = assetIdInput.trim().toUpperCase();
    if (!query) return;
    await stopScanner();
    fetchAsset(query);
  };

  const handleClose = async () => {
    await stopScanner();
    navigate('/technician');
  };

  const handleReset = async () => {
    await stopScanner();
    setScannedAsset(null);
    setAssetIdInput('');
    setErrorMsg('');
    setScanState('camera'); // Trigger useEffect to restart camera
  };

  const toggleFlash = async () => {
    if (!html5QrcodeRef.current) return;
    try {
      const newState = !isFlashOn;
      await html5QrcodeRef.current.applyVideoConstraints({ advanced: [{ torch: newState }] });
      setIsFlashOn(newState);
    } catch {
      console.log('Flash not supported');
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    await stopScanner();
    setScanState('loading');
    try {
      const fileEl = document.getElementById('hidden-file-reader');
      if (!fileEl) {
        const div = document.createElement('div');
        div.id = 'hidden-file-reader';
        div.style.display = 'none';
        document.body.appendChild(div);
      }
      const scanner = new Html5Qrcode('hidden-file-reader');
      const decodedText = await scanner.scanFile(file, true);
      fetchAsset(extractAssetId(decodedText));
    } catch {
      setErrorMsg('Tidak dapat membaca QR code dari gambar tersebut.');
      setScanState('error');
    }
  };

  const handleCreateRepairFromScan = async () => {
    if (!scannedAsset || !repairDescription.trim()) return;
    setIsSubmittingRepair(true);
    try {
      const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
      const formData = new FormData();
      formData.append('assetId', scannedAsset.id);
      formData.append('description', repairDescription.trim());
      formData.append('priority', repairPriority);
      formData.append('reporterName', currentUser.name || 'Teknisi');
      await api.post('/repairs', formData, true);
      setRepairSuccess(true);
      setRepairDescription('');
      setTimeout(() => { setShowRepairModal(false); setRepairSuccess(false); }, 2000);
    } catch (err) {
      alert(`Gagal: ${err.message}`);
    } finally {
      setIsSubmittingRepair(false);
    }
  };

  // ═══════════════════════════════════════════════
  // RENDER: CAMERA MODE (fullscreen)
  // ═══════════════════════════════════════════════
  if (scanState === 'camera') {
    return (
      /* Camera feed */
      <div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: '#000', display: 'flex', flexDirection: 'column' }}>
        <style>{`
          #qr-reader {
            border: none !important;
          }
          #qr-reader__dashboard { display: none !important; }
          #qr-reader__header_message { display: none !important; }
          @keyframes scanAnim {
            0% { top: 5px; }
            100% { top: 245px; }
          }
        `}</style>

        {/* html5-qrcode renders here - centered naturally */}
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          <div id={scannerDivId} style={{ width: '100%', maxWidth: '500px' }} />
        </div>

        {/* Scanner Frame - decorative corners only, NO box-shadow */}
        <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: '260px', height: '260px', zIndex: 8, pointerEvents: 'none' }}>
          {/* Corner TL */}
          <div style={{ position: 'absolute', top: 0, left: 0, width: '45px', height: '45px', borderTop: '4px solid white', borderLeft: '4px solid white', borderTopLeftRadius: '16px' }} />
          {/* Corner TR */}
          <div style={{ position: 'absolute', top: 0, right: 0, width: '45px', height: '45px', borderTop: '4px solid white', borderRight: '4px solid white', borderTopRightRadius: '16px' }} />
          {/* Corner BL */}
          <div style={{ position: 'absolute', bottom: 0, left: 0, width: '45px', height: '45px', borderBottom: '4px solid white', borderLeft: '4px solid white', borderBottomLeftRadius: '16px' }} />
          {/* Corner BR */}
          <div style={{ position: 'absolute', bottom: 0, right: 0, width: '45px', height: '45px', borderBottom: '4px solid white', borderRight: '4px solid white', borderBottomRightRadius: '16px' }} />
          {/* Scan Line */}
          <div style={{ position: 'absolute', left: '10px', right: '10px', height: '3px', background: 'rgba(59,130,246,0.8)', boxShadow: '0 0 12px 3px rgba(59,130,246,0.4)', borderRadius: '2px', animation: 'scanAnim 2.5s ease-in-out infinite alternate' }} />
        </div>

        {/* Top Bar */}
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 10, padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button onClick={handleClose} style={{ width: '44px', height: '44px', borderRadius: '50%', background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'white' }}>
            <X size={22} />
          </button>
          <span style={{ color: 'white', fontWeight: '800', fontSize: '1.1rem', textShadow: '0 1px 4px rgba(0,0,0,0.5)' }}>Scan QR</span>
          <div style={{ width: '44px' }} />
        </div>

        {/* Bottom text & buttons */}
        <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 10, padding: '1.5rem', textAlign: 'center' }}>
          <p style={{ color: 'white', fontWeight: '700', margin: '0 0 6px 0', fontSize: '1rem', textShadow: '0 1px 4px rgba(0,0,0,0.5)' }}>Arahkan ke QR Code</p>
          <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', margin: '0 0 1.5rem 0' }}>Posisikan QR Code di dalam kotak pemindai</p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '1.5rem' }}>
            <label style={{ width: '52px', height: '52px', borderRadius: '50%', background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'white' }}>
              <ImageIcon size={22} />
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFileUpload} />
            </label>
            <button onClick={toggleFlash} style={{ width: '52px', height: '52px', borderRadius: '50%', background: isFlashOn ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.15)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: isFlashOn ? '#1e293b' : 'white', transition: 'all 0.3s' }}>
              {isFlashOn ? <Zap size={22} /> : <ZapOff size={22} />}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════
  // RENDER: IDLE / ERROR / LOADING / RESULT
  // ═══════════════════════════════════════════════
  return (
    <>
      <div style={{
        position: 'relative', minHeight: 'calc(100vh - 120px)', margin: '-1.5rem',
        backgroundColor: '#f8fafc', display: 'flex', flexDirection: 'column', overflowY: 'auto',
      }}>
        <div style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1.2rem', fontWeight: '800', color: '#0f172a' }}>
          <QrCode size={24} color="#f97316" /> SCAN ASET
        </div>

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0 1.5rem', gap: '1.5rem', maxWidth: '600px', margin: '0 auto', width: '100%' }}>

          {/* Loading */}
          {scanState === 'loading' && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
              <Loader2 size={48} color="#f97316" style={{ animation: 'spin 1s linear infinite' }} />
              <p style={{ fontWeight: '700', color: '#64748b' }}>Membaca data aset...</p>
            </div>
          )}

          {/* IDLE / ERROR */}
          {(scanState === 'idle' || scanState === 'error') && (
            <>
              <div style={{ width: '100%', background: 'white', borderRadius: '24px', padding: '2.5rem 1.5rem', boxShadow: '0 10px 40px rgba(0,0,0,0.04)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem', border: '1px solid #f1f5f9' }}>
                <div style={{ width: '80px', height: '80px', borderRadius: '24px', background: '#fff7ed', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#f97316' }}>
                  <QrCode size={40} />
                </div>
                <div style={{ textAlign: 'center' }}>
                  <h3 style={{ margin: '0 0 8px 0', fontSize: '1.25rem', fontWeight: '800', color: '#0f172a' }}>Mulai Pemindaian</h3>
                  <p style={{ margin: 0, color: '#64748b', fontSize: '0.9rem' }}>Gunakan kamera atau upload foto QR Code</p>
                </div>
                <div style={{ display: 'flex', width: '100%', gap: '10px' }}>
                  <button onClick={() => setScanState('camera')} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', background: '#f97316', color: 'white', border: 'none', borderRadius: '16px', padding: '1rem', fontWeight: '800', cursor: 'pointer', boxShadow: '0 8px 20px rgba(249,115,22,0.3)' }}>
                    <QrCode size={20} /> Buka Kamera
                  </button>
                  <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '56px', background: '#f1f5f9', borderRadius: '16px', cursor: 'pointer' }}>
                    <ImageIcon size={22} color="#475569" />
                    <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFileUpload} />
                  </label>
                </div>
              </div>

              <div className="flex items-center gap-3 w-full">
                <div className="flex-1 h-[1px] bg-slate-200 dark:bg-slate-700" />
                <span className="text-slate-400 dark:text-slate-500 text-[0.8rem] font-bold">ATAU INPUT MANUAL</span>
                <div className="flex-1 h-[1px] bg-slate-200 dark:bg-slate-700" />
              </div>

              <form onSubmit={handleManualSearch} className="flex gap-2 w-full">
                <input 
                  type="text" 
                  value={assetIdInput} 
                  onChange={(e) => setAssetIdInput(e.target.value)} 
                  placeholder="Ketik ID Aset (Contoh: AST-001)" 
                  className="flex-1 p-4 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-[0.95rem] font-bold outline-none transition-all focus:border-orange-500 dark:focus:border-orange-500" 
                />
                <button 
                  type="submit" 
                  disabled={!assetIdInput.trim()} 
                  className="px-5 rounded-2xl bg-orange-500 text-white cursor-pointer transition-opacity flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Search size={22} color="white" />
                </button>
              </form>

              {scanState === 'error' && (
                <div style={{ padding: '0.85rem', background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: '12px', color: '#ef4444', fontSize: '0.85rem', fontWeight: '700', textAlign: 'center', width: '100%' }}>
                  {errorMsg}
                </div>
              )}
            </>
          )}

          {/* Scanned result */}
          {scanState === 'result' && scannedAsset && (() => {
            const asset = scannedAsset;
            const imgSrc = asset.img ? getImageUrl(asset.img) : null;
            const condColor = asset.condition === 'Baik' ? { bg: '#dcfce7', text: '#166534' } : asset.condition === 'Rusak' ? { bg: '#fee2e2', text: '#991b1b' } : { bg: '#ffedd5', text: '#c2410c' };
            const statusColor = asset.status === 'Tersedia' ? { bg: '#dbeafe', text: '#1e40af' } : { bg: '#fef3c7', text: '#92400e' };
            const formatDate = (d) => d ? new Date(d).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }) : '-';
            const formatPrice = (p) => p ? `Rp ${Number(p).toLocaleString('id-ID')}` : '-';
            const activeRepair = (asset.repairs || []).find(r => ['Pending', 'Menunggu', 'Proses', 'In Progress'].includes(r.status));

            return (
            <div style={{ width: '100%', animation: 'slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1)', paddingBottom: '2rem' }}>
              {/* Success Banner */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '16px', padding: '0.85rem 1rem', marginBottom: '1.25rem' }}>
                <CheckCircle2 size={24} color="#10b981" />
                <div style={{ flex: 1 }}>
                  <p style={{ margin: 0, fontWeight: '800', color: '#065f46', fontSize: '0.85rem' }}>ASET DITEMUKAN</p>
                  <p style={{ margin: 0, color: '#059669', fontSize: '0.75rem' }}>ID: {asset.id}</p>
                </div>
                <button onClick={handleReset} style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'none', border: '1.5px solid #10b981', borderRadius: '10px', color: '#10b981', fontWeight: '700', padding: '5px 10px', cursor: 'pointer', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                  <RotateCcw size={13} /> Scan Lagi
                </button>
              </div>

              {/* Asset Photo & Name Card */}
              <div style={{ background: 'white', borderRadius: '20px', overflow: 'hidden', boxShadow: '0 4px 20px rgba(0,0,0,0.04)', marginBottom: '1rem', border: '1px solid #f1f5f9' }}>
                {imgSrc ? (
                  <div style={{ height: '180px', position: 'relative', background: '#f1f5f9' }}>
                    <img src={imgSrc} alt={asset.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      onError={(e) => { e.target.style.display = 'none'; }}
                    />
                  </div>
                ) : (
                  <div style={{ height: '100px', background: 'linear-gradient(135deg, #f97316 0%, #fb923c 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <QrCode size={40} color="rgba(255,255,255,0.5)" />
                  </div>
                )}
                <div style={{ padding: '1.25rem' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '10px' }}>
                    <span style={{ fontSize: '0.7rem', fontWeight: '800', padding: '3px 8px', borderRadius: '8px', background: condColor.bg, color: condColor.text }}>{asset.condition}</span>
                    <span style={{ fontSize: '0.7rem', fontWeight: '800', padding: '3px 8px', borderRadius: '8px', background: statusColor.bg, color: statusColor.text }}>{asset.status}</span>
                    <span style={{ fontSize: '0.7rem', fontWeight: '700', padding: '3px 8px', borderRadius: '8px', background: '#f1f5f9', color: '#64748b' }}>{asset.category}</span>
                  </div>
                  <h2 style={{ fontSize: '1.3rem', fontWeight: '800', margin: '0 0 4px 0', color: '#0f172a', lineHeight: '1.3' }}>{asset.name}</h2>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: '#94a3b8', fontWeight: '600' }}>ID: {asset.id}</p>
                </div>
              </div>

              {/* Detail Info Grid */}
              <div style={{ background: 'white', borderRadius: '20px', padding: '1.25rem', boxShadow: '0 4px 20px rgba(0,0,0,0.04)', marginBottom: '1rem', border: '1px solid #f1f5f9' }}>
                <p style={{ margin: '0 0 1rem 0', fontSize: '0.75rem', fontWeight: '800', color: '#94a3b8', letterSpacing: '0.5px' }}>INFORMASI ASET</p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <p style={{ margin: 0, fontSize: '0.7rem', color: '#94a3b8', fontWeight: '700' }}>LOKASI / RUANGAN</p>
                    <p style={{ margin: '2px 0 0 0', fontSize: '0.85rem', color: '#0f172a', fontWeight: '700' }}>{asset.room?.name || asset.room || '-'}</p>
                  </div>
                  <div>
                    <p style={{ margin: 0, fontSize: '0.7rem', color: '#94a3b8', fontWeight: '700' }}>NO. SERI</p>
                    <p style={{ margin: '2px 0 0 0', fontSize: '0.85rem', color: '#0f172a', fontWeight: '700' }}>{asset.serialNumber || '-'}</p>
                  </div>
                  <div>
                    <p style={{ margin: 0, fontSize: '0.7rem', color: '#94a3b8', fontWeight: '700' }}>TANGGAL PEMBELIAN</p>
                    <p style={{ margin: '2px 0 0 0', fontSize: '0.85rem', color: '#0f172a', fontWeight: '700' }}>{formatDate(asset.purchaseDate)}</p>
                  </div>
                  <div>
                    <p style={{ margin: 0, fontSize: '0.7rem', color: '#94a3b8', fontWeight: '700' }}>GARANSI SAMPAI</p>
                    <p style={{ margin: '2px 0 0 0', fontSize: '0.85rem', color: '#0f172a', fontWeight: '700' }}>{formatDate(asset.warrantyEnd)}</p>
                  </div>
                  <div>
                    <p style={{ margin: 0, fontSize: '0.7rem', color: '#94a3b8', fontWeight: '700' }}>HARGA PEROLEHAN</p>
                    <p style={{ margin: '2px 0 0 0', fontSize: '0.85rem', color: '#0f172a', fontWeight: '700' }}>{formatPrice(asset.price)}</p>
                  </div>
                  <div>
                    <p style={{ margin: 0, fontSize: '0.7rem', color: '#94a3b8', fontWeight: '700' }}>KATEGORI</p>
                    <p style={{ margin: '2px 0 0 0', fontSize: '0.85rem', color: '#0f172a', fontWeight: '700' }}>{asset.category || '-'}</p>
                  </div>
                </div>
                {asset.description && (
                  <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #f1f5f9' }}>
                    <p style={{ margin: 0, fontSize: '0.7rem', color: '#94a3b8', fontWeight: '700' }}>DESKRIPSI</p>
                    <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', color: '#475569', lineHeight: '1.5' }}>{asset.description}</p>
                  </div>
                )}
              </div>

              {/* Riwayat Perbaikan */}
              {(asset.repairs || []).length > 0 && (
                <div style={{ background: 'white', borderRadius: '20px', padding: '1.25rem', boxShadow: '0 4px 20px rgba(0,0,0,0.04)', marginBottom: '1rem', border: '1px solid #f1f5f9' }}>
                  <p style={{ margin: '0 0 0.75rem 0', fontSize: '0.75rem', fontWeight: '800', color: '#94a3b8', letterSpacing: '0.5px' }}>{'RIWAYAT PERBAIKAN (' + (asset.repairs || []).length + ')'}</p>
                  {(asset.repairs || []).slice(0, 3).map((r, i) => {
                    return (
                      <div key={i} style={{ padding: '0.75rem', background: '#f8fafc', borderRadius: '12px', marginBottom: i < 2 ? '8px' : 0 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                          <span style={{ fontSize: '0.8rem', fontWeight: '700', color: '#0f172a' }}>{r.description ? r.description.substring(0, 40) : '-'}{r.description && r.description.length > 40 ? '...' : ''}</span>
                          <span style={{ fontSize: '0.65rem', fontWeight: '800', padding: '2px 6px', borderRadius: '6px',
                            background: r.status === 'Selesai' || r.status === 'Completed' ? '#dcfce7' : r.status === 'Pending' ? '#ffedd5' : '#dbeafe',
                            color: r.status === 'Selesai' || r.status === 'Completed' ? '#166534' : r.status === 'Pending' ? '#c2410c' : '#1e40af',
                          }}>{r.status}</span>
                        </div>
                        <p style={{ margin: 0, fontSize: '0.7rem', color: '#94a3b8' }}>
                          {r.date ? new Date(r.date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'}
                          {r.technicianName ? ` • ${r.technicianName}` : ''}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Guidebook - Manual Book */}
              {asset.manualBook && (
                <div style={{ background: 'white', borderRadius: '20px', padding: '1.25rem', boxShadow: '0 4px 20px rgba(0,0,0,0.04)', marginBottom: '1rem', border: '1px solid #f1f5f9' }}>
                  <p style={{ margin: '0 0 0.75rem 0', fontSize: '0.75rem', fontWeight: '800', color: '#94a3b8', letterSpacing: '0.5px' }}>GUIDEBOOK / MANUAL</p>
                  <a
                    onClick={async (e) => {
                      e.preventDefault();
                      const url = getImageUrl(asset.manualBook);
                      if (!url) return;
                      try {
                        const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
                        const token = localStorage.getItem('token');
                        const proxyUrl = `${API_BASE}/assets/download?url=${encodeURIComponent(url)}&filename=${encodeURIComponent('Manual Book')}`;
                        const resp = await fetch(proxyUrl, {
                          headers: { 'Authorization': `Bearer ${token}` },
                        });
                        if (!resp.ok) throw new Error(`Error ${resp.status}`);
                        const blob = await resp.blob();
                        const disposition = resp.headers.get('Content-Disposition');
                        const nameMatch = disposition && disposition.match(/filename="?([^"]+)"?/);
                        const downloadName = nameMatch ? nameMatch[1] : 'Manual Book';
                        const el = document.createElement('a');
                        el.href = URL.createObjectURL(blob);
                        el.download = downloadName;
                        document.body.appendChild(el);
                        el.click();
                        document.body.removeChild(el);
                        setTimeout(() => URL.revokeObjectURL(el.href), 1000);
                      } catch { /* empty */ }
                    }}
                    href={getImageUrl(asset.manualBook)}
                    style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '12px', padding: '1rem', background: '#eff6ff', borderRadius: '14px', textDecoration: 'none', border: '1px solid #bfdbfe', transition: 'background 0.2s' }}
                  >
                    <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <BookOpen size={22} color="white" />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: '700', color: '#1e40af' }}>Buka Manual Book</p>
                      <p style={{ margin: '2px 0 0 0', fontSize: '0.75rem', color: '#60a5fa', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {asset.manualBook.split('/').pop()}
                      </p>
                    </div>
                    <ExternalLink size={20} color="#3b82f6" />
                  </a>
                </div>
              )}

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: '8px' }}>
                {activeRepair ? (
                  <button onClick={() => navigate(`/technician/repairs?ticketId=${activeRepair.id}`)} style={{ flex: 1, background: '#fffbeb', border: '2px solid #fde68a', color: '#d97706', padding: '0.9rem', borderRadius: '16px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px', fontWeight: '800', cursor: 'pointer', fontSize: '0.85rem' }}>
                    <Wrench size={16} /> Mulai Perbaikan
                  </button>
                ) : (
                  <button onClick={() => setShowRepairModal(true)} style={{ flex: 1, background: '#fef2f2', border: '2px solid #fecaca', color: '#ef4444', padding: '0.9rem', borderRadius: '16px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px', fontWeight: '800', cursor: 'pointer', fontSize: '0.85rem' }}>
                    <AlertTriangle size={16} /> Lapor Kerusakan
                  </button>
                )}
                <button onClick={() => navigate('/technician')} style={{ flex: 1, background: '#eff6ff', border: '2px solid #bfdbfe', color: '#3b82f6', padding: '0.9rem', borderRadius: '16px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px', fontWeight: '800', cursor: 'pointer', fontSize: '0.85rem' }}>
                  Dashboard
                </button>
              </div>
            </div>
            );
          })()}
        </div>
      </div>

      {/* Repair modal */}
      {showRepairModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(4px)' }} onClick={() => { if (!isSubmittingRepair) setShowRepairModal(false); }}>
          <div style={{ background: 'white', borderRadius: '24px', padding: '1.5rem', maxWidth: '400px', width: '90%', boxShadow: '0 20px 60px rgba(0,0,0,0.15)' }} onClick={e => e.stopPropagation()}>
            {repairSuccess ? (
              <div style={{ textAlign: 'center', padding: '2rem 1rem' }}>
                <CheckCircle2 size={48} color="#10b981" style={{ marginBottom: '1rem' }} />
                <h3 style={{ margin: '0 0 0.5rem 0', fontWeight: '800', color: '#065f46' }}>Laporan Terkirim!</h3>
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                  <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '800', color: '#0f172a' }}>Lapor Kerusakan</h3>
                  <button onClick={() => setShowRepairModal(false)} style={{ background: '#f1f5f9', border: 'none', borderRadius: '12px', padding: '8px', cursor: 'pointer' }}><X size={18} color="#64748b" /></button>
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '1rem' }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: '800', color: '#64748b' }}>TINGKAT PRIORITAS</label>
                  <select value={repairPriority} onChange={(e) => setRepairPriority(e.target.value)} style={{ width: '100%', padding: '0.75rem', borderRadius: '12px', border: '2px solid #e2e8f0', background: '#ffffff', color: '#0f172a', fontSize: '0.9rem', fontWeight: '700', outline: 'none' }}>
                    <option value="rendah">Rendah (Dapat ditunda)</option>
                    <option value="sedang">Sedang (Perlu penanganan)</option>
                    <option value="tinggi">Tinggi (Berpengaruh pada pasien / Cito)</option>
                  </select>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '1rem' }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: '800', color: '#64748b' }}>DESKRIPSI KERUSAKAN</label>
                  <textarea value={repairDescription} onChange={(e) => setRepairDescription(e.target.value)} placeholder="Jelaskan kerusakan..." style={{ width: '100%', minHeight: '80px', padding: '0.75rem', borderRadius: '12px', border: '2px solid #e2e8f0', background: '#ffffff', color: '#0f172a', fontSize: '0.9rem', marginBottom: '1rem', boxSizing: 'border-box', fontFamily: 'inherit', resize: 'none' }} />
                </div>

                <button onClick={handleCreateRepairFromScan} disabled={!repairDescription.trim() || isSubmittingRepair} style={{ width: '100%', padding: '0.85rem', background: '#ef4444', color: 'white', border: 'none', borderRadius: '14px', fontSize: '0.95rem', fontWeight: '800', cursor: 'pointer', opacity: !repairDescription.trim() || isSubmittingRepair ? 0.6 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                  {isSubmittingRepair ? <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> : <AlertTriangle size={18} />} Kirim Laporan
                </button>
              </>
            )}
          </div>
        </div>
      )}

      <style>{`
        @keyframes slideUp { from { transform: translateY(30px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes spin { 100% { transform: rotate(360deg); } }
      `}</style>
    </>
  );
};

export default TechnicianScan;
