import { useEffect, useRef, useState } from 'react';
import { Flame, RotateCcw, Shield, Sparkles, Zap } from 'lucide-react';
import {
  POWER_PROFILES,
  type PowerProfile,
} from '../../../data/magicalGamesData';
import { useSound } from '../../../audio/SoundContext';
import { useFirebaseSession } from '../../../firebase/FirebaseContext';

type TrialPhase = 'TITLE_MENU' | 'PHASE_1_RUNES' | 'PHASE_2_TIMING' | 'PHASE_3_OATH' | 'RESULT';

type ElementKey = 'fire' | 'shadow' | 'frost' | 'storm' | 'chrono' | 'obsidian';

const RUNE_ELEMENTS: Array<{
  key: ElementKey;
  label: string;
  symbol: string;
  color: string;
}> = [
  { key: 'fire', label: 'Bara Api', symbol: '△', color: '#34D399' },
  { key: 'shadow', label: 'Bayangan', symbol: '☾', color: '#A78BFA' },
  { key: 'frost', label: 'Kristal Es', symbol: '❄', color: '#38BDF8' },
  { key: 'storm', label: 'Gelombang', symbol: '⚡', color: '#F59E0B' },
  { key: 'chrono', label: 'Gema Waktu', symbol: '◎', color: '#6EE7B7' },
  { key: 'obsidian', label: 'Gravitasi', symbol: '◆', color: '#BFC8C1' },
];

