import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { Flame, Gem, Lock, LogIn, RotateCw, Skull, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { DRAEVEN_LOGO_URL, HERO_GATE_IMAGE } from '../data/draevenData';
import { AtmosphereLayer } from './AtmosphereLayer';
import { DragonGuardian, type DragonMood } from './DragonGuardian';
import { useSound } from '../audio/SoundContext';

interface GateRitualOverlayProps {
  isOpen: boolean;
  onComplete: () => void;
}

type RitualPhase = 'aligning' | 'feeding' | 'igniting' | 'parting';
type OrbKind = 'kristal' | 'api' | 'esensi' | 'racun';

interface ArenaOrb {
  id: number;
  kind: OrbKind;
  x: number; // % within arena (12..84)
  y: number; // % within arena (16..76)
  label: string;
}

interface FlyingSpark {
  id: number;
  startX: number;
  startY: number;
}

const MAX_ENERGY = 5;

const FOOD_TEMPLATES: Array<{ kind: Exclude<OrbKind, 'racun'>; label: string }> = [
  { kind: 'kristal', label: 'Kristal' },
  { kind: 'api', label: 'Api Hijau' },
  { kind: 'esensi', label: 'Resonance' },
];

function normalizeAngle(deg: number) {
  return ((deg % 360) + 360) % 360;
}

export function GateRitualOverlay({ isOpen, onComplete }: GateRitualOverlayProps) {
  const shouldReduceMotion = useReducedMotion();
  const {
    soundEnabled,
    toggleSound,
    playRotate,
    playLock,
    playFeed,
    playFail,
    playGateOpen,
  } = useSound();

  // Stage I: Ring Seal Alignment
  const [phase, setPhase] = useState<RitualPhase>('aligning');
  const [outerAngle, setOuterAngle] = useState(-135);
  const [innerAngle, setInnerAngle] = useState(90);
  const [outerLocked, setOuterLocked] = useState(false);
  const [innerLocked, setInnerLocked] = useState(false);

  // Stage II: Dragon Feeding Game
  const [fedCount, setFedCount] = useState(0);
  const [dragonMood, setDragonMood] = useState<DragonMood>('hungry');
  const [orbs, setOrbs] = useState<ArenaOrb[]>([]);
  const [flyingSparks, setFlyingSparks] = useState<FlyingSpark[]>([]);
  const [feedback, setFeedback] = useState<string>('Ketuk energi hijau untuk memberi makan naga penjaga!');
  const [isPenaltyFeedback, setIsPenaltyFeedback] = useState(false);
  const [shakeStage, setShakeStage] = useState(false);
  const [pointerOffset, setPointerOffset] = useState({ x: 0, y: 0 });

  const nextOrbIdRef = useRef(1);
  const nextSparkIdRef = useRef(1);
  const clickedOrbIdsRef = useRef<Set<number>>(new Set());
  const fedCountRef = useRef(0);
  const timeoutsRef = useRef<number[]>([]);

  const scheduleTimeout = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timeoutsRef.current.push(id);
    return id;
  };

  const clearAllTimeouts = () => {
    timeoutsRef.current.forEach((id) => window.clearTimeout(id));
    timeoutsRef.current = [];
  };

  useEffect(() => {
    if (isOpen) {
      clearAllTimeouts();
      clickedOrbIdsRef.current.clear();
      setPhase('aligning');
      setOuterAngle(-135);
      setInnerAngle(90);
      setOuterLocked(false);
      setInnerLocked(false);
      setFedCount(0);
      fedCountRef.current = 0;
      setDragonMood('hungry');
      setOrbs([]);
      setFlyingSparks([]);
      setFeedback('Ketuk energi hijau untuk memberi makan naga penjaga!');
      setIsPenaltyFeedback(false);
      setShakeStage(false);
    }
    return () => {
      clearAllTimeouts();
    };
  }, [isOpen]);

  // Transition Stage I -> Stage II
  useEffect(() => {
    if (outerLocked && innerLocked && phase === 'aligning') {
      const id = scheduleTimeout(() => {
        setPhase('feeding');
      }, 420);
      return () => window.clearTimeout(id);
    }
  }, [outerLocked, innerLocked, phase]);

  // Spawn food & shadow orbs during Stage II ('feeding')
  useEffect(() => {
    if (!isOpen || phase !== 'feeding') return;

    const createOrb = (forceGood = false): ArenaOrb => {
      const id = nextOrbIdRef.current++;
      const isHazard = !forceGood && Math.random() < 0.22;
      const x = 14 + Math.random() * 72; // keep comfortably inside container
      const y = 18 + Math.random() * 62;

      if (isHazard) {
        return { id, kind: 'racun', x, y, label: 'Bayangan' };
      }
      const template = FOOD_TEMPLATES[Math.floor(Math.random() * FOOD_TEMPLATES.length)];
      return { id, kind: template.kind, x, y, label: template.label };
    };

    const spawnAndScheduleExpiry = (forceGood = false) => {
      const newOrb = createOrb(forceGood);
      const fallbackGood = newOrb.kind === 'racun' ? createOrb(true) : newOrb;

      setOrbs((prev) => {
        // Keep max 5 orbs active; don't let hazards exceed 2
        const hazardCount = prev.filter((o) => o.kind === 'racun').length;
        const orbToAdd =
          newOrb.kind === 'racun' && hazardCount >= 2 ? fallbackGood : newOrb;
        const trimmed = prev.length >= 5 ? prev.slice(1) : prev;
        return [...trimmed, orbToAdd];
      });

      const lifeMs = newOrb.kind === 'racun' ? 3200 : 4000;
      scheduleTimeout(() => {
        setOrbs((prev) =>
          prev.filter((o) => o.id !== newOrb.id && o.id !== fallbackGood.id)
        );
      }, lifeMs);
    };

    // Immediate opening trio so player never waits
    spawnAndScheduleExpiry(true);
    scheduleTimeout(() => spawnAndScheduleExpiry(true), 200);
    scheduleTimeout(() => spawnAndScheduleExpiry(true), 450);

    const intervalId = window.setInterval(() => {
      if (fedCountRef.current < MAX_ENERGY) {
        spawnAndScheduleExpiry(false);
      }
    }, 820);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [isOpen, phase]);

  const rotateOuter = () => {
    if (outerLocked || phase !== 'aligning') return;
    const next = outerAngle + 45;
    setOuterAngle(next);
    if (normalizeAngle(next) === 0) {
      setOuterLocked(true);
      playLock();
    } else {
      playRotate();
    }
  };

  const rotateInner = () => {
    if (innerLocked || phase !== 'aligning') return;
    const next = innerAngle - 45;
    setInnerAngle(next);
    if (normalizeAngle(next) === 0) {
      setInnerLocked(true);
      playLock();
    } else {
      playRotate();
    }
  };

  const triggerUnseal = () => {
    setOrbs([]);
    setDragonMood('awakened');
    setIsPenaltyFeedback(false);
    setFeedback('Naga kenyang & bangkit! Api emerald menyulut gerbang...');
    playGateOpen();

    if (shouldReduceMotion) {
      scheduleTimeout(() => {
        setPhase('parting');
        scheduleTimeout(() => onComplete(), 280);
      }, 400);
      return;
    }

    scheduleTimeout(() => {
      setPhase('igniting');
    }, 650);

    scheduleTimeout(() => {
      setPhase('parting');
    }, 1450);

    scheduleTimeout(() => {
      onComplete();
    }, 2650);
  };

  const handleOrbClick = (orb: ArenaOrb) => {
    if (phase !== 'feeding' || clickedOrbIdsRef.current.has(orb.id)) return;
    clickedOrbIdsRef.current.add(orb.id);

    // Remove tapped orb immediately
    setOrbs((prev) => prev.filter((o) => o.id !== orb.id));

    if (orb.kind === 'racun') {
      playFail();
      const nextCount = Math.max(0, fedCountRef.current - 1);
      fedCountRef.current = nextCount;
      setFedCount(nextCount);
      setDragonMood('hurt');
      setShakeStage(true);
      setIsPenaltyFeedback(true);
      setFeedback('Racun Bayangan! Hindari orb merah gelap — hanya beri energi hijau.');

      scheduleTimeout(() => {
        setShakeStage(false);
        if (fedCountRef.current < MAX_ENERGY) {
          setDragonMood('hungry');
        }
      }, 520);
      return;
    }

    // Good emerald food orb!
    const nextCount = Math.min(MAX_ENERGY, fedCountRef.current + 1);
    fedCountRef.current = nextCount;
    setFedCount(nextCount);
    playFeed(nextCount);

    // Launch projectile spark toward dragon with strictly monotonic unique key
    const sparkId = nextSparkIdRef.current++;
    setFlyingSparks((prev) => [...prev, { id: sparkId, startX: orb.x, startY: orb.y }]);
    scheduleTimeout(() => {
      setFlyingSparks((prev) => prev.filter((s) => s.id !== sparkId));
    }, 450);

    setDragonMood('eating');
    setIsPenaltyFeedback(false);

    if (nextCount >= MAX_ENERGY) {
      triggerUnseal();
    } else {
      setFeedback(`Naga menyerap ${orb.label} (${nextCount}/${MAX_ENERGY})!`);
      scheduleTimeout(() => {
        if (fedCountRef.current < MAX_ENERGY) {
          setDragonMood('hungry');
        }
      }, 480);
    }
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (shouldReduceMotion || phase === 'igniting' || phase === 'parting') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setPointerOffset({ x: nx * 10, y: ny * 10 });
  };

  const lockedCount = Number(outerLocked) + Number(innerLocked);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: shouldReduceMotion ? 0.2 : 0.65, ease: [0.16, 1, 0.3, 1] }}
          onPointerMove={handlePointerMove}
          className="fixed inset-0 z-50 overflow-y-auto overflow-x-hidden bg-[#080B09] select-none"
          role="dialog"
          aria-modal="true"
          aria-label="Ritual Pembukaan Gerbang DRAEVEN"
        >
          {/* Realm Revealed Behind Gate */}
          <div className="absolute inset-0">
            <motion.img
              src={HERO_GATE_IMAGE}
              alt=""
              aria-hidden="true"
              animate={{
                scale: phase === 'parting' ? 1.1 : phase === 'igniting' ? 1.04 : 1,
                opacity: phase === 'parting' ? 0.92 : phase === 'igniting' ? 0.55 : 0.26,
              }}
              transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(42,122,83,0.48),rgba(8,11,9,0.94)_68%)]" />
          </div>

          <AtmosphereLayer />

          {/* Interactive Pointer Emerald Glow */}
          {!shouldReduceMotion && (
            <div
              aria-hidden="true"
              style={{
                transform: `translate3d(${pointerOffset.x * 2}px, ${pointerOffset.y * 2}px, 0)`,
              }}
              className="pointer-events-none absolute h-[400px] w-[400px] rounded-full bg-[radial-gradient(circle,rgba(42,122,83,0.24),transparent_68%)] transition-transform duration-200 ease-out"
            />
          )}

          {/* Twin Monumental Gate Doors */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 flex overflow-hidden"
          >
            <motion.div
              initial={{ x: '0%' }}
              animate={{
                x: phase === 'parting' ? '-100%' : phase === 'igniting' ? '-2.5%' : '0%',
              }}
              transition={{ duration: shouldReduceMotion ? 0.2 : 1.15, ease: [0.22, 1, 0.36, 1] }}
              className="relative h-full w-1/2 border-r border-[#BFC8C1]/30 bg-gradient-to-l from-[#0C1410] via-[#090E0B] to-[#060907]"
            >
              <div className="absolute inset-y-6 right-5 w-px bg-gradient-to-b from-transparent via-[#BFC8C1]/30 to-transparent" />
              <div className="absolute inset-y-14 right-11 w-px bg-gradient-to-b from-transparent via-[#2A7A53]/35 to-transparent hidden sm:block" />
            </motion.div>

            <motion.div
              initial={{ x: '0%' }}
              animate={{
                x: phase === 'parting' ? '100%' : phase === 'igniting' ? '2.5%' : '0%',
              }}
              transition={{ duration: shouldReduceMotion ? 0.2 : 1.15, ease: [0.22, 1, 0.36, 1] }}
              className="relative h-full w-1/2 border-l border-[#BFC8C1]/30 bg-gradient-to-r from-[#0C1410] via-[#090E0B] to-[#060907]"
            >
              <div className="absolute inset-y-6 left-5 w-px bg-gradient-to-b from-transparent via-[#BFC8C1]/30 to-transparent" />
              <div className="absolute inset-y-14 left-11 w-px bg-gradient-to-b from-transparent via-[#2A7A53]/35 to-transparent hidden sm:block" />
            </motion.div>

            {/* Vertical Emerald Seam */}
            <motion.div
              animate={{
                scaleY: phase === 'parting' || phase === 'igniting' ? 1 : 0.25 + lockedCount * 0.25,
                opacity: phase === 'parting' ? 0 : phase === 'igniting' ? 1 : 0.4 + lockedCount * 0.2,
              }}
              transition={{ duration: 0.4 }}
              className="absolute left-1/2 top-0 h-full w-[3px] -translate-x-1/2 bg-gradient-to-b from-transparent via-[#2A7A53] to-transparent shadow-[0_0_28px_6px_rgba(42,122,83,0.7)]"
            />
          </div>

          {/* Top Controls: Direct Entry Fallback & Sound Toggle */}
          <button
            type="button"
            onClick={() => {
              clearAllTimeouts();
              playGateOpen();
              onComplete();
            }}
            aria-label="Lewati ritual dan masuk ke portal"
            className="fixed left-4 top-4 sm:left-5 sm:top-5 z-30 inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#2A7A53]/65 bg-[#0D1A13]/90 px-3.5 py-2 text-xs font-mono tracking-wider text-[#6EE7B7] backdrop-blur-md transition-colors hover:border-[#6EE7B7] hover:bg-[#1D563A] hover:text-[#E7ECE8]"
          >
            <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
            <span>MASUK PORTAL</span>
          </button>

          <button
            type="button"
            onClick={toggleSound}
            aria-label={soundEnabled ? 'Nonaktifkan suara' : 'Aktifkan suara'}
            className="fixed right-4 top-4 sm:right-5 sm:top-5 z-30 inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#BFC8C1]/25 bg-[#080B09]/85 px-3.5 py-2 text-xs font-mono tracking-wider text-[#BFC8C1] backdrop-blur-md transition-colors hover:border-[#2A7A53] hover:text-[#E7ECE8]"
          >
            {soundEnabled ? (
              <>
                <Volume2 className="h-3.5 w-3.5 text-[#2A7A53]" aria-hidden="true" />
                <span>SOUND ON</span>
              </>
            ) : (
              <>
                <VolumeX className="h-3.5 w-3.5 text-[#7E8982]" aria-hidden="true" />
                <span>SOUND OFF</span>
              </>
            )}
          </button>

          {/* Center Ritual Mini-Game Stage */}
          <div className="relative z-20 flex min-h-full w-full items-center justify-center px-4 py-16 sm:px-5 sm:py-12">
            <motion.div
              animate={{
                opacity: phase === 'parting' ? 0 : 1,
                scale: phase === 'parting' ? 1.1 : phase === 'igniting' ? 1.03 : 1,
                x: shakeStage && !shouldReduceMotion ? [-6, 6, -4, 4, 0] : 0,
              }}
              transition={{ duration: shakeStage ? 0.35 : 0.65, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col items-center text-center max-w-lg w-full"
            >
              {/* Trial Header Badge */}
              <p className="mb-2 text-[11px] font-mono tracking-[0.22em] text-[#2A7A53]">
                {phase === 'aligning'
                  ? `UJIAN I · PENYELARASAN SEGEL (${lockedCount}/2)`
                  : phase === 'feeding'
                  ? `UJIAN II · BERI ENERGI NAGA (${fedCount}/${MAX_ENERGY})`
                  : 'GERBANG TERBUKA'}
              </p>

              {/* STAGE I: SEAL ALIGNMENT */}
              {phase === 'aligning' && (
                <>
                  <div className="relative flex h-64 w-64 sm:h-80 sm:w-80 items-center justify-center my-2">
                  <div className="pointer-events-none absolute -top-4 left-1/2 -translate-x-1/2 flex flex-col items-center">
                    <div className="h-3 w-3 rotate-45 border border-[#2A7A53] bg-[#10251B]" />
                  </div>

                  <motion.button
                    type="button"
                    onClick={rotateOuter}
                    disabled={outerLocked}
                    aria-label="Putar Cincin Luar"
                    animate={{ rotate: outerAngle }}
                    transition={{ type: 'spring', stiffness: 220, damping: 22 }}
                    className={`absolute inset-1 rounded-full border-2 transition-colors ${
                      outerLocked
                        ? 'border-[#2A7A53] shadow-[0_0_24px_rgba(42,122,83,0.45)] cursor-default'
                        : 'border-[#BFC8C1]/35 hover:border-[#BFC8C1]/75 cursor-pointer'
                    }`}
                  >
                    <span
                      className={`absolute -top-2.5 left-1/2 -translate-x-1/2 flex h-5 w-5 items-center justify-center rounded-full border text-[10px] ${
                        outerLocked
                          ? 'border-[#E7ECE8] bg-[#2A7A53] text-[#E7ECE8]'
                          : 'border-[#2A7A53] bg-[#080B09] text-[#E7ECE8]'
                      }`}
                    >
                      ◆
                    </span>
                  </motion.button>

                  <motion.button
                    type="button"
                    onClick={rotateInner}
                    disabled={innerLocked}
                    aria-label="Putar Cincin Dalam"
                    animate={{ rotate: innerAngle }}
                    transition={{ type: 'spring', stiffness: 220, damping: 22 }}
                    className={`absolute inset-8 rounded-full border-2 border-dashed transition-colors ${
                      innerLocked
                        ? 'border-[#2A7A53] shadow-[0_0_20px_rgba(42,122,83,0.45)] cursor-default'
                        : 'border-[#BFC8C1]/40 hover:border-[#BFC8C1]/75 cursor-pointer'
                    }`}
                  >
                    <span
                      className={`absolute -top-2.5 left-1/2 -translate-x-1/2 flex h-5 w-5 items-center justify-center rounded-full border text-[10px] ${
                        innerLocked
                          ? 'border-[#E7ECE8] bg-[#2A7A53] text-[#E7ECE8]'
                          : 'border-[#2A7A53] bg-[#080B09] text-[#E7ECE8]'
                      }`}
                    >
                      ◈
                    </span>
                  </motion.button>

                  <div className="relative z-20 h-40 w-40 sm:h-44 sm:w-44 overflow-hidden rounded-full border border-[#BFC8C1]/25 bg-[#080B09]">
                    <img
                      src={DRAEVEN_LOGO_URL}
                      alt="Logo DRAEVEN'S ENTERTAINMENT"
                      className="h-full w-full object-cover scale-105 pointer-events-none"
                    />
                    <div className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle,transparent_54%,rgba(8,11,9,0.86)_100%)]" />
                    <div className="pointer-events-none absolute inset-0 flex items-end justify-center pb-3 bg-[#080B09]/35">
                      <Lock className="h-4 w-4 text-[#BFC8C1]" aria-hidden="true" />
                    </div>
                  </div>
                </div>

                <div className="mt-4 w-full space-y-3">
                  <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#E7ECE8]">
                    SELARASKAN SEGEL GERBANG
                  </h2>
                  <p className="mx-auto max-w-md text-xs sm:text-sm leading-relaxed text-[#BFC8C1]/85">
                    Putar Cincin Luar (◆) dan Cincin Dalam (◈) hingga keduanya terkunci di puncak
                    atas untuk memanggil naga penjaga.
                  </p>
                  <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={rotateOuter}
                      disabled={outerLocked}
                      className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium tracking-wider transition-colors whitespace-nowrap ${
                        outerLocked
                          ? 'border-[#2A7A53]/60 bg-[#10251B] text-[#2A7A53]'
                          : 'border-[#BFC8C1]/30 bg-[#0D1310] text-[#E7ECE8] hover:border-[#2A7A53]'
                      }`}
                    >
                      <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{outerLocked ? 'CINCIN LUAR TERKUNCI' : 'PUTAR CINCIN LUAR ◆'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={rotateInner}
                      disabled={innerLocked}
                      className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium tracking-wider transition-colors whitespace-nowrap ${
                        innerLocked
                          ? 'border-[#2A7A53]/60 bg-[#10251B] text-[#2A7A53]'
                          : 'border-[#BFC8C1]/30 bg-[#0D1310] text-[#E7ECE8] hover:border-[#2A7A53]'
                      }`}
                    >
                      <RotateCw className="h-3.5 w-3.5 -scale-x-100" aria-hidden="true" />
                      <span>{innerLocked ? 'CINCIN DALAM TERKUNCI' : 'PUTAR CINCIN DALAM ◈'}</span>
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* STAGE II & UNSEALING: ANIMATED DRAGON GUARDIAN FEEDING MINI-GAME */}
            {phase !== 'aligning' && (
              <div className="w-full flex flex-col items-center">
                <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#E7ECE8] mb-1">
                  {phase === 'feeding' ? 'BANGKITKAN NAGA PENJAGA' : 'NAGA PENJAGA BANGKIT'}
                </h2>

                {/* 5-Segment Dragon Energy Bar */}
                <div className="w-full max-w-sm mt-2 mb-1">
                  <div className="flex items-center justify-between text-[11px] font-mono tracking-wider text-[#BFC8C1] mb-1.5">
                    <span>ENERGI RESONANCE NAGA</span>
                    <span className="text-[#6EE7B7] tabular-nums">
                      {fedCount} / {MAX_ENERGY}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {Array.from({ length: MAX_ENERGY }).map((_, idx) => {
                      const active = idx < fedCount;
                      return (
                        <div
                          key={idx}
                          className={`h-2.5 rounded-full border transition-all duration-300 ${
                            active
                              ? 'border-[#6EE7B7] bg-gradient-to-r from-[#2A7A53] to-[#6EE7B7] shadow-[0_0_12px_rgba(52,211,153,0.65)]'
                              : 'border-[#BFC8C1]/20 bg-[#0D1310]'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Animated Dragon */}
                <DragonGuardian
                  mood={dragonMood}
                  energyCount={fedCount}
                  maxEnergy={MAX_ENERGY}
                />

                {/* Interactive Orb Feeding Arena */}
                {phase === 'feeding' ? (
                  <>
                    <div
                      className="relative w-full h-48 sm:h-52 rounded-2xl border border-[#BFC8C1]/20 bg-[#090E0B]/85 backdrop-blur-md overflow-hidden shadow-[inset_0_0_32px_rgba(16,37,27,0.65)]"
                      aria-label="Area Energi Makanan Naga"
                    >
                      <div className="pointer-events-none absolute inset-x-0 top-2 text-[10px] font-mono tracking-[0.18em] text-[#7E8982]/85">
                        KETUK KRISTAL & API HIJAU · HINDARI BAYANGAN
                      </div>

                      {/* Projectiles flying from tapped orbs up to Dragon */}
                      <AnimatePresence>
                        {flyingSparks.map((spark) => (
                          <motion.div
                            key={`spark-${spark.id}`}
                            initial={{
                              left: `${spark.startX}%`,
                              top: `${spark.startY}%`,
                              scale: 1,
                              opacity: 1,
                            }}
                            animate={{
                              left: '50%',
                              top: '-18%',
                              scale: 0.45,
                              opacity: 0,
                            }}
                            transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-20 h-6 w-6 rounded-full bg-[#6EE7B7] shadow-[0_0_24px_6px_rgba(52,211,153,0.9)]"
                          />
                        ))}
                      </AnimatePresence>

                      {/* Spawned Interactive Orbs */}
                      <AnimatePresence>
                        {orbs.map((orb) => {
                          const isHazard = orb.kind === 'racun';
                          return (
                            <motion.button
                              key={orb.id}
                              type="button"
                              onClick={() => handleOrbClick(orb)}
                              initial={{ scale: 0.3, opacity: 0 }}
                              animate={
                                shouldReduceMotion
                                  ? { scale: 1, opacity: 1 }
                                  : {
                                      scale: [0.95, 1.06, 0.95],
                                      opacity: 1,
                                      y: [0, -6, 0],
                                    }
                              }
                              exit={{ scale: 0.2, opacity: 0 }}
                              transition={{
                                scale: { duration: 1.5, repeat: Infinity, ease: 'easeInOut' },
                                y: { duration: 1.8, repeat: Infinity, ease: 'easeInOut' },
                                opacity: { duration: 0.2 },
                              }}
                              style={{ left: `${orb.x}%`, top: `${orb.y}%` }}
                              aria-label={
                                isHazard
                                  ? 'Racun Bayangan — jangan diketuk'
                                  : `Berikan ${orb.label} ke naga`
                              }
                              className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center min-h-[54px] min-w-[54px] px-2.5 py-1.5 rounded-2xl border backdrop-blur-sm cursor-pointer transition-transform active:scale-90 ${
                                isHazard
                                  ? 'border-red-500/60 bg-red-950/80 text-red-200 shadow-[0_0_18px_rgba(239,68,68,0.45)] hover:border-red-400'
                                  : 'border-[#6EE7B7]/75 bg-[#10251B]/90 text-[#E7ECE8] shadow-[0_0_22px_rgba(52,211,153,0.45)] hover:border-[#6EE7B7] hover:bg-[#1D563A]'
                              }`}
                            >
                              {orb.kind === 'kristal' && (
                                <Gem className="h-4 w-4 text-[#6EE7B7]" aria-hidden="true" />
                              )}
                              {orb.kind === 'api' && (
                                <Flame className="h-4 w-4 text-[#34D399]" aria-hidden="true" />
                              )}
                              {orb.kind === 'esensi' && (
                                <Sparkles className="h-4 w-4 text-[#A7F3D0]" aria-hidden="true" />
                              )}
                              {orb.kind === 'racun' && (
                                <Skull className="h-4 w-4 text-red-400" aria-hidden="true" />
                              )}
                              <span className="mt-0.5 text-[10px] font-mono tracking-tight whitespace-nowrap">
                                {orb.label}
                              </span>
                            </motion.button>
                          );
                        })}
                      </AnimatePresence>
                    </div>

                    {/* Live Feedback Status */}
                    <p
                      role="status"
                      className={`mt-3 mx-auto max-w-md rounded-xl border px-4 py-2 text-xs transition-colors ${
                        isPenaltyFeedback
                          ? 'border-amber-400/40 bg-amber-950/40 text-amber-100'
                          : 'border-[#2A7A53]/40 bg-[#10251B]/70 text-[#BFC8C1]'
                      }`}
                    >
                      {feedback}
                    </p>
                  </>
                ) : (
                  <p className="mt-3 text-sm text-[#6EE7B7]">
                    Gerbang DRAEVEN terbuka. Memasuki The World Beneath...
                  </p>
                )}
              </div>
            )}
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
