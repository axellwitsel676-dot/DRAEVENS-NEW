import { useEffect, useRef, useState } from 'react';
import { Flame, Heart, Moon, RotateCcw, Sparkles, Utensils } from 'lucide-react';
import { DragonGuardian, type DragonMood } from '../../DragonGuardian';
import {
  DEFAULT_DRAGON_STATE,
  type DragonState,
} from '../../../data/magicalGamesData';
import { useSound } from '../../../audio/SoundContext';
import { useFirebaseSession } from '../../../firebase/FirebaseContext';

const DRAGON_FOODS = [
  { id: 'crystal', label: 'Kristal Emerald', hungerGain: 22, resGain: 8, xp: 18 },
  { id: 'ember', label: 'Daging Bara', hungerGain: 32, resGain: 4, xp: 20 },
  { id: 'nectar', label: 'Nektar Kabut', hungerGain: 16, resGain: 15, xp: 16 },
];

const VARIANTS: Array<{ id: DragonState['variant']; label: string; glowClass: string }> = [
  { id: 'emerald', label: 'Penjaga Emerald', glowClass: 'from-[#10251B]/80 via-[#080B09] to-[#080B09]' },
  { id: 'silver', label: 'Wyvern Perak', glowClass: 'from-[#1F2933]/75 via-[#080B09] to-[#080B09]' },
  { id: 'crimson', label: 'Bara Obsidian', glowClass: 'from-[#3B1318]/75 via-[#080B09] to-[#080B09]' },
];

function getDragonStage(level: number): string {
  if (level >= 10) return 'SOVEREIGN NAGA AGUNG';
  if (level >= 6) return 'PENJAGA SAYAP PERAK';
  if (level >= 3) return 'NAGA REMAJA';
  return 'ANAK NAGA PURBA';
}

