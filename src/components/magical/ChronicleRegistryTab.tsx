import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import {
  DOMINION_MAP_REGIONS,
  type DominionSlug,
  type TraineeIdentity,
} from '../../data/magicalAppData';
import { useSound } from '../../audio/SoundContext';
import { useFirebaseSession } from '../../firebase/FirebaseContext';
import {
  checkFantasyNameAvailability,
  claimIdentityInGlobalChronicle,
  fetchAllChronicleForAdmin,
  fetchPublicChronicle,
  releaseChronicleClaim,
  toggleChronicleVisibility,
  updateChronicleMemberRoleAndStatus,
  type MemberRole,
  type MemberStatus,
  type PublicChronicleEntry,
} from '../../firebase/chronicleService';

interface ChronicleRegistryTabProps {
  identity: TraineeIdentity | null;
  onIdentityUpdated: (next: TraineeIdentity) => void;
  onGoToQuiz: () => void;
}

type RoleFilter = 'all' | MemberRole | 'inactive';

const MEMBER_ROLE_LABELS: Record<MemberRole, string> = {
  idol: 'IDOL · THE AWAKENED',
  staff: 'STAFF · THE COVENANT',
  petinggi: 'PETINGGI · THE SOVEREIGN',
  trainee: 'TRAINEE · THE DISCOVERED',
  audition: 'TAHAP AUDISI',
};

const MEMBER_STATUS_LABELS: Record<MemberStatus, { label: string; colorClass: string }> = {
  active: { label: 'AKTIF', colorClass: 'text-[#6EE7B7]' },
  audition: { label: 'AUDISI', colorClass: 'text-amber-300' },
  inactive: { label: 'NONAKTIF', colorClass: 'text-rose-300' },
};

