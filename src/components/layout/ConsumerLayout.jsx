import React from 'react';
import { NavLink, Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  User,
  Home,
  Layers,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ConfigBanner } from '../common/ConfigBanner';

export function ConsumerLayout() {
  const { user, profile, avatarUrl, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const displayName = profile?.full_name || user?.email?.split('@')[0] || 'Konsumen SERBIS';
  const initialLetter = (profile?.full_name || user?.email)?.[0]?.toUpperCase() || 'K';
  const isDashboardActive =
    location.pathname === '/dashboard' || location.pathname === '/dashboard/orders';

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Berhasil keluar dari akun.');
      navigate('/');
    } catch (err) {
      toast.error('Gagal keluar: ' + err.message);
    }
  };

  const navItemClass = ({ isActive }) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
      isActive
        ? 'bg-brand-600 text-white shadow-sm font-semibold'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <ConfigBanner />

      {/* Top bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center shadow-sm">
                <Layers className="w-5 h-5" />
              </div>
              <span className="font-extrabold text-navy-950 text-lg tracking-tight">
                SERBIS
              </span>
            </Link>
            <span className="text-slate-300">/</span>
            <span className="text-xs sm:text-sm font-semibold text-slate-500">
              Dashboard Konsumen
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 px-3.5 py-2 rounded-xl shadow-sm transition"
            >
              <Home className="w-3.5 h-3.5 text-white" />
              <span className="hidden sm:inline">Ke Beranda</span>
            </Link>
            <Link
              to="/dashboard/profile"
              className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-xl border border-brand-200 hover:border-brand-300 bg-brand-50 hover:bg-brand-100/80 shadow-xs transition text-xs text-navy-950"
              title="Profil & Pengaturan Akun"
            >
              <div className="w-7 h-7 rounded-lg bg-brand-100 text-brand-700 font-bold flex items-center justify-center text-xs overflow-hidden shrink-0">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={displayName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  initialLetter
                )}
              </div>
              <span className="font-semibold max-w-[110px] truncate hidden xs:inline">
                {displayName}
              </span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main layout body */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 items-start">
          {/* Sidebar - Sticky on Desktop */}
          <aside className="md:col-span-1 space-y-5 md:sticky md:top-24 self-start">
            {/* User summary card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 rounded-xl bg-brand-100 text-brand-700 font-bold text-lg flex items-center justify-center overflow-hidden shrink-0">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={displayName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    initialLetter
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-slate-900 text-sm truncate">
                    {profile?.full_name || 'Konsumen SERBIS'}
                  </h3>
                  <p className="text-xs text-slate-400 truncate">{user?.email}</p>
                </div>
              </div>
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>Hak Akses</span>
                <span className="px-2 py-0.5 rounded bg-brand-50 text-brand-700 font-semibold uppercase text-[10px]">
                  Konsumen
                </span>
              </div>
            </div>

            {/* Navigation links: Ringkasan & Riwayat Pesanan wrapped inside Dashboard */}
            <nav className="bg-white rounded-2xl border border-slate-200 p-2 shadow-sm space-y-1">
              <Link
                to="/dashboard"
                className={navItemClass({ isActive: isDashboardActive })}
              >
                <LayoutDashboard className="w-4 h-4" />
                <div>
                  <span className="block leading-tight">Dashboard</span>
                  <span
                    className={`block text-[10px] font-normal ${
                      isDashboardActive ? 'text-brand-100' : 'text-slate-400'
                    }`}
                  >
                    Ringkasan &amp; riwayat pesanan
                  </span>
                </div>
              </Link>
              <NavLink to="/dashboard/profile" className={navItemClass}>
                <User className="w-4 h-4" />
                Profil Saya
              </NavLink>
            </nav>

            {/* Separate Logout Button (outside Profile) */}
            <div className="bg-white rounded-2xl border border-slate-200 p-2 shadow-sm">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-rose-600 hover:bg-rose-50 transition text-left"
              >
                <LogOut className="w-4 h-4" />
                Keluar dari Akun
              </button>
            </div>
          </aside>

          {/* Main Content Area */}
          <main className="md:col-span-3 min-w-0">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}