export function PowerDiscoveryGame() {
  const { playClick, playFeed, playGateOpen, playLock } = useSound();
  const { powerProfile, updatePowerProfile } = useFirebaseSession();
  const [phase, setPhase] = useState<TrialPhase>(() => (powerProfile ? 'RESULT' : 'TITLE_MENU'));

  // Scores per element collected across the 3 interactive stages
  const [tally, setTally] = useState<Record<ElementKey, number>>({
    fire: 0,
    shadow: 0,
    frost: 0,
    storm: 0,
    chrono: 0,
    obsidian: 0,
  });

  // Phase 1: Live rune tapping arena (catch 8 runes)
  const [catches, setCatches] = useState(0);
  const [visibleRunes, setVisibleRunes] = useState<
    Array<{ uid: number; key: ElementKey; x: number; y: number }>
  >([]);
  const nextUidRef = useRef(1);

  // Phase 2: 3 Timing Rounds
  const [timingRound, setTimingRound] = useState(1);
  const [timingNeedle, setTimingNeedle] = useState(50);
  const needleDirRef = useRef(1);
  const [precisionHits, setPrecisionHits] = useState(0);

  const [revealedPower, setRevealedPower] = useState<PowerProfile | null>(powerProfile);

  useEffect(() => {
    if (powerProfile) {
      setRevealedPower(powerProfile);
      setPhase((prev) => (prev === 'TITLE_MENU' ? 'RESULT' : prev));
    }
  }, [powerProfile]);

  // Spawn runes during Phase 1
  useEffect(() => {
    if (phase !== 'PHASE_1_RUNES') return;

    const spawnBatch = () => {
      const items = Array.from({ length: 4 }, () => {
        const picked = RUNE_ELEMENTS[Math.floor(Math.random() * RUNE_ELEMENTS.length)];
        return {
          uid: nextUidRef.current++,
          key: picked.key,
          x: 12 + Math.random() * 76,
          y: 16 + Math.random() * 68,
        };
      });
      setVisibleRunes(items);
    };

    spawnBatch();
    const interval = window.setInterval(spawnBatch, 1800);
    return () => window.clearInterval(interval);
  }, [phase]);

  // Animate timing needle in Phase 2
  useEffect(() => {
    if (phase !== 'PHASE_2_TIMING') return;
    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(40, now - last);
      last = now;
      const speed = 0.08 + timingRound * 0.035;
      setTimingNeedle((prev) => {
        let next = prev + needleDirRef.current * dt * speed;
        if (next >= 100) {
          next = 100;
          needleDirRef.current = -1;
        } else if (next <= 0) {
          next = 0;
          needleDirRef.current = 1;
        }
        return next;
      });
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [phase, timingRound]);

  const startTrial = () => {
    playClick();
    setTally({ fire: 0, shadow: 0, frost: 0, storm: 0, chrono: 0, obsidian: 0 });
    setCatches(0);
    setTimingRound(1);
    setPrecisionHits(0);
    setPhase('PHASE_1_RUNES');
  };

  const handleCatchRune = (uid: number, key: ElementKey) => {
    playFeed(Math.min(5, catches + 1));
    setVisibleRunes((prev) => prev.filter((r) => r.uid !== uid));
    setTally((prev) => ({ ...prev, [key]: prev[key] + 2 }));

    const nextCount = catches + 1;
    setCatches(nextCount);
    if (nextCount >= 7) {
      playLock();
      setPhase('PHASE_2_TIMING');
    }
  };

  const handleStopNeedle = () => {
    const exactCenter = Math.abs(timingNeedle - 50) <= 14;
    const nearCenter = Math.abs(timingNeedle - 50) <= 28;

    setTally((prev) => ({
      ...prev,
      chrono: prev.chrono + (exactCenter ? 3 : 0),
      frost: prev.frost + (nearCenter ? 2 : 0),
      fire: prev.fire + (!nearCenter ? 2 : 0),
      storm: prev.storm + (!exactCenter ? 1 : 0),
    }));

    if (exactCenter) {
      playGateOpen();
      setPrecisionHits((h) => h + 1);
    } else {
      playClick();
    }

    if (timingRound >= 3) {
      setPhase('PHASE_3_OATH');
    } else {
      setTimingRound((r) => r + 1);
    }
  };

  const handleFinalOath = (boost: Partial<Record<ElementKey, number>>) => {
    playGateOpen();
    const finalScores = { ...tally };
    (Object.keys(boost) as ElementKey[]).forEach((k) => {
      finalScores[k] = (finalScores[k] ?? 0) + (boost[k] ?? 0);
    });

    const sorted = (Object.entries(finalScores) as Array<[ElementKey, number]>).sort(
      (a, b) => b[1] - a[1]
    );
    const winningKey = sorted[0][0];
    const profile = POWER_PROFILES[winningKey] ?? POWER_PROFILES.chrono;

    updatePowerProfile(profile);
    setRevealedPower(profile);
    setPhase('RESULT');
  };

  if (phase === 'TITLE_MENU') {
    return (
      <div className="rounded-2xl border border-[#BFC8C1]/18 bg-[#0D1310] p-6 sm:p-10 space-y-6">
        <div className="max-w-2xl space-y-3">
          <p className="inline-flex items-center gap-1.5 text-xs font-mono tracking-[0.2em] text-[#2A7A53]">
            <Zap className="h-4 w-4" aria-hidden="true" />
            <span>ARENA KEBANGKITAN KEKUATAN</span>
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#E7ECE8]">
            Uji &amp; Temukan Jenis Kekuatanmu
          </h2>
          <p className="text-sm sm:text-base leading-relaxed text-[#BFC8C1]/85">
            Ikuti permainan 3 babak untuk mengukur insting elemen, presisi kendali frekuensi, dan
            keputusan taktis demi membangkitkan kekuatan rahasia yang tersembunyi di dalam jiwamu.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl border border-[#BFC8C1]/15 bg-[#080B09] p-4">
            <p className="font-mono text-[#6EE7B7]">BABAK 01 · TANGKAP RUNE</p>
            <p className="mt-1 text-[#BFC8C1]">
              Sentuh 7 segel energi elemen yang memanggilmu paling kuat di arena.
            </p>
          </div>
          <div className="rounded-xl border border-[#BFC8C1]/15 bg-[#080B09] p-4">
            <p className="font-mono text-[#6EE7B7]">BABAK 02 · PRESISI NADA</p>
            <p className="mt-1 text-[#BFC8C1]">
              Hentikan jarum frekuensi tepat di titik tengah dalam 3 putaran beruntun.
            </p>
          </div>
          <div className="rounded-xl border border-[#BFC8C1]/15 bg-[#080B09] p-4">
            <p className="font-mono text-[#6EE7B7]">BABAK 03 · SUMPAH PANGGUNG</p>
            <p className="mt-1 text-[#BFC8C1]">
              Tentukan caramu berdiri di ambang Gerbang Nol untuk mengungkap elemen inti.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={startTrial}
          className="inline-flex min-h-[48px] items-center gap-2.5 rounded-xl border border-[#2A7A53] bg-[#1D563A] px-7 py-3 text-xs font-medium tracking-[0.16em] text-[#E7ECE8] hover:bg-[#2A7A53]"
        >
          <Flame className="h-4 w-4" aria-hidden="true" />
          <span>MULAI PERMAINAN</span>
        </button>
      </div>
    );
  }

  if (phase === 'PHASE_1_RUNES') {
    return (
      <div className="rounded-2xl border border-[#2A7A53]/50 bg-[#0B110E] p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#BFC8C1]/12 pb-3">
          <div>
            <p className="text-xs font-mono tracking-[0.18em] text-[#6EE7B7]">
              BABAK 01 / 03 · PENARIKAN RUNE ELEMEN
            </p>
            <h3 className="font-serif text-2xl text-[#E7ECE8]">
              Pilih &amp; Tangkap 7 Rune yang Memanggilmu
            </h3>
          </div>
          <span className="font-mono text-sm tabular-nums text-[#E7ECE8]">
            TERTANGKAP: {catches} / 7
          </span>
        </div>

        <div className="relative h-80 sm:h-96 w-full overflow-hidden rounded-2xl border border-[#BFC8C1]/15 bg-[radial-gradient(circle_at_center,rgba(29,86,58,0.22),#060807_75%)]">
          {visibleRunes.map((r) => {
            const spec = RUNE_ELEMENTS.find((x) => x.key === r.key)!;
            return (
              <button
                key={r.uid}
                type="button"
                onClick={() => handleCatchRune(r.uid, r.key)}
                style={{
                  left: `${r.x}%`,
                  top: `${r.y}%`,
                  borderColor: spec.color,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex h-16 w-16 sm:h-20 sm:w-20 flex-col items-center justify-center rounded-full border-2 bg-[#080B09]/90 shadow-[0_0_24px_rgba(0,0,0,0.8)] transition-transform hover:scale-110 active:scale-95"
              >
                <span className="text-xl" style={{ color: spec.color }}>
                  {spec.symbol}
                </span>
                <span className="text-[9px] font-mono text-[#E7ECE8]">{spec.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (phase === 'PHASE_2_TIMING') {
    return (
      <div className="rounded-2xl border border-[#2A7A53]/50 bg-[#0B110E] p-6 sm:p-10 space-y-6 text-center">
        <div className="space-y-2">
          <p className="text-xs font-mono tracking-[0.2em] text-[#6EE7B7]">
            BABAK 02 / 03 · UJI KENDALI FREKUENSI ({timingRound} / 3)
          </p>
          <h3 className="font-serif text-3xl text-[#E7ECE8]">
            Hentikan Jarum di Zona Tengah!
          </h3>
          <p className="text-xs text-[#BFC8C1]/80">
            Presisi tengah membuktikan kekuatan tipe pengendalian; di luar zona menandakan kekuatan
            ledakan liar!
          </p>
        </div>

        <div className="mx-auto max-w-xl py-6 space-y-4">
          <div className="relative h-10 w-full overflow-hidden rounded-xl border border-[#BFC8C1]/25 bg-[#080B09]">
            <div
              className="absolute inset-y-0 bg-[#1D563A]/60 border-x-2 border-[#6EE7B7]"
              style={{ left: '36%', width: '28%' }}
            />
            <div
              className="absolute inset-y-0 w-2 bg-[#FFFFFF] shadow-[0_0_16px_#6EE7B7]"
              style={{ left: `calc(${timingNeedle}% - 4px)` }}
            />
          </div>

          <p className="font-mono text-xs text-[#7E8982] tabular-nums">
            Hentikan Presisi Berhasil: {precisionHits} kali
          </p>
        </div>

        <button
          type="button"
          onClick={handleStopNeedle}
          className="inline-flex min-h-[52px] items-center justify-center rounded-xl border border-[#6EE7B7] bg-[#1D563A] px-10 py-3 text-sm font-medium tracking-[0.14em] text-[#E7ECE8] hover:bg-[#2A7A53]"
        >
          KUNCI FREKUENSI SEKARANG
        </button>
      </div>
    );
  }

  if (phase === 'PHASE_3_OATH') {
    return (
      <div className="rounded-2xl border border-[#BFC8C1]/18 bg-[#0D1310] p-6 sm:p-8 space-y-6">
        <div>
          <p className="text-xs font-mono tracking-[0.2em] text-[#6EE7B7]">
            BABAK 03 / 03 · SUMPAH TERAKHIR
          </p>
          <h3 className="mt-1 font-serif text-2xl sm:text-3xl text-[#E7ECE8]">
            Saat Gerbang Nol berguncang di tengah penampilan unit, apa tindakanmu?
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <button
            type="button"
            onClick={() => handleFinalOath({ obsidian: 4, chrono: 2 })}
            className="rounded-xl border border-[#BFC8C1]/15 bg-[#080B09] p-5 text-left hover:border-[#2A7A53]"
          >
            <p className="font-serif text-xl text-[#E7ECE8]">Berdiri Menjadi Jangkar Tim</p>
            <p className="mt-1.5 text-xs text-[#BFC8C1]/80">
              Menahan guncangan dengan nada dasar yang kokoh agar seluruh anggota tetap tenang.
            </p>
          </button>

          <button
            type="button"
            onClick={() => handleFinalOath({ fire: 4, storm: 2 })}
            className="rounded-xl border border-[#BFC8C1]/15 bg-[#080B09] p-5 text-left hover:border-[#2A7A53]"
          >
            <p className="font-serif text-xl text-[#E7ECE8]">Melepaskan Klimaks Energi Penuh</p>
            <p className="mt-1.5 text-xs text-[#BFC8C1]/80">
              Menjawab getaran gerbang dengan hentakan suara paling kuat dan berapi-api.
            </p>
          </button>

          <button
            type="button"
            onClick={() => handleFinalOath({ shadow: 4, frost: 2 })}
            className="rounded-xl border border-[#BFC8C1]/15 bg-[#080B09] p-5 text-left hover:border-[#2A7A53]"
          >
            <p className="font-serif text-xl text-[#E7ECE8]">Membelokkan Ilusi &amp; Mengunci Tempo</p>
            <p className="mt-1.5 text-xs text-[#BFC8C1]/80">
              Menguasai atmosfer panggung secara halus hingga setiap mata terhipnotis.
            </p>
          </button>

          <button
            type="button"
            onClick={() => handleFinalOath({ chrono: 4, frost: 2 })}
            className="rounded-xl border border-[#BFC8C1]/15 bg-[#080B09] p-5 text-left hover:border-[#2A7A53]"
          >
            <p className="font-serif text-xl text-[#E7ECE8]">Menyelaraskan Semua Frekuensi</p>
            <p className="mt-1.5 text-xs text-[#BFC8C1]/80">
              Menyatukan suara tim menjadi satu gelombang harmoni yang mematahkan badai.
            </p>
          </button>
        </div>
      </div>
    );
  }

  // RESULT STATE
  const profile = revealedPower ?? POWER_PROFILES.chrono;
  return (
    <div className="rounded-2xl border border-[#2A7A53]/55 bg-gradient-to-b from-[#10251B]/55 to-[#0B110E] p-6 sm:p-8 space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-5 flex flex-col items-center justify-center rounded-2xl border border-[#BFC8C1]/15 bg-[#080B09] p-8 text-center">
          <div
            className="flex h-28 w-28 items-center justify-center rounded-full border-2 shadow-[0_0_35px_rgba(42,122,83,0.45)]"
            style={{ borderColor: profile.accentColor }}
          >
            <Sparkles className="h-12 w-12" style={{ color: profile.accentColor }} aria-hidden="true" />
          </div>
          <p className="mt-4 text-xs font-mono tracking-[0.18em]" style={{ color: profile.accentColor }}>
            {profile.element.toUpperCase()}
          </p>
          <p className="mt-1 font-serif text-2xl text-[#E7ECE8]">{profile.name}</p>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center gap-2 text-xs font-mono text-[#6EE7B7]">
            <Shield className="h-4 w-4" aria-hidden="true" />
            <span>JENIS KEKUATAN TERBANGKITKAN</span>
          </div>

          <h2 className="font-serif text-3xl sm:text-4xl text-[#E7ECE8]">{profile.rankTitle}</h2>
          <p className="text-sm sm:text-base leading-relaxed text-[#E7ECE8]/90">
            {profile.description}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-[#BFC8C1]/15 bg-[#080B09] p-4">
              <p className="font-mono text-[#6EE7B7]">JURUS KHAS</p>
              <p className="mt-1 text-[#E7ECE8]">{profile.signatureSkill}</p>
            </div>
            <div className="rounded-xl border border-[#BFC8C1]/15 bg-[#080B09] p-4">
              <p className="font-mono text-[#6EE7B7]">KARAKTER PANGGUNG</p>
              <p className="mt-1 text-[#E7ECE8]">{profile.stagePersona}</p>
            </div>
          </div>

          {/* 3 Metric Bars */}
          <div className="space-y-2.5 pt-1">
            {[
              { label: 'Daya Ledak', val: profile.metrics.power },
              { label: 'Kendali Teknik', val: profile.metrics.control },
              { label: 'Harmoni Dimensi', val: profile.metrics.harmony },
            ].map((m) => (
              <div key={m.label} className="space-y-1">
                <div className="flex justify-between text-[11px] font-mono tabular-nums text-[#BFC8C1]">
                  <span>{m.label}</span>
                  <span>{m.val} / 100</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#080B09]">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${m.val}%`, backgroundColor: profile.accentColor }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={startTrial}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-[#2A7A53] bg-[#1D563A] px-6 py-3 text-xs font-medium tracking-[0.14em] text-[#E7ECE8] hover:bg-[#2A7A53]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>MAIN LAGI / UJI ULANG KEKUATAN</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
