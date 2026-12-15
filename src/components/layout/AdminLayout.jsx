// ====================================================================
// SERBIS - ADMIN LAYOUT (STICKY SIDEBAR IDENTICAL TO CONSUMER)
// ====================================================================
import React, { useState } from 'react';
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  CreditCard,
  Users,
  Star,
  BarChart3,
  LogOut,
  Home,
  Layers,
  Menu,
  X,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ConfigBanner } from '../common/ConfigBanner';

export function AdminLayout() {
  const { user, profile, avatarUrl, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Berhasil keluar dari sesi Administrator.');
      navigate('/');
    } catch (err) {
      toast.error('Gagal keluar: ' + err.message);
    }
  };

  const navItemClass = ({ isActive }) =>
    `flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-150 ${
      isActive
        ? 'bg-brand-600 text-white font-bold shadow-md shadow-brand-600/30'
        : 'text-slate-300 hover:bg-navy-800/80 hover:text-white'
    }`;

  const navLinks = [
    { to: '/admin', end: true, label: 'Ringkasan Admin', icon: LayoutDashboard },
    { to: '/admin/services', label: 'Manajemen Layanan', icon: Package },
    { to: '/admin/orders', label: 'Manajemen Pesanan', icon: ShoppingBag },
    { to: '/admin/payments', label: 'Manajemen Pembayaran', icon: CreditCard },
    { to: '/admin/users', label: 'Manajemen Pengguna', icon: Users },
    { to: '/admin/reviews', label: 'Manajemen Ulasan', icon: Star },
    { to: '/admin/reports', label: 'Laporan Transaksi', icon: BarChart3 },
    { to: '/admin/profile', label: 'Profil Admin', icon: User },
  ];

  const displayName = profile?.full_name || user?.email?.split('@')[0] || 'Administrator';
  const initialLetter = (profile?.full_name || user?.email)?.[0]?.toUpperCase() || 'A';

  return (
    <div className="min-h-screen bg-slate-100 print:bg-white flex flex-col">
      <ConfigBanner />

      {/* Top Header - Sticky */}
      <header className="sticky top-0 z-40 bg-navy-950 text-white border-b border-navy-800/80 h-16 shrink-0 shadow-md print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Mobile menu toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-xl text-slate-300 hover:text-white hover:bg-navy-800 transition"
              aria-label="Toggle menu sidebar"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <Link to="/admin" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-600 to-sky-400 text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                <Layers className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <span className="font-extrabold text-white text-base tracking-tight leading-none">
                  SERBIS
                </span>
                <span className="text-[10px] uppercase font-bold text-brand-400 tracking-wider">
                  Admin Workspace
                </span>
              </div>
            </Link>

            <span className="hidden sm:inline-flex items-center gap-1.5 ml-4 px-2.5 py-1 rounded-full text-xs font-semibold bg-brand-950/90 text-brand-300 border border-brand-800/80 shadow-xs">
              <ShieldCheck className="w-3.5 h-3.5 text-brand-400" />
              Super Admin Mode
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs text-white font-bold transition px-3.5 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 border border-brand-500 shadow-sm"
            >
              <Home className="w-3.5 h-3.5 text-white" />
              <span>Lihat Website</span>
            </Link>
            <Link
              to="/admin/profile"
              className="hidden sm:flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-xl border border-brand-400/40 hover:border-brand-300 bg-navy-800 hover:bg-navy-700 shadow-sm transition text-xs text-white"
              title="Profil Administrator"
            >
              <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-brand-600 to-sky-400 text-white font-bold flex items-center justify-center text-xs overflow-hidden shrink-0">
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
              <span className="font-semibold max-w-[110px] truncate">{displayName}</span>
            </Link>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-navy-950 border-b border-navy-800 px-4 py-4 space-y-3 shadow-2xl">
            <div className="bg-gradient-to-br from-navy-900 to-navy-950 rounded-xl p-3.5 border border-navy-800 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-600 to-sky-400 text-white font-bold flex items-center justify-center shrink-0 shadow overflow-hidden">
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
                <h4 className="font-bold text-xs truncate text-white">
                  {profile?.full_name || 'Administrator'}
                </h4>
                <p className="text-[10px] text-slate-400 truncate">{user?.email}</p>
              </div>
            </div>

            <nav className="space-y-1">
              {navLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileMenuOpen(false)}
                    className={navItemClass}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>

            <div className="pt-2 border-t border-navy-800">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleLogout();
                }}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 transition text-left"
              >
                <LogOut className="w-4 h-4" />
                <span>Keluar dari Akun</span>
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Layout Body - Identical Sticky Mechanism as Consumer Layout */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 print:p-0 print:max-w-none">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 items-start print:block">
          {/* Admin Sidebar Navigation - FIXED/STICKY ON DESKTOP IDENTICAL TO CONSUMER DASHBOARD */}
          <aside className="md:col-span-1 space-y-4 md:sticky md:top-24 self-start md:max-h-[calc(100vh-7.5rem)] md:overflow-y-auto select-none print:hidden">
            {/* Profil Administrator Card */}
            <div className="bg-gradient-to-br from-navy-900 via-navy-950 to-navy-900 rounded-2xl p-4 border border-slate-700/50 shadow-lg text-white">
              <div className="flex items-center gap-3 mb-2.5">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-brand-600 via-brand-500 to-sky-400 text-white font-extrabold flex items-center justify-center text-base shadow-md ring-2 ring-brand-400/30 overflow-hidden shrink-0">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt="Avatar"
                      className="w-full h-full object-cover rounded-2xl"
                    />
                  ) : (
                    (profile?.full_name || user?.email)?.[0]?.toUpperCase()
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="font-bold text-sm truncate text-white">
                    {profile?.full_name || 'Administrator'}
                  </h4>
                  <p className="text-[11px] text-slate-400 truncate" title={user?.email}>
                    {user?.email}
                  </p>
                </div>
              </div>
              <div className="text-[11px] text-emerald-400 flex items-center gap-2 pt-2.5 border-t border-navy-800/90 font-medium">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <span>Hak Akses: Administrator</span>
              </div>
            </div>

            {/* Navigation Menu Card */}
            <nav className="bg-gradient-to-b from-navy-900/95 to-navy-950/95 rounded-2xl p-2 border border-slate-800/90 shadow-lg space-y-1">
              {navLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={navItemClass}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>

            {/* Logout Button at the bottom of the left Admin sidebar */}
            <div className="bg-gradient-to-b from-navy-900/95 to-navy-950/95 rounded-2xl p-2 border border-slate-800/90 shadow-lg">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-rose-400 hover:bg-rose-500/15 hover:text-rose-300 transition text-left"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>Keluar dari Akun</span>
              </button>
            </div>
          </aside>

          {/* Main Content Area: Right column scrolls naturally */}
          <main className="md:col-span-3 min-w-0">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
