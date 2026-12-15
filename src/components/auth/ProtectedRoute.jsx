// ====================================================================
// SERBIS - PROTECTED ROUTE (Requires Authenticated & Non-Blocked User)
// ====================================================================
import React from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ShieldBan, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { LoadingSpinner } from '../common/LoadingSpinner';

export function ProtectedRoute({ children }) {
  const { isAuthenticated, isBlocked, blockedReason, loading, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <LoadingSpinner text="Memuat akun..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (isBlocked) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4 py-12 bg-slate-50">
        <div className="max-w-md w-full bg-white rounded-3xl border border-rose-200 p-8 shadow-lg text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-100">
            <ShieldBan className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-extrabold text-slate-900">Akun Anda Diblokir</h2>
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
              Akses akun Anda sementara dinonaktifkan oleh administrator karena pelanggaran ketentuan layanan.
            </p>
            {blockedReason && (
              <div className="mt-3 p-3 rounded-xl bg-rose-50 border border-rose-100 text-xs text-rose-700 font-medium">
                Alasan: {blockedReason}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={async () => {
              await logout();
              navigate('/', { replace: true });
            }}
            className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-bold transition shadow-sm"
          >
            <LogOut className="w-4 h-4" />
            Keluar dari Akun
          </button>
        </div>
      </div>
    );
  }

  return children;
}

