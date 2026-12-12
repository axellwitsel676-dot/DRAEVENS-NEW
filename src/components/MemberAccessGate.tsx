import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Gamepad2,
  KeyRound,
  Lock,
  LogOut,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { useFirebaseSession } from '../firebase/FirebaseContext';
import {
  activateMemberSession,
  deactivateMemberSession,
} from '../firebase/chronicleService';

interface MemberAccessGateProps {
  featureName: string;
  featureSubtitle?: string;
  children: ReactNode;
}

export function MemberAccessGate({
  featureName,
  featureSubtitle,
  children,
}: MemberAccessGateProps) {
  const {
    user,
    authReady,
    authBusy,
    signInWithGoogle,
    isAdmin,
    memberSession,
    memberGateMeta,
    hasMemberAccess,
    memberGateReady,
    setMemberSession,
  } = useFirebaseSession();

  const [memberName, setMemberName] = useState(
    () => memberSession?.memberName || user?.displayName || ''
  );
  const [codeInput, setCodeInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const session = await activateMemberSession(user, {
        memberName: memberName || user.displayName || 'Member DRAEVEN',
        code: codeInput,
      });
      setMemberSession(session);
      setCodeInput('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal memverifikasi Kode Member.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDeactivate = async () => {
    if (!user) return;
    setBusy(true);
    try {
      await deactivateMemberSession(user);
      setMemberSession(null);
    } finally {
      setBusy(false);
    }
  };

  if (!authReady || !memberGateReady) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-[#248057]/30 bg-[#141C19]/90 p-8 text-center">
        <p className="font-mono text-xs uppercase tracking-widest text-[#5CD69C]">
          Memeriksa Status Akses Member...
        </p>
      </div>
    );
  }

  if (hasMemberAccess) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#248057]/35 bg-[#0D1411]/90 px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2 text-[#C0CCC6]">
            <ShieldCheck className="h-4 w-4 text-[#5CD69C]" />
            <span>
              {isAdmin ? (
                <>
                  Akses Terbuka Otomatis (<strong className="text-[#F1F5F3]">Mode Admin</strong>)
                </>
              ) : (
                <>
                  Terverifikasi sebagai Member:{' '}
                  <strong className="text-[#F1F5F3]">
                    {memberSession?.memberName || user?.displayName || 'Member DRAEVEN'}
                  </strong>
                </>
              )}
            </span>
          </div>
          {!isAdmin && memberSession && (
            <button
              type="button"
              onClick={handleDeactivate}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-black/30 px-2.5 py-1 text-[11px] font-medium text-[#C0CCC6] transition hover:border-red-400/40 hover:text-red-200 disabled:opacity-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              Kunci Sesi Member
            </button>
          )}
        </div>
        {children}
      </div>
    );
  }

  const gateAvailable = memberGateMeta.configured && memberGateMeta.isEnabled;

  return (
    <div className="mx-auto max-w-2xl rounded-2xl border border-[#248057]/40 bg-[#141C19]/95 p-6 shadow-2xl sm:p-8">
      <div className="mb-5 flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#248057]/45 bg-[#14251E] text-[#5CD69C]">
          <Lock className="h-5 w-5" />
        </div>
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#5CD69C]">
            Area Khusus Member DRAEVEN&apos;S
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-[#F1F5F3] sm:text-3xl">
            {featureName}
          </h2>
          {featureSubtitle && (
            <p className="mt-1 text-xs leading-relaxed text-[#C0CCC6]">
              {featureSubtitle}
            </p>
          )}
        </div>
      </div>

      <div className="mb-6 rounded-xl border border-white/10 bg-black/35 p-4 text-xs leading-relaxed text-[#C0CCC6]">
        <p className="font-semibold text-[#F1F5F3]">
          Belum menjadi member resmi DRAEVEN&apos;S?
        </p>
        <p className="mt-1">
          Pengunjung umum tetap bebas membaca profil agensi, lore, pengumuman, mendaftar audisi, serta memainkan mini games DRAEVEN&apos;S tanpa kode ini.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link
            to="/pendaftaran"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#248057]/45 bg-[#1D6B48]/30 px-3 py-1.5 text-[11px] font-semibold text-[#5CD69C] transition hover:bg-[#1D6B48]/50"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Daftar Audisi
          </Link>
          <Link
            to="/magical-app?tab=games"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-semibold text-[#F1F5F3] transition hover:border-white/30"
          >
            <Gamepad2 className="h-3.5 w-3.5 text-[#5CD69C]" />
            Main Mini Games
          </Link>
        </div>
      </div>

      {!user ? (
        <div className="space-y-3 rounded-xl border border-[#248057]/30 bg-[#090F0C] p-5 text-center">
          <p className="text-xs text-[#C0CCC6]">
            Sudah punya <strong className="text-[#F1F5F3]">Kode Member dari Admin</strong>? Masuk terlebih dahulu dengan akun Google Anda untuk memverifikasi kode akses.
          </p>
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            disabled={authBusy}
            className="inline-flex items-center gap-2 rounded-xl bg-[#248057] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#226444] disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" />
            {authBusy ? 'Menghubungkan Google...' : 'Masuk dengan Google'}
          </button>
        </div>
      ) : !gateAvailable ? (
        <div className="rounded-xl border border-amber-500/35 bg-amber-950/20 p-5 text-xs leading-relaxed text-amber-200">
          <p className="font-semibold text-amber-100">
            Kode Akses Member Belum Diaktifkan
          </p>
          <p className="mt-1">
            Saat ini Admin DRAEVEN&apos;S sedang menutup sementara akses fitur member atau belum mengatur kode akses member di Admin Console.
          </p>
        </div>
      ) : (
        <form onSubmit={handleUnlock} className="space-y-4">
          <div className="flex items-center justify-between rounded-lg border border-white/10 bg-black/30 px-3.5 py-2 text-xs text-[#C0CCC6]">
            <span>Akun Google aktif: <strong className="text-[#F1F5F3]">{user.email}</strong></span>
            <CheckCircle2 className="h-4 w-4 text-[#5CD69C]" />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[#C0CCC6]">
                Nama / Call-Name Member
              </label>
              <input
                type="text"
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                maxLength={48}
                placeholder="Nama panggilan / Idol / Staff"
                required
                className="w-full rounded-xl border border-white/15 bg-black/45 px-3.5 py-2.5 text-xs text-[#F1F5F3] placeholder-[#6B7670] focus:border-[#5CD69C] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[#C0CCC6]">
                Kode Akses Member
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5CD69C]/70" />
                <input
                  type="password"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  maxLength={48}
                  placeholder="Masukkan kode dari Admin..."
                  required
                  className="w-full rounded-xl border border-white/15 bg-black/45 py-2.5 pl-9 pr-3.5 font-mono text-xs text-[#F1F5F3] placeholder-[#6B7670] focus:border-[#5CD69C] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {errorMsg && (
            <p className="rounded-lg border border-red-500/35 bg-red-950/30 px-3.5 py-2 text-xs text-red-200">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={busy || !codeInput.trim()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#248057] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#226444] disabled:opacity-50"
          >
            <KeyRound className="h-4 w-4" />
            {busy ? 'Memverifikasi Kode...' : `Buka Akses ${featureName}`}
          </button>
        </form>
      )}
    </div>
  );
}
