import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AudioLines,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardCopy,
  DoorOpen,
  Flame,
  IdCard,
  Loader2,
  LogIn,
  LogOut,
  MapPin,
  Megaphone,
  RefreshCw,
  Shield,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  UserPlus,
  Zap,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { SpiritEmblemSvg } from '../components/magical/games/SpiritEmblemSvg';
import { MYTH_SPIRITS } from '../data/magicalGamesData';
import { useFirebaseSession } from '../firebase/FirebaseContext';
import {
  addSecondaryAdmin,
  fetchMyRvnTakes,
  fetchSecondaryAdmins,
  removeSecondaryAdmin,
  type AdminUserRecord,
  type RvnVocalTakeRecord,
} from '../firebase/chronicleService';
import { usePageMeta } from '../hooks/usePageMeta';
import { useSound } from '../audio/SoundContext';

export function AccountPage() {
  usePageMeta(
    "AKUN & PASPOR WARGA — DRAEVEN'S ENTERTAINMENT",
    'Masuk dengan Google untuk menyinkronkan nama fantasi unik 1-of-1, Roh Pendamping, Elemen Kekuatan, Naga Penjaga, dan hasil Studio Vokal RVN di semua perangkat.'
  );

  const { playClick, playLock, playGateOpen } = useSound();
  const {
    user,
    isAdmin,
    isPrimaryAdmin,
    isJudge,
    authReady,
    authBusy,
    authError,
    signInWithGoogle,
    signOutUser,
    identity,
    claimedNameKey,
    spiritBond,
    powerProfile,
    dragonState,
    vocalSummary,
    myApplication,
    syncStatus,
    refreshCloudProfile,
  } = useFirebaseSession();

  const [recentTakes, setRecentTakes] = useState<RvnVocalTakeRecord[]>([]);
  const [copiedDossier, setCopiedDossier] = useState(false);

  // Secondary Admin Allowlist Management (Primary Admin Only)
  const [secondaryAdmins, setSecondaryAdmins] = useState<AdminUserRecord[]>([]);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminLabel, setNewAdminLabel] = useState('');
  const [adminAccessBusy, setAdminAccessBusy] = useState(false);
  const [adminAccessMsg, setAdminAccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!authReady || !user) {
      setRecentTakes([]);
      setSecondaryAdmins([]);
      return;
    }
    void fetchMyRvnTakes(user)
      .then(setRecentTakes)
      .catch(() => setRecentTakes([]));

    if (isPrimaryAdmin) {
      void fetchSecondaryAdmins()
        .then(setSecondaryAdmins)
        .catch(() => setSecondaryAdmins([]));
    }
  }, [authReady, user, isPrimaryAdmin]);

  const handleAddSecondaryAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isPrimaryAdmin || adminAccessBusy) return;
    setAdminAccessBusy(true);
    setAdminAccessMsg(null);
    try {
      const added = await addSecondaryAdmin(user, newAdminEmail, newAdminLabel);
      setSecondaryAdmins((prev) => [added, ...prev.filter((item) => item.email !== added.email)]);
      setNewAdminEmail('');
      setNewAdminLabel('');
      setAdminAccessMsg(`Akun ${added.email} resmi diberi akses Mode Admin.`);
    } catch (err) {
      setAdminAccessMsg(
        err instanceof Error ? err.message : 'Gagal menambahkan email admin tambahan.'
      );
    } finally {
      setAdminAccessBusy(false);
    }
  };

  const handleRemoveSecondaryAdmin = async (email: string) => {
    if (!isPrimaryAdmin || adminAccessBusy) return;
    setAdminAccessBusy(true);
    setAdminAccessMsg(null);
    try {
      await removeSecondaryAdmin(email);
      setSecondaryAdmins((prev) => prev.filter((item) => item.email !== email));
      setAdminAccessMsg(`Akses admin untuk ${email} telah dicabut.`);
    } catch {
      setAdminAccessMsg(`Gagal mencabut akses ${email}.`);
    } finally {
      setAdminAccessBusy(false);
    }
  };

  const activeSpirit = spiritBond ? MYTH_SPIRITS[spiritBond.spiritId] : null;
  const latestVocalRole =
    vocalSummary?.recommendedRole || recentTakes[0]?.recommendedRole || null;
  const latestVocalArchetype =
    vocalSummary?.vocalArchetype || recentTakes[0]?.vocalArchetype || null;

  const handleCopyAuditionDossier = async () => {
    playLock();
    const lines = [
      '=== PASPOR WARGA DRAEVEN’S ENTERTAINMENT ===',
      `Nama Fantasi : ${identity ? `${identity.callName} (${identity.citizenCode})` : 'Belum diungkap'}`,
      `Wangsa & Gelar : ${identity ? `${identity.houseName} · ${identity.identityTitle}` : '—'}`,
      `Wilayah Tinggal : ${identity ? `${identity.dominionName} (${identity.sectorCode})` : '—'}`,
      `Roh Pendamping : ${activeSpirit ? `${activeSpirit.name} (Lv ${spiritBond?.bondLevel ?? 1})` : 'Belum dipanggil'}`,
      `Elemen Kekuatan : ${powerProfile ? `${powerProfile.name} (${powerProfile.rankTitle})` : 'Belum dibangkitkan'}`,
      `Naga Penjaga : ${dragonState.name} (Lv ${dragonState.level} · ${dragonState.variant.toUpperCase()})`,
      `Resonansi RVN : ${latestVocalRole ? `${latestVocalRole} [${latestVocalArchetype}]` : 'Belum diuji'}`,
    ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedDossier(true);
      window.setTimeout(() => setCopiedDossier(false), 3000);
    } catch {
      // Fallback copy unavailable
    }
  };

  return (
    <Layout hideFooterKeepers>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
        {!authReady ? (
          <div className="flex items-center justify-center py-24 gap-3 text-xs font-mono tracking-[0.18em] text-[#8A9991]">
            <Loader2 className="h-5 w-5 animate-spin text-[#5CD69C]" />
            <span>MEMBUKA GERBANG AKUN DRAEVEN...</span>
          </div>
        ) : !user ? (
          /* LOGGED-OUT PORTAL VIEW */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <section className="lg:col-span-7 rounded-2xl border border-[#248057]/50 bg-gradient-to-b from-[#14251E]/55 via-[#101714] to-[#0F1613] p-6 sm:p-10 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <p className="inline-flex items-center gap-2 text-xs font-mono tracking-[0.22em] text-[#5CD69C]">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>GERBANG AKUN WARGA · SINGLE SIGN-ON</span>
                </p>

                <h1 className="font-serif text-4xl sm:text-5xl font-medium leading-[1.06] text-[#F1F5F3]">
                  Masuk untuk Menyegel Identitas &amp; Paspor Dimensimu
                </h1>

                <p className="max-w-xl text-sm sm:text-base leading-relaxed text-[#C0CCC6]/85">
                  Dengan satu kali masuk menggunakan Google, nama panggilan fantasi 1-of-1, lokasi
                  Dominion, ikatan Roh Mitologi, Elemen Kekuatan, Naga Penjaga, serta rekaman analisis
                  Vokal RVN akan tersimpan otomatis lintas perangkat.
                </p>

                {authError && (
                  <p className="rounded-xl border border-amber-500/40 bg-amber-950/40 px-4 py-3 text-xs text-amber-200">
                    {authError}
                  </p>
                )}

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => {
                      playGateOpen();
                      void signInWithGoogle();
                    }}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-xl border border-[#5CD69C]/75 bg-[#1D6B48] px-7 py-3 text-xs font-semibold tracking-[0.16em] text-[#F1F5F3] transition-colors hover:bg-[#248057] disabled:opacity-50"
                  >
                    {authBusy ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <LogIn className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>MASUK DENGAN GOOGLE</span>
                  </button>

                  <Link
                    to="/magical-app"
                    onClick={() => playClick()}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-5 py-3 text-xs font-medium tracking-[0.14em] text-[#C0CCC6] hover:border-[#248057] hover:text-[#F1F5F3]"
                  >
                    <span>JELAJAHI SEBAGAI TAMU</span>
                  </Link>
                </div>

                <p className="text-xs text-[#8A9991]">
                  Untuk pengelola agensi: login dengan Google menggunakan akun admin resmi untuk
                  mengaktifkan Mode Admin (Seleksi Audisi, Pengumuman, &amp; Status Anggota).
                </p>
              </div>

              {(identity || spiritBond || powerProfile) && (
                <div className="border-t border-[#C0CCC6]/12 pt-4 text-xs text-[#C0CCC6]/85">
                  <span className="font-mono text-[#5CD69C]">PROGRES LOKAL TERDETEKSI:</span>{' '}
                  {identity ? `Identitas ${identity.callName}` : 'Belum ada identitas'}
                  {activeSpirit ? ` · ${activeSpirit.name}` : ''}
                  {powerProfile ? ` · ${powerProfile.name}` : ''}. Login sekarang akan langsung
                  menyinkronkan semuanya ke akun Google kamu.
                </div>
              )}
            </section>

            <section className="lg:col-span-5 rounded-2xl border border-[#C0CCC6]/18 bg-[#141C19] p-6 sm:p-8 space-y-5">
              <p className="text-xs font-mono tracking-[0.18em] text-[#248057]">
                KEUNTUNGAN AKUN RESMI DRAEVEN
              </p>

              <ul className="space-y-4">
                {[
                  {
                    icon: Sparkles,
                    title: 'Segel Nama Fantasi 1-of-1 Abadi',
                    desc: 'Namamu dikunci di Buku Chronicle Global agar tidak mungkin dipakai member lain.',
                  },
                  {
                    icon: Shield,
                    title: 'Paspor 5 Pilar Lintas Perangkat',
                    desc: 'Buka di HP maupun laptop dengan Dominion, Roh, Kekuatan, dan Naga yang sama.',
                  },
                  {
                    icon: AudioLines,
                    title: 'Arsip Riwayat Audisi Vokal RVN',
                    desc: 'Simpan log hasil uji suara (Pitch Hz, Stabilitas, dan posisi ideal K-Pop).',
                  },
                  {
                    icon: ClipboardCopy,
                    title: 'Dossier Audisi Siap Kirim 1-Klik',
                    desc: 'Salin seluruh profil karakter & vokalamu untuk Form Pendaftaran atau WhatsApp Xevian.',
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <li
                      key={item.title}
                      className="flex items-start gap-3.5 border-b border-[#C0CCC6]/10 pb-4 last:border-b-0 last:pb-0"
                    >
                      <Icon className="mt-0.5 h-4 w-4 text-[#5CD69C] shrink-0" aria-hidden="true" />
                      <div>
                        <p className="text-sm font-medium text-[#F1F5F3]">{item.title}</p>
                        <p className="mt-1 text-xs leading-relaxed text-[#8A9991]">{item.desc}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>
        ) : (
          /* LOGGED-IN CITIZEN PASSPORT DASHBOARD */
          <div className="space-y-6">
            {/* Account Header Strip */}
            <section className="rounded-2xl border border-[#248057]/55 bg-[#101714] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="flex items-center gap-4 min-w-0">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Foto Profil Google'}
                    className="h-14 w-14 rounded-full border border-[#5CD69C]/60 object-cover shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#5CD69C]/60 bg-[#14251E] font-serif text-2xl text-[#F1F5F3] shrink-0">
                    {(user.displayName || user.email || 'D').charAt(0).toUpperCase()}
                  </div>
                )}

                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tracking-[0.14em] text-[#5CD69C]">
                    <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>AKUN WARGA TERHUBUNG</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#C0CCC6]">
                      {syncStatus === 'syncing'
                        ? 'MENYINKRONKAN...'
                        : syncStatus === 'error'
                        ? 'SINKRON TERJEDA'
                        : 'TERSIMPAN DI CLOUD'}
                    </span>
                  </div>
                  <h1 className="truncate font-serif text-2xl sm:text-3xl text-[#F1F5F3]">
                    {identity ? identity.callName : user.displayName || 'Penjelajah DRAEVEN'}
                  </h1>
                  <p className="truncate font-mono text-xs text-[#8A9991]">
                    {user.email}
                    {identity ? ` · ${identity.citizenCode}` : ''}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleCopyAuditionDossier()}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#5CD69C]/70 bg-[#1D6B48] px-4 py-2 text-xs font-medium tracking-[0.12em] text-[#F1F5F3] hover:bg-[#248057]"
                >
                  {copiedDossier ? (
                    <Check className="h-4 w-4 text-[#5CD69C]" aria-hidden="true" />
                  ) : (
                    <ClipboardCopy className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{copiedDossier ? 'DOSSIER DISALIN!' : 'SALIN DOSSIER AUDISI'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    void refreshCloudProfile();
                  }}
                  title="Sinkronkan ulang dari server"
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-3.5 py-2 text-xs font-mono text-[#C0CCC6] hover:border-[#248057] hover:text-[#F1F5F3]"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${syncStatus === 'syncing' ? 'animate-spin text-[#5CD69C]' : ''}`}
                    aria-hidden="true"
                  />
                  <span>SINKRON</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    void signOutUser();
                  }}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#C0CCC6]/20 bg-[#0F1613] px-3.5 py-2 text-xs font-mono text-[#8A9991] hover:border-amber-500/45 hover:text-amber-200"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>KELUAR</span>
                </button>
              </div>
            </section>

            {/* Live Audition Status Strip */}
            <section className="rounded-2xl border border-[#C0CCC6]/18 bg-[#141C19] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-mono tracking-[0.16em] text-[#5CD69C]">
                  STATUS PENDAFTARAN AUDISI DRAEVEN’S
                </p>
                {myApplication ? (
                  <>
                    <p className="text-sm font-medium text-[#F1F5F3]">
                      BERKAS TERCATAT · SEGEL HASIL SELEKSI TERSEDIA
                      <span className="font-mono text-xs text-[#8A9991]">
                        {' '}
                        · Jalur {myApplication.pathway === 'staff' ? 'Staff' : 'Trainee'}
                      </span>
                    </p>
                    <p className="text-xs text-[#C0CCC6]/85">
                      Buka halaman Pendaftaran dan ketuk tombol &ldquo;Lihat Status Seleksi&rdquo;
                      untuk membuka segel hasil keputusan serta mengakses link Grup Base DRAEVEN’S.
                    </p>
                  </>
                ) : (
                  <p className="text-xs text-[#C0CCC6]/85">
                    Kamu belum mengirim formulir pendaftaran Trainee atau Staff di website.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Link
                  to="/pendaftaran"
                  onClick={() => playClick()}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#248057] bg-[#1D6B48] px-4 py-2 text-xs font-medium text-[#F1F5F3] hover:bg-[#248057] whitespace-nowrap shrink-0"
                >
                  <DoorOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {myApplication ? 'Lihat Status Seleksi' : 'Daftar Audisi Sekarang'}
                  </span>
                </Link>
                <Link
                  to="/pendaftaran?tab=judges"
                  onClick={() => playClick()}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-4 py-2 text-xs font-mono text-[#F1F5F3] hover:border-[#248057] whitespace-nowrap shrink-0"
                >
                  <Award className="h-3.5 w-3.5 text-[#5CD69C]" aria-hidden="true" />
                  <span>{isJudge ? 'Panel Mode Judges (Aktif)' : 'Masuk Mode Judges'}</span>
                </Link>
                {isAdmin && (
                  <Link
                    to="/pendaftaran?tab=admin"
                    onClick={() => playClick()}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#5CD69C]/45 bg-[#0F1613] px-4 py-2 text-xs font-mono text-[#5CD69C] hover:border-[#5CD69C] whitespace-nowrap shrink-0"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Konsol Seleksi Admin</span>
                  </Link>
                )}
              </div>
            </section>

            {/* Dedicated Mode Admin Hub (only for admin) */}
            {isAdmin && (
              <section className="rounded-2xl border border-[#5CD69C]/45 bg-[#101714] p-5 sm:p-6 space-y-5">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="inline-flex items-center gap-2 text-xs font-mono tracking-[0.16em] text-[#5CD69C]">
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {isPrimaryAdmin ? 'MODE ADMIN UTAMA AKTIF' : 'MODE ADMIN TAMBAHAN AKTIF'}
                      </span>
                    </p>
                    <p className="text-xs text-[#C0CCC6]">
                      Akses langsung panel seleksi pendaftar, papan pengumuman resmi, atau daftar
                      anggota DRAEVEN’S.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Link
                      to="/pendaftaran?tab=admin"
                      onClick={() => playClick()}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#5CD69C]/65 bg-[#1D6B48] px-4 py-2 text-xs font-medium text-[#F1F5F3] hover:bg-[#248057] whitespace-nowrap shrink-0"
                    >
                      <DoorOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Seleksi Pendaftar</span>
                    </Link>
                    <Link
                      to="/pengumuman"
                      onClick={() => playClick()}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-4 py-2 text-xs font-medium text-[#F1F5F3] hover:border-[#248057] whitespace-nowrap shrink-0"
                    >
                      <Megaphone className="h-3.5 w-3.5 text-[#5CD69C]" aria-hidden="true" />
                      <span>Kelola Pengumuman</span>
                    </Link>
                    <Link
                      to="/magical-app?tab=chronicle"
                      onClick={() => playClick()}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-4 py-2 text-xs font-medium text-[#F1F5F3] hover:border-[#248057] whitespace-nowrap shrink-0"
                    >
                      <BookOpen className="h-3.5 w-3.5 text-[#5CD69C]" aria-hidden="true" />
                      <span>Kelola Anggota</span>
                    </Link>
                  </div>
                </div>

                {isPrimaryAdmin && (
                  <div className="border-t border-[#C0CCC6]/12 pt-4 space-y-3">
                    <div className="space-y-0.5">
                      <p className="text-[11px] font-mono tracking-[0.14em] text-[#5CD69C]">
                        AKSES AKUN GOOGLE ADMIN TAMBAHAN (OPSIONAL)
                      </p>
                      <p className="text-xs text-[#8A9991]">
                        Ingin memakai akun Google lain untuk Mode Admin? Masukkan emailnya di sini.
                      </p>
                    </div>

                    <form
                      onSubmit={(e) => void handleAddSecondaryAdmin(e)}
                      className="flex flex-col sm:flex-row gap-2.5"
                    >
                      <input
                        type="email"
                        required
                        maxLength={120}
                        value={newAdminEmail}
                        onChange={(e) => setNewAdminEmail(e.target.value)}
                        placeholder="Email Google akun lain (mis. nama@gmail.com)"
                        className="min-w-0 flex-1 rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-3.5 py-2 text-xs text-[#F1F5F3] placeholder:text-[#8A9991] focus:border-[#248057] focus:outline-none"
                      />
                      <input
                        type="text"
                        maxLength={48}
                        value={newAdminLabel}
                        onChange={(e) => setNewAdminLabel(e.target.value)}
                        placeholder="Label (mis. Akun HP)"
                        className="w-full sm:w-44 rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-3.5 py-2 text-xs text-[#F1F5F3] placeholder:text-[#8A9991] focus:border-[#248057] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={adminAccessBusy}
                        className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-[#248057] bg-[#1D6B48] px-4 py-2 text-xs font-medium text-[#F1F5F3] hover:bg-[#248057] disabled:opacity-50 whitespace-nowrap shrink-0"
                      >
                        <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Beri Akses Admin</span>
                      </button>
                    </form>

                    {adminAccessMsg && (
                      <p className="text-xs text-[#5CD69C]">{adminAccessMsg}</p>
                    )}

                    {secondaryAdmins.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {secondaryAdmins.map((adm) => (
                          <div
                            key={adm.email}
                            className="inline-flex items-center gap-2 rounded-lg border border-[#C0CCC6]/20 bg-[#0F1613] px-3 py-1.5 text-xs"
                          >
                            <span className="font-mono text-[#F1F5F3]">{adm.email}</span>
                            <span className="text-[#8A9991]">({adm.label})</span>
                            <button
                              type="button"
                              disabled={adminAccessBusy}
                              onClick={() => void handleRemoveSecondaryAdmin(adm.email)}
                              title="Cabut akses admin"
                              className="text-[#8A9991] hover:text-rose-300"
                            >
                              <Trash2 className="h-3 w-3" aria-hidden="true" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </section>
            )}

            {/* 5-Pillar Passport Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {/* Pillar 1: Identity & Dominion */}
              <article className="lg:col-span-2 rounded-2xl border border-[#C0CCC6]/18 bg-[#141C19] p-6 flex flex-col justify-between space-y-5">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C0CCC6]/12 pb-3">
                    <span className="inline-flex items-center gap-1.5 text-xs font-mono tracking-[0.16em] text-[#5CD69C]">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>PILAR 01 · IDENTITAS FANTASI 1-OF-1</span>
                    </span>
                    {identity && claimedNameKey === identity.nameKey ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#5CD69C]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        TERSEGEL DI CHRONICLE
                      </span>
                    ) : null}
                  </div>

                  {identity ? (
                    <div className="space-y-3">
                      <div>
                        <p className="font-mono text-[11px] tracking-[0.14em] text-[#8A9991]">
                          WANGSA {identity.houseName.toUpperCase()} · {identity.dominionName}
                        </p>
                        <h2 className="mt-1 font-serif text-3xl sm:text-4xl text-[#F1F5F3]">
                          {identity.callName}
                        </h2>
                        <p className="font-serif italic text-base text-[#5CD69C]">
                          {identity.identityTitle}
                        </p>
                      </div>
                      <p className="text-xs leading-relaxed text-[#C0CCC6]/85">
                        {identity.nameMeaning}
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 border-t border-[#C0CCC6]/10 pt-3 text-xs">
                        <div>
                          <span className="block font-mono text-[10px] text-[#8A9991]">KODE WARGA</span>
                          <span className="font-mono text-[#F1F5F3]">{identity.citizenCode}</span>
                        </div>
                        <div>
                          <span className="block font-mono text-[10px] text-[#8A9991]">SEKTOR PETA</span>
                          <span className="font-mono text-[#5CD69C]">{identity.sectorCode}</span>
                        </div>
                        <div className="col-span-2 sm:col-span-1">
                          <span className="block font-mono text-[10px] text-[#8A9991]">RESONANCE</span>
                          <span className="text-[#F1F5F3]">{identity.resonanceElement}</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="py-4 text-sm text-[#C0CCC6]/80">
                      Identitas fantasi 1-of-1 milikmu belum ditetapkan. Ikuti Kuis Identitas untuk
                      mendapatkan nama unik beserta koordinat Dominion permanen.
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2.5 border-t border-[#C0CCC6]/10 pt-4">
                  <Link
                    to="/magical-app?tab=quiz"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#248057] bg-[#1D6B48] px-4 py-2 text-xs font-medium text-[#F1F5F3] hover:bg-[#248057]"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{identity ? 'KELOLA IDENTITAS' : 'MULAI KUIS IDENTITAS'}</span>
                  </Link>
                  <Link
                    to="/magical-app?tab=card"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-4 py-2 text-xs text-[#F1F5F3] hover:border-[#248057]"
                  >
                    <IdCard className="h-3.5 w-3.5 text-[#5CD69C]" />
                    <span>KARTU ANGGOTA</span>
                  </Link>
                  <Link
                    to="/magical-app?tab=map"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-4 py-2 text-xs text-[#F1F5F3] hover:border-[#248057]"
                  >
                    <MapPin className="h-3.5 w-3.5 text-[#5CD69C]" />
                    <span>PETA KOORDINAT</span>
                  </Link>
                  <Link
                    to="/magical-app?tab=chronicle"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-4 py-2 text-xs text-[#F1F5F3] hover:border-[#248057]"
                  >
                    <BookOpen className="h-3.5 w-3.5 text-[#5CD69C]" />
                    <span>CHRONICLE</span>
                  </Link>
                </div>
              </article>

              {/* Pillar 2: Spirit Companion */}
              <article className="rounded-2xl border border-[#C0CCC6]/18 bg-[#141C19] p-6 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-[#C0CCC6]/12 pb-3 text-xs font-mono text-[#5CD69C]">
                    <span>PILAR 02 · ROH PENDAMPING</span>
                    {spiritBond && <span>LV {spiritBond.bondLevel}</span>}
                  </div>

                  {activeSpirit ? (
                    <div className="flex flex-col items-center text-center space-y-2">
                      <div className="-my-3 scale-75">
                        <SpiritEmblemSvg
                          spiritId={activeSpirit.id}
                          accentColor={activeSpirit.accentColor}
                        />
                      </div>
                      <h3 className="font-serif text-2xl text-[#F1F5F3]">{activeSpirit.name}</h3>
                      <p className="text-xs font-mono text-[#5CD69C]">{activeSpirit.element}</p>
                      <p className="text-xs text-[#8A9991]">{activeSpirit.vocalTrait}</p>
                    </div>
                  ) : (
                    <p className="py-6 text-xs leading-relaxed text-[#8A9991]">
                      Belum ada hewan mitologi yang terikat dengan jiwamu.
                    </p>
                  )}
                </div>

                <Link
                  to={activeSpirit ? '/magical-app?tab=spirit-bond' : '/magical-app?tab=spirit-quiz'}
                  className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-4 py-2 text-xs font-medium text-[#F1F5F3] hover:border-[#248057]"
                >
                  {activeSpirit ? 'INTERAKSI DENGAN ROH' : 'PANGGIL ROH PENDAMPING'}
                </Link>
              </article>

              {/* Pillar 3: Power Profile */}
              <article className="rounded-2xl border border-[#C0CCC6]/18 bg-[#141C19] p-6 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 border-b border-[#C0CCC6]/12 pb-3 text-xs font-mono text-[#5CD69C]">
                    <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>PILAR 03 · ELEMEN KEKUATAN</span>
                  </div>

                  {powerProfile ? (
                    <div className="space-y-3">
                      <div>
                        <p
                          className="font-mono text-[11px] tracking-[0.14em]"
                          style={{ color: powerProfile.accentColor }}
                        >
                          {powerProfile.name}
                        </p>
                        <h3 className="font-serif text-2xl text-[#F1F5F3]">
                          {powerProfile.rankTitle}
                        </h3>
                      </div>

                      <div className="space-y-2 text-[11px] font-mono">
                        {[
                          { label: 'Daya Ledak', val: powerProfile.metrics.power },
                          { label: 'Kendali Teknik', val: powerProfile.metrics.control },
                          { label: 'Harmoni', val: powerProfile.metrics.harmony },
                        ].map((m) => (
                          <div key={m.label} className="space-y-1">
                            <div className="flex justify-between text-[#C0CCC6]">
                              <span>{m.label}</span>
                              <span>{m.val}</span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0F1613]">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${m.val}%`,
                                  backgroundColor: powerProfile.accentColor,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="py-6 text-xs leading-relaxed text-[#8A9991]">
                      Ikuti tantangan 3 babak untuk membangkitkan tipe kekuatanmu.
                    </p>
                  )}
                </div>

                <Link
                  to="/magical-app?tab=power-trial"
                  className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-4 py-2 text-xs font-medium text-[#F1F5F3] hover:border-[#248057]"
                >
                  {powerProfile ? 'UJI ULANG KEKUATAN' : 'BANGKITKAN KEKUATAN'}
                </Link>
              </article>

              {/* Pillar 4: Dragon Guardian */}
              <article className="rounded-2xl border border-[#C0CCC6]/18 bg-[#141C19] p-6 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-[#C0CCC6]/12 pb-3 text-xs font-mono text-[#5CD69C]">
                    <span className="inline-flex items-center gap-1.5">
                      <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>PILAR 04 · NAGA PENJAGA</span>
                    </span>
                    <span>LV {dragonState.level}</span>
                  </div>

                  <div>
                    <h3 className="font-serif text-2xl text-[#F1F5F3]">{dragonState.name}</h3>
                    <p className="font-mono text-[11px] uppercase text-[#8A9991]">
                      VARIAN {dragonState.variant} · SIKLUS #{dragonState.cycles}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs font-mono">
                    <div className="rounded-lg bg-[#0F1613] p-2.5">
                      <span className="block text-[10px] text-[#8A9991]">RESONANCE API</span>
                      <span className="text-[#5CD69C]">{dragonState.resonance}/100</span>
                    </div>
                    <div className="rounded-lg bg-[#0F1613] p-2.5">
                      <span className="block text-[10px] text-[#8A9991]">IKATAN JIWA</span>
                      <span className="text-[#F1F5F3]">{dragonState.affection}/100</span>
                    </div>
                  </div>
                </div>

                <Link
                  to="/magical-app?tab=dragon-care"
                  className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-4 py-2 text-xs font-medium text-[#F1F5F3] hover:border-[#248057]"
                >
                  RAWAT &amp; LATIH NAGA
                </Link>
              </article>

              {/* Pillar 5: RVN Vocal Studio */}
              <article className="rounded-2xl border border-[#C0CCC6]/18 bg-[#141C19] p-6 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-[#C0CCC6]/12 pb-3 text-xs font-mono text-[#5CD69C]">
                    <span className="inline-flex items-center gap-1.5">
                      <AudioLines className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>PILAR 05 · VOKAL RVN</span>
                    </span>
                    <span>{recentTakes.length} LOG</span>
                  </div>

                  {latestVocalRole ? (
                    <div className="space-y-2">
                      <h3 className="font-serif text-2xl text-[#F1F5F3]">{latestVocalArchetype}</h3>
                      <p className="font-mono text-xs text-[#5CD69C]">{latestVocalRole}</p>
                      {recentTakes.length > 0 && (
                        <p className="text-xs text-[#8A9991]">
                          Take terbaru: {recentTakes[0].takeLabel} ({recentTakes[0].medianPitchHz} Hz ·{' '}
                          {recentTakes[0].stabilityScore}% stabilitas)
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="py-4 text-xs leading-relaxed text-[#8A9991]">
                      Belum ada hasil uji vokal RVN. Rekam atau unggah klip suara untuk memetakan
                      posisi K-Pop idealmu.
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <Link
                    to="/magical-app?tab=vocal-studio"
                    className="flex-1 inline-flex min-h-[40px] items-center justify-center rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-3 py-2 text-xs font-medium text-[#F1F5F3] hover:border-[#248057]"
                  >
                    STUDIO VOKAL RVN
                  </Link>
                  <Link
                    to="/pendaftaran"
                    className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#248057] bg-[#1D6B48] px-3 py-2 text-xs font-medium text-[#F1F5F3] hover:bg-[#248057]"
                  >
                    <DoorOpen className="h-3.5 w-3.5" />
                    <span>AUDISI</span>
                  </Link>
                </div>
              </article>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
