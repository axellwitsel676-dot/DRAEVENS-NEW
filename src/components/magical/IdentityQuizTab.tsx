import { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  IdCard,
  Loader2,
  MapPin,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  QUIZ_QUESTIONS,
  type DominionSlug,
  type TraineeIdentity,
} from '../../data/magicalAppData';
import { DOMINIONS } from '../../data/draevenData';
import { DimensionalImage } from '../DimensionalImage';
import { useSound } from '../../audio/SoundContext';
import { useFirebaseSession } from '../../firebase/FirebaseContext';
import {
  claimIdentityInGlobalChronicle,
  generateGloballyUniqueIdentity,
} from '../../firebase/chronicleService';

interface IdentityQuizTabProps {
  identity: TraineeIdentity | null;
  onIdentityGenerated: (next: TraineeIdentity) => void;
  onResetIdentity: () => void;
  onGoToMap: () => void;
  onGoToCard: () => void;
  onGoToChronicle: () => void;
}

export function IdentityQuizTab({
  identity,
  onIdentityGenerated,
  onResetIdentity,
  onGoToMap,
  onGoToCard,
  onGoToChronicle,
}: IdentityQuizTabProps) {
  const { playClick, playLock, playGateOpen } = useSound();
  const { user, signInWithGoogle, authBusy, authError, claimedNameKey, setClaimedNameKey } =
    useFirebaseSession();

  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, DominionSlug>>({});
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSealing, setIsSealing] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const currentQuestion = QUIZ_QUESTIONS[stepIndex];
  const progressPct = ((stepIndex + 1) / QUIZ_QUESTIONS.length) * 100;

  const handleSelectOption = async (affinity: DominionSlug) => {
    const nextAnswers = { ...answers, [currentQuestion.id]: affinity };
    setAnswers(nextAnswers);

    if (stepIndex < QUIZ_QUESTIONS.length - 1) {
      playClick();
      setStepIndex((prev) => prev + 1);
      return;
    }

    setIsGenerating(true);
    setStatusNote(null);
    try {
      const generated = await generateGloballyUniqueIdentity(nextAnswers);
      playGateOpen();
      onIdentityGenerated(generated);

      if (user) {
        const claimed = await claimIdentityInGlobalChronicle(user, generated, true);
        onIdentityGenerated(claimed);
        setClaimedNameKey(claimed.nameKey);
        setStatusNote('Nama unik 1-of-1 tersegel otomatis ke Chronicle Global DRAEVEN.');
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRerollUniqueName = async () => {
    if (!identity || isGenerating) return;
    playClick();
    setIsGenerating(true);
    setStatusNote(null);
    try {
      const next = await generateGloballyUniqueIdentity(answers, identity.dominionSlug);
      onIdentityGenerated(next);
      if (user) {
        const claimed = await claimIdentityInGlobalChronicle(user, next, true);
        onIdentityGenerated(claimed);
        setClaimedNameKey(claimed.nameKey);
        setStatusNote('Nama unik baru diracik & menggantikan slot lama kamu di Chronicle.');
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSealInChronicle = async () => {
    if (!identity || isSealing) return;
    playLock();
    setIsSealing(true);
    setStatusNote(null);
    try {
      const activeUser = user ?? (await signInWithGoogle());
      if (!activeUser) return;
      const claimed = await claimIdentityInGlobalChronicle(activeUser, identity, true);
      onIdentityGenerated(claimed);
      setClaimedNameKey(claimed.nameKey);
      setStatusNote(
        `Terdaftar permanen di Buku Induk Nama Abadi (${claimed.callName}) — tidak dapat dipakai orang lain.`
      );
    } catch {
      setStatusNote('Gagal menyimpan ke Chronicle Global. Pastikan koneksi stabil lalu coba lagi.');
    } finally {
      setIsSealing(false);
    }
  };

  const handleRetake = () => {
    playClick();
    setAnswers({});
    setStepIndex(0);
    setStatusNote(null);
    onResetIdentity();
  };

  if (identity) {
    const dominionLore = DOMINIONS.find((d) => d.slug === identity.dominionSlug);
    const isSealed = Boolean(claimedNameKey && claimedNameKey === identity.nameKey);

    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="space-y-6"
      >
        <div className="overflow-hidden rounded-2xl border border-[#2A7A53]/65 bg-[#0B120E]">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {dominionLore && (
              <div className="relative min-h-[260px] lg:col-span-5">
                <DimensionalImage
                  src={dominionLore.imageUrl}
                  alt={`Wilayah ${identity.dominionName}`}
                  title={identity.dominionName}
                  className="h-full w-full"
                />
                <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-[#0B120E] via-[#0B120E]/45 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5">
                  <p className="text-[11px] font-mono tracking-[0.2em] text-[#6EE7B7]">
                    WILAYAH TINGGAL TERPILIH
                  </p>
                  <p className="mt-1 font-serif text-3xl font-medium text-[#E7ECE8]">
                    {identity.dominionName}
                  </p>
                  <p className="text-xs font-mono tracking-[0.16em] text-[#BFC8C1]/85">
                    {identity.dominionEpithet}
                  </p>
                </div>
              </div>
            )}

            <div className="p-6 sm:p-8 lg:col-span-7 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#BFC8C1]/12 pb-3">
                  <div className="inline-flex items-center gap-2 text-xs font-mono tracking-[0.18em] text-[#2A7A53]">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>IDENTITAS 1-OF-1 TERUNGKAP</span>
                  </div>
                  <span className="font-mono text-xs tracking-wider text-[#BFC8C1] tabular-nums">
                    {identity.citizenCode}
                  </span>
                </div>

                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] font-mono tracking-[0.18em] text-[#7E8982]">
                      NAMA PANGGILAN FANTASI · WANGSA {identity.houseName.toUpperCase()}
                    </p>
                    <button
                      type="button"
                      disabled={isGenerating}
                      onClick={handleRerollUniqueName}
                      className="inline-flex items-center gap-1.5 text-[11px] font-mono tracking-[0.12em] text-[#6EE7B7] hover:text-white disabled:opacity-50"
                    >
                      {isGenerating ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="h-3.5 w-3.5" />
                      )}
                      <span>RACIK NAMA LAIN</span>
                    </button>
                  </div>

                  <h2 className="font-serif text-4xl sm:text-5xl font-medium tracking-wide text-[#E7ECE8]">
                    {identity.callName}
                  </h2>

                  <p className="font-serif italic text-lg text-[#6EE7B7]">
                    {identity.identityTitle}
                  </p>

                  <p className="rounded-xl border border-[#BFC8C1]/12 bg-[#080B09] px-3.5 py-2.5 text-xs leading-relaxed text-[#BFC8C1]">
                    <span className="font-mono text-[10px] tracking-[0.14em] text-[#6EE7B7] block mb-0.5">
                      MAKNA &amp; GARIS KETURUNAN
                    </span>
                    {identity.nameMeaning}
                  </p>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#BFC8C1]/12">
                  <div>
                    <dt className="text-[11px] font-mono tracking-[0.16em] text-[#7E8982]">
                      ELEMEN RESONANCE
                    </dt>
                    <dd className="mt-1 text-sm font-medium text-[#E7ECE8]">
                      {identity.resonanceElement}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-mono tracking-[0.16em] text-[#7E8982]">
                      KOORDINAT TINGGAL AKURAT
                    </dt>
                    <dd className="mt-1 font-mono text-xs text-[#6EE7B7] tabular-nums">
                      {identity.latString} · {identity.lonString}
                    </dd>
                    <dd className="mt-0.5 font-mono text-[11px] text-[#BFC8C1]/75 tabular-nums">
                      SEKTOR {identity.sectorCode}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-[11px] font-mono tracking-[0.16em] text-[#7E8982]">
                      TITIK TERDEKAT DI {identity.dominionName}
                    </dt>
                    <dd className="mt-1 text-sm text-[#BFC8C1]">
                      {identity.landmarkDistance} dari{' '}
                      <span className="text-[#E7ECE8] font-medium">{identity.nearestLandmark}</span>
                    </dd>
                  </div>
                </dl>

                {/* Global Uniqueness Claim Box */}
                <div className="rounded-xl border border-[#2A7A53]/45 bg-[#10251B]/55 p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-mono text-[#6EE7B7]">
                      {isSealed ? (
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span>
                        {isSealed
                          ? 'TERSEGEL DI CHRONICLE GLOBAL (UNIK 1-OF-1)'
                          : 'TERVERIFIKASI BELUM DIPAKAI SIAPA PUN'}
                      </span>
                    </div>
                    <span className="font-mono text-[10px] text-[#7E8982]">
                      ID: {identity.nameKey}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {!isSealed && (
                      <button
                        type="button"
                        disabled={isSealing || authBusy}
                        onClick={handleSealInChronicle}
                        className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-[#6EE7B7]/65 bg-[#1D563A] px-3.5 py-1.5 text-xs font-medium tracking-[0.1em] text-[#E7ECE8] hover:bg-[#2A7A53] disabled:opacity-50"
                      >
                        {isSealing || authBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <ShieldCheck className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {user
                            ? 'KUNCI NAMA KE CHRONICLE GLOBAL'
                            : 'MASUK GOOGLE & KUNCI NAMA UNIK'}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        playClick();
                        onGoToChronicle();
                      }}
                      className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-[#BFC8C1]/25 bg-[#080B09] px-3.5 py-1.5 text-xs font-mono text-[#BFC8C1] hover:border-[#2A7A53] hover:text-[#E7ECE8]"
                    >
                      <BookOpen className="h-3.5 w-3.5 text-[#6EE7B7]" />
                      <span>LIHAT BUKU CHRONICLE</span>
                    </button>
                  </div>

                  {(statusNote || authError) && (
                    <p className="text-xs text-[#6EE7B7]">{statusNote || authError}</p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#BFC8C1]/12">
                <button
                  type="button"
                  onClick={() => {
                    playLock();
                    onGoToMap();
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#2A7A53] bg-[#1D563A] px-5 py-2.5 text-xs font-medium tracking-[0.14em] text-[#E7ECE8] transition-colors hover:bg-[#2A7A53] whitespace-nowrap"
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>CEK KOORDINAT DI PETA</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    onGoToCard();
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#BFC8C1]/30 bg-[#080B09] px-5 py-2.5 text-xs font-medium tracking-[0.14em] text-[#E7ECE8] transition-colors hover:border-[#2A7A53] whitespace-nowrap"
                >
                  <IdCard className="h-3.5 w-3.5 text-[#2A7A53]" aria-hidden="true" />
                  <span>BUAT KARTU ANGGOTA</span>
                </button>

                <button
                  type="button"
                  onClick={handleRetake}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-transparent px-4 py-2.5 text-xs font-mono tracking-[0.12em] text-[#7E8982] transition-colors hover:text-[#E7ECE8] whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>ULANGI KUIS</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#BFC8C1]/18 bg-[#0D1310] p-6 sm:p-8 space-y-6">
      <div className="space-y-3 border-b border-[#BFC8C1]/12 pb-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-xs font-mono tracking-[0.2em] text-[#2A7A53]">
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span>{currentQuestion.stepLabel}</span>
          </div>
          <span className="font-mono text-xs text-[#7E8982] tabular-nums">
            {Math.round(progressPct)}% SELESAI
          </span>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#080B09] border border-[#BFC8C1]/12">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.35 }}
            className="h-full bg-gradient-to-r from-[#1D563A] to-[#6EE7B7]"
          />
        </div>

        <h2 className="pt-2 font-serif text-2xl sm:text-3xl font-medium text-[#E7ECE8]">
          {currentQuestion.prompt}
        </h2>
      </div>

      {isGenerating ? (
        <div className="flex flex-col items-center justify-center py-14 space-y-3 text-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#6EE7B7]" />
          <p className="font-serif text-2xl text-[#E7ECE8]">
            Meracik Nama Fantasi Unik &amp; Memeriksa Registri Global...
          </p>
          <p className="text-xs font-mono text-[#7E8982]">
            Memastikan tidak ada satu pun warga DRAEVEN yang memiliki nama yang sama.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {currentQuestion.options.map((opt, idx) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => void handleSelectOption(opt.affinity)}
              className="group flex items-center justify-between gap-4 rounded-xl border border-[#BFC8C1]/16 bg-[#080B09] p-4 sm:p-5 text-left transition-all hover:border-[#2A7A53] hover:bg-[#10251B]/55"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs text-[#2A7A53] tabular-nums">
                    0{idx + 1}
                  </span>
                  <span className="text-[11px] font-mono tracking-[0.14em] text-[#7E8982]">
                    {opt.sublabel}
                  </span>
                </div>
                <p className="text-sm sm:text-base text-[#E7ECE8] group-hover:text-white">
                  {opt.label}
                </p>
              </div>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-[#7E8982] transition-transform group-hover:translate-x-1 group-hover:text-[#6EE7B7]"
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
      )}

      {stepIndex > 0 && !isGenerating && (
        <div className="flex justify-start pt-2">
          <button
            type="button"
            onClick={() => {
              playClick();
              setStepIndex((prev) => Math.max(0, prev - 1));
            }}
            className="text-xs font-mono tracking-[0.14em] text-[#7E8982] hover:text-[#E7ECE8]"
          >
            ← KEMBALI KE PERTANYAAN SEBELUMNYA
          </button>
        </div>
      )}
    </div>
  );
}