export function DragonCareGame() {
  const { playClick, playFeed, playGateOpen, playLock } = useSound();
  const { dragonState, updateDragonState } = useFirebaseSession();
  const [dragon, setDragon] = useState<DragonState>(() => dragonState);
  const [mood, setMood] = useState<DragonMood>('hungry');
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(dragonState.name);

  // Breath training mini-challenge state
  const [trainingActive, setTrainingActive] = useState(false);
  const [needlePos, setNeedlePos] = useState(50); // 0..100
  const needleDirRef = useRef(1);
  const moodTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    setDragon(dragonState);
    setNameInput(dragonState.name);
  }, [dragonState.name, dragonState.variant, dragonState.level]);

  const commitDragon = (next: DragonState) => {
    setDragon(next);
    updateDragonState(next);
  };

  useEffect(() => {
    if (!trainingActive) return;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(40, now - lastTime);
      lastTime = now;
      setNeedlePos((prev) => {
        let next = prev + needleDirRef.current * (dt * 0.14);
        if (next >= 100) {
          next = 100;
          needleDirRef.current = -1;
        } else if (next <= 0) {
          next = 0;
          needleDirRef.current = 1;
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [trainingActive]);

  useEffect(() => {
    return () => {
      if (moodTimeoutRef.current) window.clearTimeout(moodTimeoutRef.current);
    };
  }, []);

  const flashMood = (nextMood: DragonMood, ms = 1100) => {
    setMood(nextMood);
    if (moodTimeoutRef.current) window.clearTimeout(moodTimeoutRef.current);
    moodTimeoutRef.current = window.setTimeout(() => setMood('hungry'), ms);
  };

  const applyUpdate = (
    updater: (prev: DragonState) => {
      hunger?: number;
      affection?: number;
      resonance?: number;
      energy?: number;
      xpGain: number;
      log: string;
      cycleInc?: number;
    }
  ) => {
    const prev = dragon;
    const delta = updater(prev);
    const nextHunger = Math.max(0, Math.min(100, delta.hunger ?? prev.hunger));
    const nextAff = Math.max(0, Math.min(100, delta.affection ?? prev.affection));
    const nextRes = Math.max(0, Math.min(100, delta.resonance ?? prev.resonance));
    const nextEnergy = Math.max(0, Math.min(100, delta.energy ?? prev.energy));

    let totalXp = prev.xp + delta.xpGain;
    let nextLevel = prev.level;
    const needed = nextLevel * 80;
    if (totalXp >= needed) {
      totalXp -= needed;
      nextLevel += 1;
      playGateOpen();
    }

    commitDragon({
      ...prev,
      hunger: nextHunger,
      affection: nextAff,
      resonance: nextRes,
      energy: nextEnergy,
      xp: totalXp,
      level: nextLevel,
      cycles: prev.cycles + (delta.cycleInc ?? 0),
      logs: [delta.log, ...prev.logs].slice(0, 4),
    });
  };

  const handleFeed = (food: (typeof DRAGON_FOODS)[number]) => {
    if (dragon.energy < 8) {
      playClick();
      flashMood('hurt', 700);
      applyUpdate((prev) => ({
        xpGain: 0,
        log: `${prev.name} terlalu lelah! Biarkan beristirahat sebentar di sarang.`,
      }));
      return;
    }
    playFeed(Math.min(5, Math.floor(dragon.hunger / 20) + 1));
    flashMood('eating', 950);
    applyUpdate((prev) => ({
      hunger: prev.hunger + food.hungerGain,
      resonance: prev.resonance + food.resGain,
      energy: prev.energy - 5,
      xpGain: food.xp,
      log: `${prev.name} melahap ${food.label} (+${food.hungerGain} Kenyang, +${food.xp} XP).`,
    }));
  };

  const handlePet = () => {
    playClick();
    flashMood('eating', 800);
    applyUpdate((prev) => ({
      affection: prev.affection + 18,
      hunger: prev.hunger - 3,
      xpGain: 12,
      log: `Kamu mengusap sisik ${prev.name}. Ia mendengkur hangat (+18 Ikatan).`,
    }));
  };

  const handleRest = () => {
    playLock();
    flashMood('hungry', 700);
    applyUpdate((prev) => ({
      energy: prev.energy + 38,
      hunger: prev.hunger - 10,
      affection: prev.affection + 6,
      xpGain: 10,
      cycleInc: 1,
      log: `${prev.name} tertidur nyenyak di sarang kristal dan memasuki Siklus #${prev.cycles + 1}.`,
    }));
  };

  const handleTriggerBreathTrain = () => {
    if (!trainingActive) {
      if (dragon.energy < 15 || dragon.hunger < 15) {
        playClick();
        flashMood('hurt', 700);
        applyUpdate((prev) => ({
          xpGain: 0,
          log: `${prev.name} butuh cukup tenaga dan makanan sebelum latihan semburan api!`,
        }));
        return;
      }
      playClick();
      setTrainingActive(true);
      return;
    }

    // Stop needle & evaluate hit in center 35..65 zone
    setTrainingActive(false);
    const inSweetSpot = needlePos >= 35 && needlePos <= 65;
    if (inSweetSpot) {
      playGateOpen();
      flashMood('awakened', 1500);
      applyUpdate((prev) => ({
        resonance: prev.resonance + 24,
        affection: prev.affection + 10,
        energy: prev.energy - 14,
        hunger: prev.hunger - 10,
        xpGain: 35,
        log: `SEMPURNA! ${prev.name} menyemburkan api emerald penuh (+24 Resonance, +35 XP)!`,
      }));
    } else {
      playFeed(2);
      flashMood('eating', 850);
      applyUpdate((prev) => ({
        resonance: prev.resonance + 10,
        energy: prev.energy - 12,
        hunger: prev.hunger - 8,
        xpGain: 14,
        log: `${prev.name} menyemburkan percikan api ringan (+10 Resonance, +14 XP).`,
      }));
    }
  };

  const saveName = () => {
    const clean = nameInput.trim();
    if (clean) {
      commitDragon({ ...dragon, name: clean });
    }
    setIsEditingName(false);
  };

  const resetDragon = () => {
    playClick();
    commitDragon(DEFAULT_DRAGON_STATE);
    setNameInput(DEFAULT_DRAGON_STATE.name);
    setMood('hungry');
    setTrainingActive(false);
  };

  const xpNeeded = dragon.level * 80;
  const activeVariant = VARIANTS.find((v) => v.id === dragon.variant) ?? VARIANTS[0];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* SANCTUARY ARENA */}
        <div
          className={`lg:col-span-7 flex flex-col justify-between rounded-2xl border border-[#2A7A53]/50 bg-gradient-to-b ${activeVariant.glowClass} p-6 sm:p-8`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#BFC8C1]/12 pb-4">
            <div>
              <p className="text-[11px] font-mono tracking-[0.2em] text-[#6EE7B7]">
                {getDragonStage(dragon.level)} · LEVEL {dragon.level}
              </p>
              {isEditingName ? (
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="text"
                    value={nameInput}
                    maxLength={20}
                    onChange={(e) => setNameInput(e.target.value)}
                    className="rounded-lg border border-[#2A7A53] bg-[#080B09] px-3 py-1 text-base text-[#E7ECE8] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={saveName}
                    className="rounded-lg bg-[#1D563A] px-3 py-1.5 text-xs text-[#E7ECE8]"
                  >
                    Simpan
                  </button>
                </div>
              ) : (
                <div className="mt-1 flex items-center gap-3">
                  <h2 className="font-serif text-3xl text-[#E7ECE8]">{dragon.name}</h2>
                  <button
                    type="button"
                    onClick={() => {
                      setNameInput(dragon.name);
                      setIsEditingName(true);
                    }}
                    className="text-[11px] font-mono text-[#7E8982] underline hover:text-[#6EE7B7]"
                  >
                    Ubah Nama
                  </button>
                </div>
              )}
            </div>

            <div className="text-right font-mono text-xs tabular-nums">
              <p className="text-[#BFC8C1]">Siklus Sarang #{dragon.cycles}</p>
              <p className="text-[#6EE7B7]">
                XP: {dragon.xp} / {xpNeeded}
              </p>
            </div>
          </div>

          {/* Interactive Animated Dragon Display */}
          <div className="relative my-4 flex flex-col items-center justify-center rounded-xl border border-[#BFC8C1]/10 bg-[#070B09]/80 py-6">
            <DragonGuardian mood={mood} energyCount={dragon.resonance} maxEnergy={100} />

            {/* Live Training Bar when active */}
            {trainingActive && (
              <div className="mt-3 w-full max-w-sm px-4 space-y-2">
                <p className="text-center text-[11px] font-mono text-[#6EE7B7]">
                  TEKAN &quot;LEPASKAN SEMBURAN&quot; SAAT GARIS DI ZONA HIJAU!
                </p>
                <div className="relative h-5 w-full overflow-hidden rounded-full border border-[#BFC8C1]/25 bg-[#0B110E]">
                  <div
                    className="absolute inset-y-0 bg-[#2A7A53]/55 border-x border-[#6EE7B7]/60"
                    style={{ left: '35%', width: '30%' }}
                  />
                  <div
                    className="absolute inset-y-0 w-1.5 bg-[#E7ECE8] shadow-[0_0_10px_#6EE7B7]"
                    style={{ left: `calc(${needlePos}% - 3px)` }}
                  />
                </div>
              </div>
            )}

            <p className="mt-3 text-xs text-[#BFC8C1]/75">
              Status Naga:{' '}
              <span className="font-mono text-[#6EE7B7]">
                {mood === 'awakened'
                  ? 'SEMBURAN SEMPURNA'
                  : mood === 'eating'
                  ? 'SENANG & BERTUMBUH'
                  : mood === 'hurt'
                  ? 'BUTUH ISTIRAHAT'
                  : 'MENUNGGU INTERAKSI'}
              </span>
            </p>
          </div>

          {/* Dragon Variant Selector */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <div className="flex flex-wrap gap-2">
              {VARIANTS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    playClick();
                    commitDragon({ ...dragon, variant: v.id });
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-[11px] font-mono transition-colors ${
                    dragon.variant === v.id
                      ? 'border-[#2A7A53] bg-[#10251B] text-[#E7ECE8]'
                      : 'border-[#BFC8C1]/15 bg-[#080B09] text-[#BFC8C1]/75 hover:text-[#E7ECE8]'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={resetDragon}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#BFC8C1]/15 px-3 py-1.5 text-[11px] font-mono text-[#7E8982] hover:border-[#2A7A53] hover:text-[#E7ECE8]"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Reset Naga</span>
            </button>
          </div>
        </div>

        {/* METERS & CARE CONTROLS */}
        <div className="lg:col-span-5 flex flex-col justify-between space-y-5">
          {/* 4 Live Meters */}
          <div className="rounded-2xl border border-[#BFC8C1]/15 bg-[#0D1310] p-5 sm:p-6 space-y-4">
            <h3 className="font-serif text-xl text-[#E7ECE8] border-b border-[#BFC8C1]/10 pb-2">
              Kondisi &amp; Pertumbuhan Naga
            </h3>

            {[
              { label: 'Kenyang', value: dragon.hunger, color: '#34D399' },
              { label: 'Ikatan Jiwa', value: dragon.affection, color: '#6EE7B7' },
              { label: 'Resonance Api', value: dragon.resonance, color: '#10B981' },
              { label: 'Stamina Sarang', value: dragon.energy, color: '#BFC8C1' },
            ].map((stat) => (
              <div key={stat.label} className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono tabular-nums">
                  <span className="text-[#BFC8C1]">{stat.label}</span>
                  <span className="text-[#E7ECE8]">{stat.value} / 100</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#080B09] border border-[#BFC8C1]/12">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${stat.value}%`, backgroundColor: stat.color }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Care Actions */}
          <div className="rounded-2xl border border-[#BFC8C1]/15 bg-[#0D1310] p-5 sm:p-6 space-y-4">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-mono tracking-[0.14em] text-[#6EE7B7]">
              <Utensils className="h-3.5 w-3.5" aria-hidden="true" />
              <span>BERI MAKAN NAGA</span>
            </p>

            <div className="grid grid-cols-3 gap-2">
              {DRAGON_FOODS.map((food) => (
                <button
                  key={food.id}
                  type="button"
                  onClick={() => handleFeed(food)}
                  className="flex flex-col items-center justify-center rounded-xl border border-[#2A7A53]/45 bg-[#080B09] px-2 py-3 text-center transition-colors hover:border-[#6EE7B7] hover:bg-[#10251B]"
                >
                  <Sparkles className="h-4 w-4 text-[#6EE7B7]" aria-hidden="true" />
                  <span className="mt-1.5 text-[11px] font-medium text-[#E7ECE8]">
                    {food.label}
                  </span>
                  <span className="text-[10px] font-mono text-[#7E8982]">+{food.hungerGain}%</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={handlePet}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-4 py-2.5 text-xs font-medium text-[#E7ECE8] hover:border-[#6EE7B7]"
              >
                <Heart className="h-4 w-4 text-[#6EE7B7]" aria-hidden="true" />
                <span>Usap &amp; Sayangi</span>
              </button>

              <button
                type="button"
                onClick={handleRest}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-4 py-2.5 text-xs font-medium text-[#E7ECE8] hover:border-[#2A7A53]"
              >
                <Moon className="h-4 w-4 text-[#BFC8C1]" aria-hidden="true" />
                <span>Istirahat di Sarang</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleTriggerBreathTrain}
              className={`inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium tracking-[0.12em] transition-colors ${
                trainingActive
                  ? 'border-[#6EE7B7] bg-[#2A7A53] text-[#080B09]'
                  : 'border-[#2A7A53] bg-[#1D563A] text-[#E7ECE8] hover:bg-[#2A7A53]'
              }`}
            >
              <Flame className="h-4 w-4" aria-hidden="true" />
              <span>
                {trainingActive ? 'LEPASKAN SEMBURAN SEKARANG!' : 'LATIH SEMBURAN RESONANCE'}
              </span>
            </button>
          </div>

          {/* Activity Log */}
          <div className="rounded-2xl border border-[#BFC8C1]/15 bg-[#0B110E] p-4 space-y-2">
            <p className="text-[10px] font-mono tracking-[0.18em] text-[#7E8982]">
              CATATAN PENJAGAAN TERBARU
            </p>
            <ul className="space-y-1.5 text-xs text-[#BFC8C1]/85">
              {dragon.logs.map((entry, idx) => (
                <li
                  key={idx}
                  className={idx === 0 ? 'text-[#E7ECE8]' : 'text-[#7E8982]'}
                >
                  • {entry}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
