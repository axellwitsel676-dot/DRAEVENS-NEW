import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Eye,
  EyeOff,
  ExternalLink,
  KeyRound,
  Loader2,
  LogIn,
  LogOut,
  Mic,
  RefreshCw,
  Save,
  ShieldAlert,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { useSound } from '../audio/SoundContext';
import { useFirebaseSession } from '../firebase/FirebaseContext';
import {
  activateJudgeSession,
  deactivateJudgeSession,
  fetchAllJudgeEvaluations,
  fetchTraineeApplicationsForJudge,
  fetchTraineeSamplesForJudge,
  submitJudgeEvaluation,
  type AuditionSampleRecord,
  type AuditionStatus,
  type JudgeEvaluationRecord,
  type JudgeRecommendation,
  type TraineeJudgeViewRecord,
} from '../firebase/chronicleService';
import { SampleMediaViewer } from './SampleMediaViewer';

interface ScoreDraft {
  techniqueScore: number;
  rhythmPitchScore: number;
  expressionScore: number;
  recommendation: JudgeRecommendation;
  feedbackNote: string;
}

const DEFAULT_DRAFT: ScoreDraft = {
  techniqueScore: 80,
  rhythmPitchScore: 80,
  expressionScore: 80,
  recommendation: 'pertimbangkan',
  feedbackNote: '',
};

const RECOMMENDATION_META: Record<
  JudgeRecommendation,
  { label: string; badgeClass: string; activeClass: string }
> = {
  lolos: {
    label: 'Layak Lolos',
    badgeClass: 'border-[#5CD69C]/60 bg-[#14251E] text-[#5CD69C]',
    activeClass: 'border-[#5CD69C]/80 bg-[#1D6B48] text-[#F1F5F3]',
  },
  pertimbangkan: {
    label: 'Perlu Trial',
    badgeClass: 'border-amber-400/50 bg-amber-950/35 text-amber-200',
    activeClass: 'border-amber-400/75 bg-amber-900/50 text-amber-100',
  },
  belum: {
    label: 'Belum Layak',
    badgeClass: 'border-rose-400/45 bg-rose-950/30 text-rose-200',
    activeClass: 'border-rose-400/70 bg-rose-900/45 text-rose-100',
  },
};

const TRAINEE_STATUS_LABEL: Record<AuditionStatus, string> = {
  pending: 'MENUNGGU TINJAUAN',
  reviewing: 'TAHAP TRIAL',
  accepted: 'SUDAH DITERIMA',
  rejected: 'BELUM LOLOS',
  inactive: 'NONAKTIF',
};

function formatShortDate(ms: number): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return 'Baru saja';
  }
}

