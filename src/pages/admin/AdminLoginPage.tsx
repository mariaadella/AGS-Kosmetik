import { ArrowLeft, LogOut, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useStore } from '../../context/StoreContext';

export function AdminLoginPage() {
  const { authStatus, adminUser, authError, signingIn, signInWithGoogle, logout } = useAdminAuth();
  const { navigate } = useStore();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FCF9FA] px-4 py-12 text-[#1F181C]">
      <div className="w-full max-w-md rounded-xl border border-[#EADFE4] bg-white p-8 shadow-xs">
        <div className="flex flex-col items-center text-center">
          <img
            src="/assets/ags-logo.png"
            alt="Logo resmi AGS Kosmetik Store"
            className="h-14 w-auto object-contain"
          />
          <p className="mt-4 text-xs font-semibold tracking-wide text-[#C81E73]">
            Portal Manajemen Internal
          </p>
          <h1 className="mt-1 font-editorial text-3xl font-semibold text-[#1F181C]">
            Dashboard Admin AGS
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#61525A]">
            Halaman ini khusus untuk pengelola resmi April Grosir Supplier Kosmetik. Masuk
            menggunakan akun admin yang telah terdaftar.
          </p>
        </div>

        {authStatus === 'loading' ? (
          <div className="mt-8 flex flex-col items-center justify-center gap-3 rounded-lg border border-[#EADFE4] bg-[#FCF9FA] py-8 text-xs text-[#61525A]">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#C81E73] border-t-transparent" />
            <span>Memeriksa sesi autentikasi admin...</span>
          </div>
        ) : authStatus === 'unauthorized' ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4 text-xs text-[#991B1B]">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Akses Ditolak</p>
                  <p className="mt-1 leading-relaxed">
                    Akun <strong>{adminUser?.email}</strong> tidak memiliki hak akses administrator
                    AGS. Hubungi pemilik toko atau masuk dengan akun admin terdaftar.
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void logout()}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md border border-[#E2D4DC] bg-white px-4 py-2.5 text-sm font-medium text-[#1F181C] transition-colors hover:bg-[#F6EFF3]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Keluar &amp; Ganti Akun</span>
            </button>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {authError && (
              <div
                role="alert"
                className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs text-[#991B1B]"
              >
                {authError}
              </div>
            )}

            <button
              type="button"
              disabled={signingIn}
              onClick={() => void signInWithGoogle()}
              className="flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-md bg-[#C81E73] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#A6165E] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>{signingIn ? 'Memverifikasi Akun...' : 'Masuk dengan Akun Google Admin'}</span>
            </button>

            <p className="text-center text-[11px] leading-relaxed text-[#6B5B63]">
              Sistem memverifikasi izin role admin secara otomatis di server sebelum membuka data
              pesanan dan inventaris.
            </p>
          </div>
        )}

        <div className="mt-7 border-t border-[#EADFE4] pt-5 text-center">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#61525A] hover:text-[#C81E73]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kembali ke Halaman Toko Konsumen</span>
          </button>
        </div>
      </div>
    </div>
  );
}
