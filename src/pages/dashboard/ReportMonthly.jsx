import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import { ArrowLeft, Package, AlertTriangle, RefreshCw, ClipboardList, Calendar, Loader2, Download } from 'lucide-react';

const monthNames = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

const ReportMonthly = () => {
  const navigate = useNavigate();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReport = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/reports/monthly?year=${year}&month=${month}`);
        setData(res);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchReport();
  }, [year, month]);

  const handleDownload = async () => {
    try {
      const blob = await api.getBlob(`/reports/monthly/export?year=${year}&month=${month}`);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `laporan-${monthNames[month - 1].toLowerCase()}-${year}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      alert('Gagal mengunduh laporan');
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/dashboard')} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-2xl font-bold text-text-main">Laporan Bulanan</h1>
        </div>
        {data && (
          <button onClick={handleDownload} className="flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-custom-md text-sm font-semibold hover:bg-orange-600 transition-colors">
            <Download size={16} /> Download CSV
          </button>
        )}
      </div>

      <div className="flex items-center gap-4 flex-wrap">
        <select value={month} onChange={e => setMonth(Number(e.target.value))} className="px-4 py-2 border border-gray-200 dark:border-gray-600 rounded-custom-md bg-surface text-text-main outline-none text-sm">
          {monthNames.map((name, i) => (
            <option key={i + 1} value={i + 1}>{name}</option>
          ))}
        </select>
        <select value={year} onChange={e => setYear(Number(e.target.value))} className="px-4 py-2 border border-gray-200 dark:border-gray-600 rounded-custom-md bg-surface text-text-main outline-none text-sm">
          {[now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1].map(y => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-[40vh] gap-3">
          <Loader2 size={28} className="animate-spin text-orange-500" />
          <span className="text-text-muted">Memuat laporan...</span>
        </div>
      ) : data ? (
        <>
          <div className="text-lg font-semibold text-text-main">
            {data.period.monthName} {data.period.year}
          </div>

          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-surface rounded-custom-lg p-6 flex items-center gap-4 border border-border shadow-custom-sm">
              <div className="bg-blue-100 text-indigo-600 dark:bg-blue-900/20 dark:text-indigo-400 w-12 h-12 rounded-custom-md flex items-center justify-center shrink-0">
                <Package size={24} />
              </div>
              <div>
                <span className="text-sm text-text-muted font-medium block mb-1">Total Aset</span>
                <span className="text-2xl font-bold text-text-main">{data.summary.totalAssets}</span>
                <span className="text-xs text-text-muted ml-2">(+{data.summary.assetsAdded} baru)</span>
              </div>
            </div>

            <div className="bg-surface rounded-custom-lg p-6 flex items-center gap-4 border border-border shadow-custom-sm">
              <div className="bg-red-100 text-red-500 dark:bg-red-900/20 dark:text-red-400 w-12 h-12 rounded-custom-md flex items-center justify-center shrink-0">
                <AlertTriangle size={24} />
              </div>
              <div>
                <span className="text-sm text-text-muted font-medium block mb-1">Perbaikan</span>
                <span className="text-2xl font-bold text-text-main">{data.summary.repairsThisMonth}</span>
                <span className="text-xs text-text-muted ml-2">bulan ini</span>
              </div>
            </div>

            <div className="bg-surface rounded-custom-lg p-6 flex items-center gap-4 border border-border shadow-custom-sm">
              <div className="bg-green-100 text-green-500 dark:bg-green-900/20 dark:text-green-400 w-12 h-12 rounded-custom-md flex items-center justify-center shrink-0">
                <RefreshCw size={24} />
              </div>
              <div>
                <span className="text-sm text-text-muted font-medium block mb-1">Mutasi</span>
                <span className="text-2xl font-bold text-text-main">{data.summary.mutationsThisMonth}</span>
                <span className="text-xs text-text-muted ml-2">bulan ini</span>
              </div>
            </div>

            <div className="bg-surface rounded-custom-lg p-6 flex items-center gap-4 border border-border shadow-custom-sm">
              <div className="bg-amber-100 text-amber-500 dark:bg-amber-900/20 dark:text-amber-400 w-12 h-12 rounded-custom-md flex items-center justify-center shrink-0">
                <ClipboardList size={24} />
              </div>
              <div>
                <span className="text-sm text-text-muted font-medium block mb-1">Pengajuan</span>
                <span className="text-2xl font-bold text-text-main">{data.summary.requestsThisMonth}</span>
                <span className="text-xs text-text-muted ml-2">bulan ini</span>
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-surface rounded-custom-lg p-6 border border-border shadow-custom-sm">
              <h3 className="text-lg font-semibold text-text-main mb-4 flex items-center gap-2">
                <AlertTriangle size={18} className="text-red-500" /> Perbaikan Bulan Ini
              </h3>
              {data.repairs.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-text-muted border-b border-border">
                        <th className="text-left py-2 pr-4">Aset</th>
                        <th className="text-left py-2 pr-4">Tanggal</th>
                        <th className="text-left py-2 pr-4">Pelapor</th>
                        <th className="text-left py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.repairs.map(r => (
                        <tr key={r.id} className="border-b border-border/50">
                          <td className="py-2 pr-4 text-text-main">{r.assetName}</td>
                          <td className="py-2 pr-4 text-text-muted">{r.date}</td>
                          <td className="py-2 pr-4 text-text-muted">{r.reporterName}</td>
                          <td className="py-2">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                              r.status === 'Selesai' ? 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400' :
                              r.status === 'Proses' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400' :
                              'bg-amber-100 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400'
                            }`}>{r.status}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-text-muted text-center py-8">Tidak ada perbaikan bulan ini.</p>
              )}
            </div>

            <div className="bg-surface rounded-custom-lg p-6 border border-border shadow-custom-sm">
              <h3 className="text-lg font-semibold text-text-main mb-4 flex items-center gap-2">
                <RefreshCw size={18} className="text-green-500" /> Mutasi Bulan Ini
              </h3>
              {data.mutations.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-text-muted border-b border-border">
                        <th className="text-left py-2 pr-4">Aset</th>
                        <th className="text-left py-2 pr-4">Tanggal</th>
                        <th className="text-left py-2 pr-4">Dari</th>
                        <th className="text-left py-2">Ke</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.mutations.map(m => (
                        <tr key={m.id} className="border-b border-border/50">
                          <td className="py-2 pr-4 text-text-main">{m.assetName}</td>
                          <td className="py-2 pr-4 text-text-muted">{m.date}</td>
                          <td className="py-2 pr-4 text-text-muted">{m.sourceLocation}</td>
                          <td className="py-2 text-text-muted">{m.targetLocation}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-text-muted text-center py-8">Tidak ada mutasi bulan ini.</p>
              )}
            </div>
          </section>
        </>
      ) : (
        <div className="text-center py-12 text-text-muted">Gagal memuat laporan.</div>
      )}
    </div>
  );
};

export default ReportMonthly;
