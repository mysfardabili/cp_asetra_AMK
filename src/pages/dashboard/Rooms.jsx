// Kelola daftar ruangan
import { useState, useEffect } from 'react';
import { Plus, Search, Edit2, Trash2, Loader2, MapPin } from 'lucide-react';
import { api } from '../../services/api';
import Toast from '../../components/Toast';

const Rooms = () => {
  // State list & UI
  const [rooms, setRooms] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showToast, setShowToast] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  // State modal form
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [currentId, setCurrentId] = useState('');
  
  const [formData, setFormData] = useState({
    id: '',
    name: '',
    department: '',
    building: '',
    status: 'Aktif'
  });

  // Fetch daftar ruangan
  const fetchRooms = async () => {
    setIsLoading(true);
    try {
      const data = await api.get('/rooms');
      setRooms(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    fetchRooms();
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const handleOpenModal = (room = null) => {
    if (room) {
      setEditMode(true);
      setCurrentId(room.id);
      setFormData({
        id: room.id,
        name: room.name,
        department: room.department,
        building: room.building || '',
        status: room.status
      });
    } else {
      setEditMode(false);
      setFormData({
        id: '',
        name: '',
        department: '',
        building: '',
        status: 'Aktif'
      });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editMode) {
        await api.put(`/rooms/${currentId}`, formData);
        setToastMsg('Ruangan berhasil diupdate!');
      } else {
        const { ...postData } = formData;
        await api.post('/rooms', postData);
        setToastMsg('Ruangan baru berhasil ditambahkan!');
      }
      setShowToast(true);
      setIsModalOpen(false);
      fetchRooms();
    } catch (err) {
      alert(err.message || 'Gagal menyimpan data');
    }
  };

  const handleDelete = async (id, name) => {
    if (window.confirm(`Hapus ruangan ${name}?`)) {
      try {
        await api.delete(`/rooms/${id}`);
        setToastMsg('Ruangan dihapus!');
        setShowToast(true);
        fetchRooms();
      } catch {
        alert('Gagal menghapus ruangan');
      }
    }
  };

  const filteredRooms = rooms.filter(r => 
    r.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    r.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-6 h-full">
      {/* Toast notification */}
      {showToast && <Toast message={toastMsg} onClose={() => setShowToast(false)} />}

      {/* Header & add button */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-text-main m-0">Master Data Ruangan</h1>
        <button onClick={() => handleOpenModal()} className="bg-orange-500 text-white px-5 py-[0.6rem] rounded-custom-md font-semibold text-sm inline-flex items-center gap-2 hover:bg-orange-600 transition-colors">
          <Plus size={18} /> Tambah Ruangan
        </button>
      </div>

      {/* Card table */}
      <div className="bg-surface rounded-xl shadow-custom-sm border border-border overflow-hidden flex flex-col">
        {/* Search bar */}
        <div className="px-6 py-4 border-b border-border bg-gray-50 dark:bg-gray-800/50">
          <div className="relative w-full max-w-md">
            <Search size={16} className="absolute left-[10px] top-[10px] text-text-muted" />
            <input
              type="text"
              className="pl-8 pr-4 py-2 border border-gray-200 dark:border-gray-600 rounded-custom-md w-full text-sm outline-none bg-surface text-text-main"
              placeholder="Cari ID, nama ruangan, atau unit..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* Loading / table / empty state */}
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12 gap-4 text-text-muted">
              <Loader2 size={32} className="animate-spin text-orange-500" />
              <span>Memuat data ruangan...</span>
            </div>
          ) : (
            <table className="w-full border-collapse text-left">
              <thead>
                <tr>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border">ID Ruangan</th>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border">Nama Ruangan</th>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border">Instalasi/Unit</th>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border">Gedung</th>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border">Status</th>
                  <th className="bg-surface px-6 py-4 font-semibold text-sm text-text-muted border-b border-border">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredRooms.map(room => (
                  <tr key={room.id} className="hover:bg-gray-50 dark:hover:bg-gray-900/50">
                    <td className="px-6 py-4 text-xs border-b border-border text-text-muted align-middle font-mono font-medium" title={room.id}>
                      {room.id.slice(0, 8)}...
                    </td>
                    <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle font-semibold">
                      <div className="flex items-center gap-2">
                        <MapPin size={16} className="text-orange-500 shrink-0" />
                        <span>{room.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle">{room.department}</td>
                    <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle">{room.building || '-'}</td>
                    <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle">
                      <span className={`px-3 py-1 rounded-[2rem] text-xs font-bold inline-block ${
                        room.status === 'Aktif' 
                          ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' 
                          : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                      }`}>{room.status}</span>
                    </td>
                    <td className="px-6 py-4 text-sm border-b border-border text-text-main align-middle">
                      <button onClick={() => handleOpenModal(room)} className="p-[0.4rem] rounded-custom-md text-text-muted hover:bg-gray-100 dark:hover:bg-gray-800 mr-2 transition-all" title="Edit Ruangan"><Edit2 size={16} /></button>
                      <button onClick={() => handleDelete(room.id, room.name)} className="p-[0.4rem] rounded-custom-md text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all" title="Hapus Ruangan"><Trash2 size={16} /></button>
                    </td>
                  </tr>
                ))}
                {filteredRooms.length === 0 && (
                  <tr>
                    <td colSpan="6" className="text-center py-12 text-text-muted">Tidak ada data ruangan</td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Modal tambah/edit ruangan */}
      {isModalOpen && (
          <div className="bg-surface rounded-custom-lg p-6 w-full max-w-md shadow-2xl border border-border">
            <h2 className="text-xl font-bold mb-5 text-text-main">{editMode ? 'Edit Ruangan' : 'Tambah Ruangan Baru'}</h2>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {editMode && (
                <div>
                  <label className="text-sm font-semibold text-text-main mb-1.5 block">ID Ruangan</label>
                  <input 
                    type="text" 
                    value={formData.id} 
                    className="w-full px-3 py-2.5 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-gray-100 dark:bg-slate-700/50 text-text-muted cursor-not-allowed" 
                    disabled 
                  />
                </div>
              )}
              <div>
                <label className="text-sm font-semibold text-text-main mb-1.5 block">Nama Ruangan</label>
                <input 
                  type="text" 
                  value={formData.name} 
                  onChange={(e) => setFormData({...formData, name: e.target.value})} 
                  className="w-full px-3 py-2.5 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main focus:border-orange-500 focus:shadow-[0_0_0_2px_rgba(249,115,22,0.2)] transition-all" 
                  placeholder="Contoh: Ruang Operasi 1" 
                  required 
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-text-main mb-1.5 block">Instalasi / Unit</label>
                <input 
                  type="text" 
                  value={formData.department} 
                  onChange={(e) => setFormData({...formData, department: e.target.value})} 
                  className="w-full px-3 py-2.5 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main focus:border-orange-500 focus:shadow-[0_0_0_2px_rgba(249,115,22,0.2)] transition-all" 
                  placeholder="Contoh: IGD, Rawat Inap, Radiologi" 
                  required 
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-text-main mb-1.5 block">Gedung</label>
                <input 
                  type="text" 
                  value={formData.building} 
                  onChange={(e) => setFormData({...formData, building: e.target.value})} 
                  className="w-full px-3 py-2.5 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main focus:border-orange-500 focus:shadow-[0_0_0_2px_rgba(249,115,22,0.2)] transition-all" 
                  placeholder="Contoh: Gedung Utama" 
                  required 
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-text-main mb-1.5 block">Status</label>
                <select 
                  value={formData.status} 
                  onChange={(e) => setFormData({...formData, status: e.target.value})} 
                  className="w-full px-3 py-2.5 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm outline-none bg-surface text-text-main focus:border-orange-500 focus:shadow-[0_0_0_2px_rgba(249,115,22,0.2)] transition-all"
                >
                  <option value="Aktif">Aktif</option>
                  <option value="Nonaktif">Nonaktif</option>
                </select>
              </div>
              <div className="flex gap-3 justify-end mt-6 pt-4 border-t border-border">
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)} 
                  className="px-4 py-2 border border-gray-200 dark:border-gray-600 rounded-custom-md text-sm font-semibold text-text-main hover:bg-gray-100 dark:hover:bg-gray-800 transition-all"
                >
                  Batal
                </button>
                <button 
                  type="submit" 
                  className="px-5 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-custom-md text-sm font-semibold transition-colors shadow-sm"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
      )}
    </div>
  );
};

export default Rooms;