export function ChronicleRegistryTab({
  identity,
  onIdentityUpdated,
  onGoToQuiz,
}: ChronicleRegistryTabProps) {
  const { playClick, playLock } = useSound();
  const {
    user,
    isAdmin,
    authBusy,
    signInWithGoogle,
    signOutUser,
    claimedNameKey,
    setClaimedNameKey,
  } = useFirebaseSession();

  const [entries, setEntries] = useState<PublicChronicleEntry[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [filterDominion, setFilterDominion] = useState<'all' | DominionSlug>('all');
  const [filterRole, setFilterRole] = useState<RoleFilter>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const [checkInput, setCheckInput] = useState('');
  const [checkingName, setCheckingName] = useState(false);
  const [availabilityMsg, setAvailabilityMsg] = useState<{
    available: boolean;
    text: string;
  } | null>(null);

  const [busyAction, setBusyAction] = useState(false);
  const [busyEntryKey, setBusyEntryKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadChronicle = useCallback(async () => {
    setLoadingList(true);
    try {
      const list = isAdmin
        ? await fetchAllChronicleForAdmin(80)
        : await fetchPublicChronicle(60);
      setEntries(list);
    } catch {
      setEntries([]);
    } finally {
      setLoadingList(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    void loadChronicle();
  }, [loadChronicle]);

  const roleCounts = useMemo(() => {
    const counts: Record<RoleFilter, number> = {
      all: entries.length,
      idol: 0,
      trainee: 0,
      staff: 0,
      petinggi: 0,
      audition: 0,
      inactive: 0,
    };
    for (const item of entries) {
      if (item.memberStatus === 'inactive') {
        counts.inactive += 1;
      } else {
        counts[item.memberRole] = (counts[item.memberRole] || 0) + 1;
      }
    }
    return counts;
  }, [entries]);

  const filteredEntries = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return entries.filter((entry) => {
      if (filterDominion !== 'all' && entry.dominionSlug !== filterDominion) return false;
      if (filterRole === 'inactive') {
        if (entry.memberStatus !== 'inactive') return false;
      } else if (filterRole !== 'all') {
        if (entry.memberStatus === 'inactive') return false;
        if (entry.memberRole !== filterRole) return false;
      }
      if (!q) return true;
      return (
        entry.callName.toLowerCase().includes(q) ||
        entry.houseName.toLowerCase().includes(q) ||
        entry.citizenCode.toLowerCase().includes(q) ||
        entry.identityTitle.toLowerCase().includes(q) ||
        entry.dominionName.toLowerCase().includes(q) ||
        MEMBER_ROLE_LABELS[entry.memberRole].toLowerCase().includes(q)
      );
    });
  }, [entries, filterDominion, filterRole, searchTerm]);

  const handleCheckName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkInput.trim() || checkingName) return;
    playClick();
    setCheckingName(true);
    try {
      const res = await checkFantasyNameAvailability(checkInput);
      if (!res.valid) {
        setAvailabilityMsg({
          available: false,
          text: 'Masukkan minimal 4 huruf alfabet untuk memeriksa ketersediaan nama fantasi.',
        });
      } else if (res.available) {
        setAvailabilityMsg({
          available: true,
          text: `"${checkInput.trim()}" (ID: ${res.nameKey}) BELUM TERPAKAI dan tersedia secara global.`,
        });
      } else {
        setAvailabilityMsg({
          available: false,
          text: `"${res.claimedEntry?.callName || checkInput.trim()}" sudah disegel oleh warga ${res.claimedEntry?.citizenCode ?? ''} (${res.claimedEntry?.dominionName ?? ''}).`,
        });
      }
    } catch {
      setAvailabilityMsg({
        available: false,
        text: 'Tidak dapat terhubung ke server Chronicle saat ini.',
      });
    } finally {
      setCheckingName(false);
    }
  };

  const handleSealCurrentIdentity = async () => {
    if (!identity || busyAction) return;
    playLock();
    setBusyAction(true);
    setFeedback(null);
    try {
      const activeUser = user ?? (await signInWithGoogle());
      if (!activeUser) return;
      const claimed = await claimIdentityInGlobalChronicle(activeUser, identity, true);
      onIdentityUpdated(claimed);
      setClaimedNameKey(claimed.nameKey);
      setFeedback(`Identitas "${claimed.callName}" resmi tersegel di Buku Chronicle & Daftar Anggota.`);
      await loadChronicle();
    } catch {
      setFeedback('Gagal menyegel nama ke Chronicle Global.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleToggleVisibility = async (entry: PublicChronicleEntry) => {
    if (busyAction) return;
    playClick();
    setBusyAction(true);
    try {
      await toggleChronicleVisibility(entry.nameKey, !entry.isPublicChronicle);
      await loadChronicle();
    } finally {
      setBusyAction(false);
    }
  };

  const handleReleaseClaim = async (nameKey: string) => {
    if (!user || busyAction) return;
    playClick();
    setBusyAction(true);
    try {
      await releaseChronicleClaim(user, nameKey);
      setClaimedNameKey(null);
      setFeedback('Klaim nama lama berhasil dilepas. Kamu dapat meracik nama baru di Kuis Identitas.');
      await loadChronicle();
    } finally {
      setBusyAction(false);
    }
  };

  const handleAdminUpdateMember = async (
    entry: PublicChronicleEntry,
    nextRole: MemberRole,
    nextStatus: MemberStatus
  ) => {
    if (!isAdmin || busyEntryKey) return;
    playLock();
    setBusyEntryKey(entry.nameKey);
    setFeedback(null);
    try {
      const showPublic = nextStatus !== 'inactive';
      await updateChronicleMemberRoleAndStatus(entry.nameKey, nextRole, nextStatus, showPublic);
      setFeedback(
        `Status "${entry.callName}" diubah menjadi ${MEMBER_ROLE_LABELS[nextRole]} (${MEMBER_STATUS_LABELS[nextStatus].label}).`
      );
      await loadChronicle();
    } catch {
      setFeedback(`Gagal memperbarui status anggota ${entry.callName}.`);
    } finally {
      setBusyEntryKey(null);
    }
  };

  const currentUserEntry = entries.find(
    (e) => (user && e.ownerId === user.uid) || (claimedNameKey && e.nameKey === claimedNameKey)
  );

  return (
    <div className="space-y-6">
      {/* Top Action & Global Availability Checker */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 rounded-2xl border border-[#2A7A53]/50 bg-[#0B120E] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#BFC8C1]/12 pb-3">
            <div className="inline-flex items-center gap-2 text-xs font-mono tracking-[0.16em] text-[#6EE7B7]">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>BUKU CHRONICLE &amp; DAFTAR ANGGOTA DRAEVEN’S</span>
            </div>
            {user && (
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#7E8982] hover:text-[#E7ECE8]"
              >
                <LogOut className="h-3 w-3" />
                <span>Keluar Akun</span>
              </button>
            )}
          </div>

          {identity ? (
            <div className="space-y-3">
              <p className="text-xs text-[#BFC8C1]/85">
                Buku Chronicle sekaligus mencatat seluruh warga dan anggota resmi DRAEVEN’S (Idol,
                Trainee, Staff, Petinggi, serta kandidat Tahap Audisi) dengan{' '}
                <span className="text-[#E7ECE8]">1 warga = 1 nama fantasi unik</span>.
              </p>

              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#BFC8C1]/16 bg-[#080B09] p-4">
                <div>
                  <p className="font-mono text-[10px] tracking-[0.14em] text-[#6EE7B7]">
                    IDENTITAS AKTIF KAMU · {identity.citizenCode}
                  </p>
                  <p className="mt-0.5 font-serif text-2xl text-[#E7ECE8]">{identity.callName}</p>
                  <p className="text-xs text-[#7E8982]">{identity.nameMeaning}</p>
                </div>

                {claimedNameKey === identity.nameKey ? (
                  <div className="flex items-center gap-2 text-xs font-mono text-[#6EE7B7]">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>TERSEGEL GLOBAL</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={busyAction || authBusy}
                    onClick={() => void handleSealCurrentIdentity()}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#6EE7B7]/65 bg-[#1D563A] px-4 py-2 text-xs font-medium tracking-[0.12em] text-[#E7ECE8] hover:bg-[#2A7A53] disabled:opacity-50"
                  >
                    {busyAction || authBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ShieldCheck className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {user ? 'Segel Nama ke Chronicle' : 'Masuk Google & Segel Nama'}
                    </span>
                  </button>
                )}
              </div>

              {currentUserEntry && (
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => void handleToggleVisibility(currentUserEntry)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#BFC8C1]/20 bg-[#080B09] px-3 py-1.5 text-[#BFC8C1] hover:border-[#2A7A53] hover:text-[#E7ECE8]"
                    >
                      {currentUserEntry.isPublicChronicle ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          <span>Sembunyikan dari Daftar Publik</span>
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5 text-[#6EE7B7]" />
                          <span>Tampilkan di Chronicle Publik</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => void handleReleaseClaim(currentUserEntry.nameKey)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-transparent px-3 py-1.5 text-[#7E8982] hover:text-amber-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Lepas Klaim Nama</span>
                    </button>
                  </div>

                  <span className="font-mono text-[11px] text-[#BFC8C1]">
                    Peran: <strong className="text-[#6EE7B7]">{MEMBER_ROLE_LABELS[currentUserEntry.memberRole]}</strong>
                  </span>
                </div>
              )}

              {feedback && <p className="text-xs text-[#6EE7B7]">{feedback}</p>}
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-2">
              <p className="text-xs leading-relaxed text-[#BFC8C1]/85">
                Selesaikan Kuis Identitas terlebih dahulu untuk meracik nama fantasi 1-of-1 milikmu
                dan mencatatnya di Buku Chronicle &amp; Daftar Anggota DRAEVEN’S.
              </p>
              <button
                type="button"
                onClick={() => {
                  playClick();
                  onGoToQuiz();
                }}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#2A7A53] bg-[#1D563A] px-4 py-2 text-xs font-medium tracking-[0.12em] text-[#E7ECE8] hover:bg-[#2A7A53] whitespace-nowrap shrink-0"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Buka Kuis Identitas</span>
              </button>
            </div>
          )}
        </div>

        {/* Real-Time Global Name Availability Checker */}
        <form
          onSubmit={(e) => void handleCheckName(e)}
          className="lg:col-span-5 rounded-2xl border border-[#BFC8C1]/18 bg-[#0D1310] p-5 sm:p-6 space-y-3"
        >
          <div className="flex items-center gap-2 text-xs font-mono tracking-[0.16em] text-[#2A7A53]">
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span>CEK KETERSEDIAAN NAMA GLOBAL</span>
          </div>
          <p className="text-xs leading-relaxed text-[#BFC8C1]/80">
            Pastikan kombinasi nama fantasi (mis. <span className="font-mono text-[#E7ECE8]">Valenora Veyr</span>)
            belum terdaftar atas nama member lain di dimensi DRAEVEN.
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              maxLength={64}
              value={checkInput}
              onChange={(e) => setCheckInput(e.target.value)}
              placeholder="Ketik nama fantasi..."
              className="min-w-0 flex-1 rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-3.5 py-2.5 text-xs text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
            />
            <button
              type="submit"
              disabled={checkingName}
              className="rounded-xl border border-[#2A7A53] bg-[#1D563A] px-4 py-2 text-xs font-medium tracking-wider text-[#E7ECE8] hover:bg-[#2A7A53] shrink-0"
            >
              {checkingName ? 'CEK...' : 'PERIKSA'}
            </button>
          </div>
          {availabilityMsg && (
            <p
              className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                availabilityMsg.available
                  ? 'border-[#2A7A53]/50 bg-[#10251B]/60 text-[#6EE7B7]'
                  : 'border-amber-500/40 bg-amber-950/35 text-amber-200'
              }`}
            >
              {availabilityMsg.text}
            </p>
          )}
        </form>
      </div>

      {/* Admin Quick Directory Notice */}
      {isAdmin && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#6EE7B7]/35 bg-[#0B120E] px-5 py-3.5 text-xs">
          <div className="flex items-center gap-2 text-[#6EE7B7]">
            <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Mode Pengelola Aktif: Kamu dapat langsung mengubah peran (Idol, Trainee, Staff,
              Petinggi, Audisi) serta mengaktifkan atau menonaktifkan anggota langsung dari daftar
              di bawah.
            </span>
          </div>
          <Link
            to="/pendaftaran"
            onClick={() => playClick()}
            className="text-xs font-mono text-[#E7ECE8] hover:text-[#6EE7B7] whitespace-nowrap shrink-0"
          >
            Buka Seleksi Pendaftar →
          </Link>
        </div>
      )}

      {/* Official Member Directory Filter & Search */}
      <div className="rounded-2xl border border-[#BFC8C1]/18 bg-[#0D1310] p-5 sm:p-6 space-y-5">
        {/* Row 1: Role / Tier Directory Filter */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#BFC8C1]/12 pb-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: `Semua (${roleCounts.all})` },
                { id: 'idol', label: `Idol (${roleCounts.idol})` },
                { id: 'petinggi', label: `Petinggi (${roleCounts.petinggi})` },
                { id: 'staff', label: `Staff (${roleCounts.staff})` },
                { id: 'trainee', label: `Trainee (${roleCounts.trainee})` },
                { id: 'audition', label: `Audisi (${roleCounts.audition})` },
                ...(isAdmin
                  ? [{ id: 'inactive' as const, label: `Nonaktif (${roleCounts.inactive})` }]
                  : []),
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  playClick();
                  setFilterRole(tab.id);
                }}
                className={`rounded-lg border px-3 py-1.5 text-[11px] font-mono tabular-nums transition-colors whitespace-nowrap shrink-0 ${
                  filterRole === tab.id
                    ? 'border-[#6EE7B7]/65 bg-[#1D563A] text-[#E7ECE8]'
                    : 'border-[#BFC8C1]/15 bg-[#080B09] text-[#BFC8C1]/80 hover:text-[#E7ECE8]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari nama, peran, atau kode DRV..."
            aria-label="Cari di Daftar Anggota Chronicle"
            className="w-full lg:w-64 rounded-xl border border-[#BFC8C1]/20 bg-[#080B09] px-3.5 py-2 text-xs text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
          />
        </div>

        {/* Row 2: Dominion Filter */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              playClick();
              setFilterDominion('all');
            }}
            className={`rounded-lg border px-2.5 py-1 text-[11px] font-mono transition-colors ${
              filterDominion === 'all'
                ? 'border-[#2A7A53] bg-[#10251B] text-[#E7ECE8]'
                : 'border-[#BFC8C1]/12 bg-[#080B09] text-[#7E8982] hover:text-[#E7ECE8]'
            }`}
          >
            Semua Wilayah
          </button>
          {Object.values(DOMINION_MAP_REGIONS).map((reg) => (
            <button
              key={reg.slug}
              type="button"
              onClick={() => {
                playClick();
                setFilterDominion(reg.slug);
              }}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-mono transition-colors ${
                filterDominion === reg.slug
                  ? 'border-[#2A7A53] bg-[#10251B] text-[#E7ECE8]'
                  : 'border-[#BFC8C1]/12 bg-[#080B09] text-[#7E8982] hover:text-[#E7ECE8]'
              }`}
            >
              {reg.name}
            </button>
          ))}
        </div>

        {loadingList ? (
          <div className="flex items-center justify-center py-12 gap-2.5 text-xs font-mono text-[#7E8982]">
            <Loader2 className="h-4 w-4 animate-spin text-[#6EE7B7]" />
            <span>MEMUAT ARSIP ANGGOTA CHRONICLE...</span>
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <p className="font-serif text-2xl text-[#E7ECE8]">
              Belum Ada Anggota di Kategori Ini
            </p>
            <p className="text-xs text-[#7E8982]">
              Jadilah yang pertama menyegel nama fantasi unikmu atau ubah filter pencarian di atas.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredEntries.map((item) => {
              const statusInfo = MEMBER_STATUS_LABELS[item.memberStatus];
              const isInactive = item.memberStatus === 'inactive';
              const busyRow = busyEntryKey === item.nameKey;

              return (
                <article
                  key={item.nameKey}
                  className={`flex flex-col justify-between rounded-xl border p-4 space-y-3 ${
                    isInactive
                      ? 'border-rose-400/25 bg-[#080B09]/70 opacity-85'
                      : 'border-[#BFC8C1]/16 bg-[#080B09]'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono tracking-[0.12em]">
                      <span className="text-[#6EE7B7] truncate">
                        {item.dominionName} · {item.sectorCode}
                      </span>
                      <span className="text-[#7E8982] tabular-nums shrink-0">{item.citizenCode}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono tracking-[0.12em] border-b border-[#BFC8C1]/10 pb-2">
                      <span className="text-[#E7ECE8]">{MEMBER_ROLE_LABELS[item.memberRole]}</span>
                      <span className="text-[#7E8982]" aria-hidden="true">
                        ·
                      </span>
                      <span className={statusInfo.colorClass}>{statusInfo.label}</span>
                    </div>

                    <h3 className="font-serif text-2xl font-medium text-[#E7ECE8]">
                      {item.callName}
                    </h3>
                    <p className="font-serif italic text-sm text-[#BFC8C1]">{item.identityTitle}</p>
                  </div>

                  <p className="text-xs leading-relaxed text-[#7E8982] border-t border-[#BFC8C1]/10 pt-2.5">
                    {item.nameMeaning}
                  </p>

                  {/* Admin 1-Click Role & Status Management Strip */}
                  {isAdmin && (
                    <div className="border-t border-[#BFC8C1]/12 pt-3 space-y-2">
                      <div className="flex items-center gap-2">
                        <select
                          aria-label={`Ubah peran ${item.callName}`}
                          disabled={busyRow}
                          value={item.memberRole}
                          onChange={(e) =>
                            void handleAdminUpdateMember(
                              item,
                              e.target.value as MemberRole,
                              item.memberStatus
                            )
                          }
                          className="min-w-0 flex-1 rounded-lg border border-[#BFC8C1]/25 bg-[#0D1310] px-2.5 py-1.5 text-[11px] text-[#E7ECE8] focus:border-[#2A7A53] focus:outline-none"
                        >
                          <option value="audition">Tahap Audisi</option>
                          <option value="trainee">Trainee · THE DISCOVERED</option>
                          <option value="idol">Idol · THE AWAKENED</option>
                          <option value="staff">Staff · THE COVENANT</option>
                          <option value="petinggi">Petinggi · THE SOVEREIGN</option>
                        </select>

                        {item.memberStatus === 'inactive' ? (
                          <button
                            type="button"
                            disabled={busyRow}
                            onClick={() =>
                              void handleAdminUpdateMember(item, item.memberRole, 'active')
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-[#6EE7B7]/55 bg-[#1D563A] px-2.5 py-1.5 text-[11px] font-medium text-[#E7ECE8] hover:bg-[#2A7A53] disabled:opacity-50 whitespace-nowrap shrink-0"
                          >
                            <UserCheck className="h-3 w-3 text-[#6EE7B7]" />
                            <span>Aktifkan</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busyRow}
                            onClick={() =>
                              void handleAdminUpdateMember(item, item.memberRole, 'inactive')
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-400/35 bg-rose-950/30 px-2.5 py-1.5 text-[11px] font-medium text-rose-200 hover:bg-rose-900/40 disabled:opacity-50 whitespace-nowrap shrink-0"
                          >
                            <UserX className="h-3 w-3" />
                            <span>Nonaktifkan</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