export function JudgesConsole() {
  const { playClick, playLock, playGateOpen } = useSound();
  const {
    user,
    authBusy,
    authError,
    signInWithGoogle,
    isJudge,
    judgeSession,
    setJudgeSession,
    refreshJudgeSession,
  } = useFirebaseSession();

  // Judge Access Code Login Form
  const [judgeNameInput, setJudgeNameInput] = useState('');
  const [judgeCodeInput, setJudgeCodeInput] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [activating, setActivating] = useState(false);
  const [loginFeedback, setLoginFeedback] = useState<string | null>(null);

  // Evaluation Workspace Data
  const [trainees, setTrainees] = useState<TraineeJudgeViewRecord[]>([]);
  const [traineeSamples, setTraineeSamples] = useState<AuditionSampleRecord[]>([]);
  const [evaluations, setEvaluations] = useState<JudgeEvaluationRecord[]>([]);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [workspaceNotice, setWorkspaceNotice] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  // Filters & Search
  const [divisionFilter, setDivisionFilter] = useState<'all' | 'Vocal' | 'Rap' | 'unscored' | 'scored'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Score Drafts per Trainee ownerId
  const [drafts, setDrafts] = useState<Record<string, ScoreDraft>>({});
  const [savingOwnerId, setSavingOwnerId] = useState<string | null>(null);

  useEffect(() => {
    if (user?.displayName && !judgeNameInput) {
      setJudgeNameInput(user.displayName);
    }
  }, [user?.displayName, judgeNameInput]);

  const loadJudgeWorkspace = useCallback(async () => {
    if (!user || !isJudge) return;
    setLoadingWorkspace(true);
    setWorkspaceNotice(null);
    try {
      const [apps, samples, evals] = await Promise.all([
        fetchTraineeApplicationsForJudge(80),
        fetchTraineeSamplesForJudge(80).catch(() => []),
        fetchAllJudgeEvaluations(150),
      ]);
      setTrainees(apps);
      setTraineeSamples(samples);
      setEvaluations(evals);

      // Hydrate drafts with this Judge's existing evaluations
      const nextDrafts: Record<string, ScoreDraft> = {};
      for (const app of apps) {
        const myEval = evals.find(
          (ev) => ev.applicantOwnerId === app.ownerId && ev.judgeUid === user.uid
        );
        if (myEval) {
          nextDrafts[app.ownerId] = {
            techniqueScore: myEval.techniqueScore,
            rhythmPitchScore: myEval.rhythmPitchScore,
            expressionScore: myEval.expressionScore,
            recommendation: myEval.recommendation,
            feedbackNote: myEval.feedbackNote,
          };
        } else {
          nextDrafts[app.ownerId] = { ...DEFAULT_DRAFT };
        }
      }
      setDrafts(nextDrafts);
    } catch (err) {
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      if (msg.includes('permission') || msg.includes('insufficient')) {
        await refreshJudgeSession();
        setLoginFeedback(
          'Sesi Mode Judges sudah berakhir karena Kode Akses diubah atau dinonaktifkan oleh Admin.'
        );
      } else {
        setWorkspaceNotice({
          type: 'err',
          text: 'Gagal memuat daftar kandidat Trainee. Periksa koneksi lalu coba muat ulang.',
        });
      }
    } finally {
      setLoadingWorkspace(false);
    }
  }, [user, isJudge, refreshJudgeSession]);

  useEffect(() => {
    if (user && isJudge) {
      void loadJudgeWorkspace();
    } else {
      setTrainees([]);
      setTraineeSamples([]);
      setEvaluations([]);
    }
  }, [user, isJudge, loadJudgeWorkspace]);

  const handleActivateJudgeMode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || activating) return;
    playLock();
    setActivating(true);
    setLoginFeedback(null);
    try {
      const session = await activateJudgeSession(user, {
        judgeName: judgeNameInput,
        code: judgeCodeInput,
      });
      setJudgeSession(session);
      setJudgeCodeInput('');
      playGateOpen();
    } catch (err) {
      setLoginFeedback(
        err instanceof Error
          ? err.message
          : 'Kode Akses Judges salah, atau Mode Judges sedang dinonaktifkan oleh Admin.'
      );
    } finally {
      setActivating(false);
    }
  };

  const handleExitJudgeMode = async () => {
    if (!user) return;
    playClick();
    await deactivateJudgeSession(user);
    setJudgeSession(null);
    setLoginFeedback(null);
    setWorkspaceNotice(null);
  };

  const handleSaveScore = async (trainee: TraineeJudgeViewRecord) => {
    if (!user || !isJudge || !judgeSession || savingOwnerId) return;
    const draft = drafts[trainee.ownerId] || DEFAULT_DRAFT;
    playLock();
    setSavingOwnerId(trainee.ownerId);
    setWorkspaceNotice(null);

    try {
      const saved = await submitJudgeEvaluation(user, judgeSession.judgeName, {
        applicantOwnerId: trainee.ownerId,
        applicantName: trainee.realName,
        applicantDivision: trainee.divisionChoice || 'Vocal',
        techniqueScore: draft.techniqueScore,
        rhythmPitchScore: draft.rhythmPitchScore,
        expressionScore: draft.expressionScore,
        recommendation: draft.recommendation,
        feedbackNote: draft.feedbackNote,
      });

      setEvaluations((prev) => [
        saved,
        ...prev.filter((item) => item.id !== saved.id),
      ]);
      setWorkspaceNotice({
        type: 'ok',
        text: `Nilai untuk Trainee ${trainee.realName} (Rata-rata ${saved.averageScore}/100) berhasil disimpan & langsung terlihat oleh Admin.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      if (msg.includes('permission') || msg.includes('insufficient')) {
        await refreshJudgeSession();
        setLoginFeedback(
          'Sesi Mode Judges kedaluwarsa karena Kode Akses diubah atau dinonaktifkan oleh Admin.'
        );
      } else {
        setWorkspaceNotice({
          type: 'err',
          text:
            err instanceof Error
              ? err.message
              : `Gagal menyimpan penilaian untuk ${trainee.realName}.`,
        });
      }
    } finally {
      setSavingOwnerId(null);
    }
  };

  const samplesByOwner = useMemo(() => {
    const map: Record<string, AuditionSampleRecord[]> = {};
    for (const s of traineeSamples) {
      if (!map[s.ownerId]) map[s.ownerId] = [];
      map[s.ownerId].push(s);
    }
    return map;
  }, [traineeSamples]);

  const evalsByApplicant = useMemo(() => {
    const map: Record<string, JudgeEvaluationRecord[]> = {};
    for (const ev of evaluations) {
      if (!map[ev.applicantOwnerId]) map[ev.applicantOwnerId] = [];
      map[ev.applicantOwnerId].push(ev);
    }
    return map;
  }, [evaluations]);

  const myScoredCount = useMemo(() => {
    if (!user) return 0;
    const ownerSet = new Set(trainees.map((t) => t.ownerId));
    return evaluations.filter(
      (ev) => ev.judgeUid === user.uid && ownerSet.has(ev.applicantOwnerId)
    ).length;
  }, [user, trainees, evaluations]);

  const filteredTrainees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return trainees.filter((t) => {
      const myEval = user
        ? evaluations.find((ev) => ev.applicantOwnerId === t.ownerId && ev.judgeUid === user.uid)
        : undefined;

      if (divisionFilter === 'Vocal' && t.divisionChoice !== 'Vocal') return false;
      if (divisionFilter === 'Rap' && t.divisionChoice !== 'Rap') return false;
      if (divisionFilter === 'scored' && !myEval) return false;
      if (divisionFilter === 'unscored' && myEval) return false;

      if (!q) return true;
      return (
        t.realName.toLowerCase().includes(q) ||
        t.divisionChoice.toLowerCase().includes(q) ||
        t.attachedCallName.toLowerCase().includes(q) ||
        t.experienceNote.toLowerCase().includes(q)
      );
    });
  }, [trainees, evaluations, user, divisionFilter, searchQuery]);

  // 1. Logged out -> Prompt Google Sign-In
  if (!user) {
    return (
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 rounded-2xl border border-[#248057]/55 bg-gradient-to-b from-[#14251E]/65 to-[#141C19] p-7 sm:p-9 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <p className="inline-flex items-center gap-2 text-xs font-mono tracking-[0.18em] text-[#5CD69C]">
              <Award className="h-4 w-4" aria-hidden="true" />
              <span>MODE JUDGES · PANEL PENILAIAN COACH &amp; JURI</span>
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#F1F5F3] text-balance">
              Masuk Google untuk Memasukkan Kode Akses Judges
            </h2>
            <p className="text-sm leading-relaxed text-[#C0CCC6]/90">
              Panel ini dirancang khusus untuk Coach &amp; Juri DRAEVEN’S guna menilai kandidat{' '}
              <strong className="font-medium text-[#F1F5F3]">Trainee (Vocal &amp; Rap)</strong>{' '}
              beserta rekaman sampel &amp; tautan BandLab Room mereka—tanpa akses admin maupun data
              pendaftar Staff.
            </p>

            {authError && (
              <p className="rounded-xl border border-amber-500/40 bg-amber-950/35 px-4 py-3 text-xs text-amber-200">
                {authError}
              </p>
            )}
          </div>

          <div className="space-y-3 pt-2">
            <button
              type="button"
              disabled={authBusy}
              onClick={() => {
                playGateOpen();
                void signInWithGoogle();
              }}
              className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-xl border border-[#5CD69C]/75 bg-[#1D6B48] px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#F1F5F3] transition-colors hover:bg-[#248057] disabled:opacity-50"
            >
              {authBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogIn className="h-4 w-4" aria-hidden="true" />
              )}
              <span>Masuk dengan Google &amp; Lanjut Kode Judges</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-[#C0CCC6]/18 bg-[#141C19] p-7 sm:p-9 space-y-4">
          <p className="text-xs font-mono tracking-[0.18em] text-[#248057]">
            BATASAN AKSES MODE JUDGES
          </p>
          <ul className="space-y-3.5 border-t border-[#C0CCC6]/12 pt-4 text-xs leading-relaxed text-[#C0CCC6]/90">
            <li className="border-b border-[#C0CCC6]/10 pb-3">
              <strong className="block text-[#F1F5F3]">Khusus Evaluasi Trainee (Vocal &amp; Rap)</strong>
              Berkas dan data pendaftar Staff maupun Editor tidak ditampilkan di panel juri.
            </li>
            <li className="border-b border-[#C0CCC6]/10 pb-3">
              <strong className="block text-[#F1F5F3]">Data Pribadi Pelamar Disembunyikan</strong>
              Nomor HP, kontak pribadi, email, dan tanggal lahir pelamar tetap rahasia khusus Admin.
            </li>
            <li>
              <strong className="block text-[#F1F5F3]">Kode Rahasia Terkendali Penuh oleh Admin</strong>
              Jika kode akses diubah atau dinonaktifkan pengelola agensi, akses juri langsung berhenti
              otomatis.
            </li>
          </ul>
        </div>
      </section>
    );
  }

  // 2. Logged in, NOT active Judge -> Enter Judge Access Code
  if (!isJudge || !judgeSession) {
    return (
      <section className="mx-auto max-w-2xl rounded-2xl border border-[#248057]/55 bg-[#141C19] p-6 sm:p-9 space-y-6">
        <div className="space-y-2 border-b border-[#C0CCC6]/12 pb-5">
          <p className="inline-flex items-center gap-2 text-xs font-mono tracking-[0.18em] text-[#5CD69C]">
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            <span>VERIFIKASI COACH / JURI DRAEVEN’S</span>
          </p>
          <h2 className="font-serif text-3xl text-[#F1F5F3]">
            Masukkan Kode Akses Mode Judges
          </h2>
          <p className="text-xs leading-relaxed text-[#C0CCC6]/85">
            Masuk sebagai <span className="font-mono text-[#F1F5F3]">{user.email}</span>. Minta
            kode akses rahasia kepada Pengelola Utama DRAEVEN’S untuk membuka panel penilaian
            kandidat Trainee.
          </p>
        </div>

        <form onSubmit={(e) => void handleActivateJudgeMode(e)} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="block text-xs font-mono text-[#C0CCC6]">
              NAMA COACH / JURI YANG DITAMPILKAN *
            </span>
            <input
              type="text"
              required
              minLength={2}
              maxLength={48}
              value={judgeNameInput}
              onChange={(e) => setJudgeNameInput(e.target.value)}
              placeholder="Contoh: Coach Raka / Vocal Director"
              className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-4 py-3 text-sm text-[#F1F5F3] placeholder:text-[#8A9991] focus:border-[#248057] focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="block text-xs font-mono text-[#C0CCC6]">
              KODE AKSES JUDGES DARI ADMIN *
            </span>
            <div className="relative">
              <input
                type={showCode ? 'text' : 'password'}
                required
                minLength={4}
                maxLength={48}
                value={judgeCodeInput}
                onChange={(e) => setJudgeCodeInput(e.target.value)}
                placeholder="Masukkan kode rahasia Judges..."
                className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] pl-4 pr-11 py-3 text-sm font-mono text-[#F1F5F3] placeholder:text-[#8A9991] focus:border-[#248057] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowCode((v) => !v)}
                aria-label={showCode ? 'Sembunyikan kode' : 'Tampilkan kode'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8A9991] hover:text-[#F1F5F3]"
              >
                {showCode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </label>

          {loginFeedback && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-400/45 bg-rose-950/35 px-4 py-3 text-xs text-rose-200">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{loginFeedback}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={activating}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#5CD69C]/75 bg-[#1D6B48] px-6 py-3 text-xs font-semibold tracking-[0.16em] text-[#F1F5F3] hover:bg-[#248057] disabled:opacity-50"
          >
            {activating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <UserCheck className="h-4 w-4 text-[#5CD69C]" aria-hidden="true" />
            )}
            <span>{activating ? 'MEMVERIFIKASI KODE...' : 'MASUK MODE JUDGES'}</span>
          </button>
        </form>
      </section>
    );
  }

  // 3. Active Judge Evaluation Workspace (Trainees ONLY)
  return (
    <section aria-label="Panel Penilaian Coach dan Juri Khusus Trainee" className="space-y-6">
      {/* Header Strip */}
      <div className="rounded-2xl border border-[#5CD69C]/40 bg-[#101714] p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-2 text-xs font-mono tracking-[0.16em] text-[#5CD69C]">
            <Award className="h-4 w-4" aria-hidden="true" />
            <span>MODE JUDGES AKTIF · PENILAIAN KHUSUS TRAINEE</span>
          </p>
          <h2 className="font-serif text-3xl text-[#F1F5F3]">
            Halo, {judgeSession.judgeName}
          </h2>
          <p className="text-xs text-[#C0CCC6]/85">
            Total kandidat Trainee: <strong className="text-[#F1F5F3]">{trainees.length}</strong> ·
            Sudah kamu nilai: <strong className="text-[#5CD69C]">{myScoredCount}</strong> · Belum
            dinilai:{' '}
            <strong className="text-amber-300">
              {Math.max(0, trainees.length - myScoredCount)}
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={loadingWorkspace}
            onClick={() => {
              playClick();
              void loadJudgeWorkspace();
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-4 py-2 text-xs font-mono text-[#F1F5F3] hover:border-[#248057] whitespace-nowrap shrink-0"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loadingWorkspace ? 'animate-spin text-[#5CD69C]' : ''}`}
            />
            <span>Muat Ulang</span>
          </button>

          <button
            type="button"
            onClick={() => void handleExitJudgeMode()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-rose-400/35 bg-[#0F1613] px-4 py-2 text-xs font-mono text-rose-200 hover:bg-rose-950/35 whitespace-nowrap shrink-0"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Keluar Mode Judges</span>
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="rounded-2xl border border-[#C0CCC6]/18 bg-[#141C19] p-5 sm:p-7 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: `Semua Trainee (${trainees.length})` },
                { id: 'Vocal', label: 'Divisi Vocal' },
                { id: 'Rap', label: 'Divisi Rap' },
                { id: 'unscored', label: 'Belum Saya Nilai' },
                { id: 'scored', label: 'Sudah Saya Nilai' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  playClick();
                  setDivisionFilter(tab.id);
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs font-mono transition-colors whitespace-nowrap shrink-0 ${
                  divisionFilter === tab.id
                    ? 'border-[#248057] bg-[#14251E] text-[#F1F5F3]'
                    : 'border-[#C0CCC6]/15 bg-[#0F1613] text-[#C0CCC6]/80 hover:text-[#F1F5F3]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama kandidat Trainee atau persona..."
            aria-label="Cari kandidat Trainee"
            className="w-full lg:w-72 rounded-xl border border-[#C0CCC6]/20 bg-[#0F1613] px-3.5 py-2 text-xs text-[#F1F5F3] placeholder:text-[#8A9991] focus:border-[#248057] focus:outline-none"
          />
        </div>

        {workspaceNotice && (
          <div
            className={`rounded-xl border px-4 py-3 text-xs ${
              workspaceNotice.type === 'ok'
                ? 'border-[#5CD69C]/45 bg-[#14251E]/60 text-[#5CD69C]'
                : 'border-rose-400/45 bg-rose-950/30 text-rose-200'
            }`}
          >
            {workspaceNotice.text}
          </div>
        )}

        {loadingWorkspace ? (
          <div className="flex items-center justify-center py-14 gap-2.5 text-xs font-mono text-[#8A9991]">
            <Loader2 className="h-4 w-4 animate-spin text-[#5CD69C]" />
            <span>MEMUAT KANDIDAT TRAINEE &amp; SAMPLE REKAMAN...</span>
          </div>
        ) : filteredTrainees.length === 0 ? (
          <div className="py-12 text-center space-y-2 border-t border-[#C0CCC6]/10">
            <p className="font-serif text-2xl text-[#F1F5F3]">
              Belum Ada Kandidat Trainee di Filter Ini
            </p>
            <p className="text-xs text-[#8A9991]">
              Hanya pendaftar jalur Trainee (Vocal &amp; Rap) yang ditampilkan untuk dinilai oleh
              Coach / Juri.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {filteredTrainees.map((trainee) => {
              const ownerSamples = samplesByOwner[trainee.ownerId] || [];
              const allEvals = evalsByApplicant[trainee.ownerId] || [];
              const myEval = allEvals.find((ev) => ev.judgeUid === user.uid);
              const draft = drafts[trainee.ownerId] || DEFAULT_DRAFT;
              const liveAverage =
                Math.round(
                  ((draft.techniqueScore + draft.rhythmPitchScore + draft.expressionScore) / 3) *
                    10
                ) / 10;
              const isSaving = savingOwnerId === trainee.ownerId;

              return (
                <article
                  key={trainee.ownerId}
                  className="rounded-2xl border border-[#C0CCC6]/18 bg-[#0F1613] p-5 sm:p-6 space-y-5"
                >
                  {/* Candidate Info Header (NO PII) */}
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3 border-b border-[#C0CCC6]/10 pb-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                        <span className="inline-flex items-center gap-1 rounded border border-[#5CD69C]/45 bg-[#14251E] px-2 py-0.5 text-[#5CD69C]">
                          <Mic className="h-3 w-3" aria-hidden="true" />
                          <span>TRAINEE · {trainee.divisionChoice || 'Vocal'}</span>
                        </span>
                        <span className="text-[#8A9991]">
                          {TRAINEE_STATUS_LABEL[trainee.status]}
                        </span>
                        {trainee.hasSubmittedSample ? (
                          <span className="rounded border border-[#5CD69C]/55 bg-[#14251E] px-2 py-0.5 text-[10px] text-[#5CD69C]">
                            ✓ SUDAH MENGIRIM SAMPLE
                          </span>
                        ) : (
                          <span className="rounded border border-amber-400/50 bg-amber-950/35 px-2 py-0.5 text-[10px] text-amber-200">
                            ○ BELUM MENGIRIM SAMPLE
                          </span>
                        )}
                        {myEval && (
                          <span className="inline-flex items-center gap-1 rounded border border-[#5CD69C]/40 bg-[#141C19] px-2 py-0.5 text-[#5CD69C]">
                            <CheckCircle2 className="h-3 w-3" />
                            <span>Sudah Kamu Nilai ({myEval.averageScore})</span>
                          </span>
                        )}
                      </div>

                      <h3 className="font-serif text-2xl sm:text-3xl text-[#F1F5F3]">
                        {trainee.realName}
                        {trainee.faceClaim ? (
                          <span className="ml-2 font-mono text-xs font-normal text-[#8A9991]">
                            FC: {trainee.faceClaim}
                          </span>
                        ) : null}
                      </h3>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-[#C0CCC6]">
                        {trainee.attachedCallName && (
                          <span className="inline-flex items-center gap-1 font-mono text-[#5CD69C]">
                            <Sparkles className="h-3 w-3" />
                            {trainee.attachedCallName} ({trainee.attachedDominion})
                          </span>
                        )}
                        {trainee.vocalRoleSnapshot && (
                          <span className="font-mono text-[#C0CCC6]/85">
                            RVN: {trainee.vocalRoleSnapshot}
                          </span>
                        )}
                      </div>

                      {trainee.bandlabRoomUrl ? (
                        <div className="pt-1 flex flex-wrap items-center gap-2">
                          <a
                            href={trainee.bandlabRoomUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => playClick()}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#5CD69C]/55 bg-[#14251E] px-3 py-1.5 text-xs font-mono text-[#5CD69C] hover:bg-[#1D6B48] hover:text-white"
                          >
                            <span>Cek BandLab Room</span>
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                          <span className="text-[11px] font-mono text-[#8A9991] truncate max-w-xs">
                            {trainee.bandlabRoomUrl}
                          </span>
                        </div>
                      ) : (
                        <p className="pt-1 text-[11px] font-mono text-amber-300/85">
                          BandLab Room belum dilampirkan kandidat (sample/link bisa menyusul).
                        </p>
                      )}
                    </div>

                    <div className="text-[11px] font-mono text-[#8A9991] shrink-0">
                      Update {formatShortDate(trainee.updatedAtMs)}
                    </div>
                  </div>

                  {/* Notes & Samples */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    <div className="lg:col-span-5 space-y-3 text-xs">
                      <div className="rounded-xl border border-[#C0CCC6]/12 bg-[#141C19] p-4 space-y-1.5">
                        <p className="font-mono text-[10px] tracking-[0.14em] text-[#8A9991]">
                          PENGALAMAN &amp; LATAR BELAKANG
                        </p>
                        <p className="leading-relaxed text-[#F1F5F3]/90">
                          {trainee.experienceNote}
                        </p>
                        {trainee.vocalSampleNote && (
                          <p className="pt-1.5 border-t border-[#C0CCC6]/10 text-[#C0CCC6]">
                            <span className="font-mono text-[10px] text-[#5CD69C]">
                              CATATAN SAMPLE:
                            </span>{' '}
                            {trainee.vocalSampleNote}
                          </p>
                        )}
                      </div>

                      {ownerSamples.length > 0 ? (
                        <div className="space-y-2.5">
                          <p className="font-mono text-[10px] tracking-[0.14em] text-[#5CD69C]">
                            REKAMAN / SAMPLE TRAINEE ({ownerSamples.length})
                          </p>
                          {ownerSamples.map((smp) => (
                            <div
                              key={smp.id}
                              className="rounded-xl border border-[#C0CCC6]/14 bg-[#141C19] p-3 space-y-2"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-medium text-[#F1F5F3] truncate">
                                  {smp.title}
                                </span>
                                {smp.externalUrl && (
                                  <a
                                    href={smp.externalUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 font-mono text-[11px] text-[#5CD69C] hover:text-white shrink-0"
                                  >
                                    <span>Link</span>
                                    <ExternalLink className="h-3 w-3" />
                                  </a>
                                )}
                              </div>
                              {smp.mediaUrl &&
                                (smp.mediaKind === 'audio' ||
                                  smp.mediaKind === 'image' ||
                                  smp.mediaKind === 'video') && (
                                  <SampleMediaViewer
                                    mediaUrl={smp.mediaUrl}
                                    mediaKind={smp.mediaKind}
                                    title={smp.title}
                                  />
                                )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="rounded-xl border border-[#C0CCC6]/12 bg-[#141C19] p-3 text-[#8A9991] flex items-center gap-2">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            {trainee.bandlabRoomUrl
                              ? 'Belum ada file sample tambahan — cek BandLab Room di atas.'
                              : 'Kandidat belum mengunggah sample maupun BandLab Room (pengiriman menyusul).'}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Scoring Form */}
                    <div className="lg:col-span-7 rounded-xl border border-[#248057]/40 bg-[#101714] p-4 sm:p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C0CCC6]/10 pb-3">
                        <span className="text-xs font-mono tracking-[0.14em] text-[#5CD69C]">
                          LEMBAR PENILAIAN JURI
                        </span>
                        <span className="font-mono text-sm font-semibold text-[#F1F5F3] tabular-nums">
                          Rata-rata: <span className="text-[#5CD69C]">{liveAverage}</span> / 100
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {(
                          [
                            { key: 'techniqueScore', label: 'Teknik Vokal / Rap' },
                            { key: 'rhythmPitchScore', label: 'Pitch & Ritme' },
                            { key: 'expressionScore', label: 'Ekspresi & Power' },
                          ] as const
                        ).map((field) => {
                          const val = draft[field.key];
                          return (
                            <div
                              key={field.key}
                              className="rounded-xl border border-[#C0CCC6]/15 bg-[#0F1613] p-3 space-y-2"
                            >
                              <div className="flex items-center justify-between text-[11px] font-mono">
                                <span className="text-[#C0CCC6]">{field.label}</span>
                                <span className="text-[#5CD69C] font-semibold tabular-nums">
                                  {val}
                                </span>
                              </div>
                              <input
                                type="range"
                                min={1}
                                max={100}
                                value={val}
                                onChange={(e) => {
                                  const num = Number(e.target.value);
                                  setDrafts((prev) => ({
                                    ...prev,
                                    [trainee.ownerId]: {
                                      ...(prev[trainee.ownerId] || DEFAULT_DRAFT),
                                      [field.key]: num,
                                    },
                                  }));
                                }}
                                className="w-full accent-[#5CD69C]"
                              />
                              <input
                                type="number"
                                min={1}
                                max={100}
                                value={val}
                                onChange={(e) => {
                                  const raw = Number(e.target.value);
                                  const clamped = Number.isFinite(raw)
                                    ? Math.max(1, Math.min(100, Math.round(raw)))
                                    : 75;
                                  setDrafts((prev) => ({
                                    ...prev,
                                    [trainee.ownerId]: {
                                      ...(prev[trainee.ownerId] || DEFAULT_DRAFT),
                                      [field.key]: clamped,
                                    },
                                  }));
                                }}
                                aria-label={field.label}
                                className="w-full rounded-lg border border-[#C0CCC6]/20 bg-[#141C19] px-2.5 py-1 text-xs font-mono text-[#F1F5F3] focus:border-[#248057] focus:outline-none"
                              />
                            </div>
                          );
                        })}
                      </div>

                      <div className="space-y-1.5">
                        <span className="block text-[11px] font-mono text-[#C0CCC6]">
                          REKOMENDASI JURI (DITERUSKAN KE ADMIN)
                        </span>
                        <div className="grid grid-cols-3 gap-2">
                          {(['lolos', 'pertimbangkan', 'belum'] as JudgeRecommendation[]).map(
                            (rec) => {
                              const meta = RECOMMENDATION_META[rec];
                              const active = draft.recommendation === rec;
                              return (
                                <button
                                  key={rec}
                                  type="button"
                                  onClick={() => {
                                    playClick();
                                    setDrafts((prev) => ({
                                      ...prev,
                                      [trainee.ownerId]: {
                                        ...(prev[trainee.ownerId] || DEFAULT_DRAFT),
                                        recommendation: rec,
                                      },
                                    }));
                                  }}
                                  className={`rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                                    active
                                      ? meta.activeClass
                                      : 'border-[#C0CCC6]/18 bg-[#0F1613] text-[#C0CCC6] hover:border-[#248057]'
                                  }`}
                                >
                                  {meta.label}
                                </button>
                              );
                            }
                          )}
                        </div>
                      </div>

                      <label className="block space-y-1.5">
                        <span className="block text-[11px] font-mono text-[#C0CCC6]">
                          CATATAN EVALUASI / MASUKAN UNTUK ADMIN (OPSIONAL)
                        </span>
                        <textarea
                          rows={2}
                          maxLength={500}
                          value={draft.feedbackNote}
                          onChange={(e) => {
                            const nextText = e.target.value;
                            setDrafts((prev) => ({
                              ...prev,
                              [trainee.ownerId]: {
                                ...(prev[trainee.ownerId] || DEFAULT_DRAFT),
                                feedbackNote: nextText,
                              },
                            }));
                          }}
                          placeholder="Tulis kekuatan vokal/rap, hal yang perlu dilatih, atau catatan kontrol pitch..."
                          className="w-full rounded-xl border border-[#C0CCC6]/20 bg-[#0F1613] px-3.5 py-2 text-xs text-[#F1F5F3] placeholder:text-[#8A9991] focus:border-[#248057] focus:outline-none"
                        />
                      </label>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <span className="text-[11px] text-[#8A9991]">
                          {myEval
                            ? `Terakhir kamu nilai: ${formatShortDate(myEval.updatedAtMs)}`
                            : 'Belum tersimpan — klik Simpan Nilai Juri.'}
                        </span>
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => void handleSaveScore(trainee)}
                          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#5CD69C]/65 bg-[#1D6B48] px-5 py-2 text-xs font-semibold text-[#F1F5F3] hover:bg-[#248057] disabled:opacity-50"
                        >
                          {isSaving ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Save className="h-3.5 w-3.5 text-[#5CD69C]" aria-hidden="true" />
                          )}
                          <span>{myEval ? 'Perbarui Nilai Juri' : 'Simpan Nilai Juri'}</span>
                        </button>
                      </div>

                      {/* All Judge Evaluations recorded on this Trainee */}
                      {allEvals.length > 0 && (
                        <div className="border-t border-[#C0CCC6]/10 pt-3 space-y-2">
                          <p className="font-mono text-[10px] tracking-[0.14em] text-[#8A9991]">
                            REKAP NILAI COACH / JURI ({allEvals.length})
                          </p>
                          <div className="space-y-1.5">
                            {allEvals.map((ev) => (
                              <div
                                key={ev.id}
                                className="rounded-lg border border-[#C0CCC6]/12 bg-[#0F1613] px-3 py-2 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"
                              >
                                <div className="space-y-0.5">
                                  <span className="font-medium text-[#F1F5F3]">
                                    {ev.judgeName}
                                  </span>
                                  {ev.feedbackNote && (
                                    <p className="text-[11px] text-[#C0CCC6]/85">
                                      &ldquo;{ev.feedbackNote}&rdquo;
                                    </p>
                                  )}
                                </div>
                                <div className="flex items-center gap-2 font-mono text-[11px] shrink-0">
                                  <span className="text-[#5CD69C] font-semibold">
                                    {ev.averageScore}/100
                                  </span>
                                  <span
                                    className={`rounded border px-2 py-0.5 text-[10px] ${
                                      RECOMMENDATION_META[ev.recommendation].badgeClass
                                    }`}
                                  >
                                    {RECOMMENDATION_META[ev.recommendation].label}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
