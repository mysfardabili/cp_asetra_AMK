// Layout sidebar + header untuk halaman admin
import React, { useState } from 'react';
import { Outlet, Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { LayoutDashboard, Package, ClipboardList, PenTool, RefreshCw, LogOut, Search, Bell, Settings, Menu, Moon, Sun, DoorOpen, Inbox, Wrench, Activity, ArrowRightLeft } from 'lucide-react';
import { api } from '../services/api';
import { getImageUrl } from '../utils/imageHelper';

const DashboardLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme) {
      return savedTheme === 'dark';
    }
    // Jika tidak ada di localStorage, ikuti mode dari sistem operasi
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  const [currentUser, setCurrentUser] = useState({ name: 'Admin', profilePicture: '' });
  const [searchParams] = useSearchParams();
  const querySearch = searchParams.get('search') || '';
  const [searchVal, setSearchVal] = useState(querySearch);
  const [prevQuerySearch, setPrevQuerySearch] = useState(querySearch);

  if (querySearch !== prevQuerySearch) {
    setSearchVal(querySearch);
    setPrevQuerySearch(querySearch);
  }

  const [unreadCount, setUnreadCount] = useState(0);

  // Fetch unread notifications count when pathname changes
  React.useEffect(() => {
    let active = true;
    const fetchUnreadCount = async () => {
      try {
        const data = await api.get('/notifications');
        const count = data.filter(n => !n.isRead).length;
        if (active) {
          setUnreadCount(count);
        }
      } catch (err) {
        console.error('Failed to fetch unread count:', err);
      }
    };
    fetchUnreadCount();
    return () => { active = false; };
  }, [location.pathname]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    navigate(`/dashboard/assets?search=${encodeURIComponent(searchVal)}`);
  };

  // Load user from localStorage (updated on profile save)
  React.useEffect(() => {
    const loadUser = () => {
      const saved = localStorage.getItem('user');
      if (saved) {
        try { setCurrentUser(JSON.parse(saved)); } catch { /* ignore invalid JSON */ }
      }
    };
    loadUser();
    // Listen for profile updates (e.g., after Settings saves)
    window.addEventListener('userProfileUpdated', loadUser);
    return () => window.removeEventListener('userProfileUpdated', loadUser);
  }, []);

  const getUserInitials = (name) => {
    if (!name) return 'AD';
    return name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
  };

  // Efek untuk dark mode - terapkan class dan simpan ke localStorage
  React.useEffect(() => {
    if (isDarkMode) {
      document.body.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.body.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  const handleSignOut = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
    { path: '/dashboard/assets', label: 'Assets', icon: <Package size={20} /> },
    { path: '/dashboard/rooms', label: 'Ruangan', icon: <DoorOpen size={20} /> },
    { path: '/dashboard/requests', label: 'Requests', icon: <Inbox size={20} /> },
    { path: '/dashboard/repairs', label: 'Repairs', icon: <Wrench size={20} /> },
    { path: '/dashboard/calibration', label: 'Kalibrasi', icon: <Activity size={20} /> },
    { path: '/dashboard/mutation', label: 'Mutation', icon: <ArrowRightLeft size={20} /> },
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-background text-text-main transition-colors duration-300">

      {/* Sidebar Overlay for Mobile */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-[999]"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`fixed md:relative z-[1000] md:z-auto h-full w-[250px] bg-sidebar-bg text-white flex flex-col shrink-0 transition-all duration-300 -translate-x-full md:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : ''}`}>
        <div className="px-8 py-5 flex items-center justify-center shrink-0">
          <img
            src="/asetra-putih.png"
            alt="Logo ASETRA"
            onClick={() => navigate('/dashboard')}
            className="w-full max-w-[160px] object-contain cursor-pointer"
          />
        </div>

        <nav 
          className="flex flex-col gap-1.5 py-4 pl-4 flex-1 overflow-y-auto min-h-0"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`relative flex items-center gap-4 px-4 py-2.5 my-0.5 font-semibold transition-all duration-200 ${isActive
                  ? "bg-background text-orange-500 dark:text-blue-400 rounded-l-full shadow-sm"
                  : "text-white hover:bg-white/10 dark:hover:bg-white/5 rounded-l-full"
                  }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            ); 
          })}
        </nav>

        <div className="p-4 shrink-0 border-t border-white/10">
          <button
            className="w-full flex items-center justify-center gap-2 bg-gray-100 dark:bg-gray-700 text-primary p-3 rounded-lg font-semibold hover:bg-orange-50 dark:hover:bg-gray-600 transition-colors"
            onClick={handleSignOut}
          >
            <LogOut size={18} /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Topbar */}
        <header className="flex items-center justify-between px-8 py-4 bg-surface border-b border-border transition-colors duration-300">
          <div className="flex items-center gap-[10px]">
            <button className="block md:hidden bg-none border-none text-orange-500 dark:text-blue-400 text-2xl cursor-pointer" onClick={toggleSidebar}>
              <Menu size={24} className="text-text-main" />
            </button>
            <h1 className="text-2xl font-bold text-orange-500 dark:text-blue-400">Dashboard</h1>
          </div>

          <form onSubmit={handleSearchSubmit} className="hidden md:flex items-center bg-gray-100 dark:bg-gray-700 rounded-[2rem] px-4 py-2 w-[300px] gap-2 border border-border transition-colors duration-300">
            <Search size={18} className="text-text-muted" />
            <input
              type="text"
              placeholder="Search by asset id"
              value={searchVal}
              onChange={(e) => setSearchVal(e.target.value)}
              className="border-none bg-transparent outline-none w-full text-sm text-text-main placeholder-gray-500 dark:placeholder-gray-400"
            />
          </form>

          <div className="flex items-center gap-5">
            <button onClick={() => setIsDarkMode(!isDarkMode)} className="cursor-pointer p-[5px] rounded-full bg-gray-100 dark:bg-gray-700 transition-colors duration-300">
              {isDarkMode ? <Sun size={20} color="#f59e0b" /> : <Moon size={20} className="text-gray-500" />}
            </button>
            <div
              className="relative cursor-pointer"
              onClick={() => navigate('/dashboard/notifications')}
            >
              <Bell size={22} className="text-orange-500 dark:text-blue-400 cursor-pointer hover:opacity-70 transition-opacity" />
              {unreadCount > 0 && (
                <div className="absolute top-0 right-0 w-[10px] h-[10px] bg-danger rounded-full border-2 border-surface"></div>
              )}
            </div>
            <Settings
              size={22}
              className="text-orange-500 dark:text-blue-400 cursor-pointer hover:opacity-70 transition-opacity"
              onClick={() => navigate('/dashboard/settings')}
            />
            <div
              onClick={() => navigate('/dashboard/settings?tab=profile')}
              className="w-9 h-9 rounded-full bg-red-500 text-white flex items-center justify-center font-semibold text-sm cursor-pointer overflow-hidden"
              title={currentUser.name || 'Profil'}
            >
              {currentUser.profilePicture ? (
                <img
                  src={getImageUrl(currentUser.profilePicture)}
                  alt="Foto Profil"
                  className="w-full h-full object-cover"
                />
              ) : getUserInitials(currentUser.name)}
            </div>
          </div>
        </header>

        {/* Dynamic Page Content */}
        <div className="flex-1 p-4 md:p-8 overflow-y-auto bg-background text-text-main transition-colors duration-300">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default DashboardLayout;
