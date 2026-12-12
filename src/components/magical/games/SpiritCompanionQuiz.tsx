import { useEffect, useState } from 'react';
import { ArrowRight, RotateCcw, Shield, Sparkles } from 'lucide-react';
import {
  MYTH_SPIRITS,
  SPIRIT_QUIZ_QUESTIONS,
  saveSpiritBond,
  type MythSpirit,
  type SpiritBondState,
  type SpiritId,
} from '../../../data/magicalGamesData';
import { SpiritEmblemSvg } from './SpiritEmblemSvg';
import { useSound } from '../../../audio/SoundContext';

interface SpiritCompanionQuizProps {
  currentBond: SpiritBondState | null;
  onSpiritBonded: (bond: SpiritBondState) => void;
  onGoToInteraction: () => void;
}

export function SpiritCompanionQuiz({
  currentBond,
  onSpiritBonded,
  onGoToInteraction,
}: SpiritCompanionQuizProps) {
  const { playClick, playGateOpen } = useSound();
  const [stepIndex, setStepIndex] = useState(0);
  const [scores, setScores] = useState<Record<SpiritId, number>>({
    fenrir: 0,
    phoenix: 0,
    qilin: 0,
    kitsune: 0,
    griffin: 0,
    leviathan: 0,
  });
  const [resultSpirit, setResultSpirit] = useState<MythSpirit | null>(() =>
    currentBond ? MYTH_SPIRITS[currentBond.spiritId] : null
  );

  useEffect(() => {
    if (currentBond && !resultSpirit) {
      setResultSpirit(MYTH_SPIRITS[currentBond.spiritId]);
    }
  }, [currentBond, resultSpirit]);

  const currentQuestion = SPIRIT_QUIZ_QUESTIONS[stepIndex];

  const handleChooseOption = (
    optionScores: Partial<Record<SpiritId, number>>
  ) => {
    playClick();
    const updated = { ...scores };
    (Object.keys(optionScores) as SpiritId[]).forEach((id) => {
      updated[id] = (updated[id] ?? 0) + (optionScores[id] ?? 0);
    });
    setScores(updated);

    if (stepIndex + 1 < SPIRIT_QUIZ_QUESTIONS.length) {
      setStepIndex(stepIndex + 1);
      return;
    }

    // Calculate winner spirit
    const sorted = (Object.entries(updated) as Array<[SpiritId, number]>).sort(
      (a, b) => b[1] - a[1]
    );
    const bestScore = sorted[0][1];
    const tied = sorted.filter(([, val]) => val === bestScore).map(([id]) => id);
    const pickedId = tied[Math.floor(Math.random() * tied.length)];
    const chosenSpirit = MYTH_SPIRITS[pickedId];

    const newBond: SpiritBondState = {
      spiritId: pickedId,
      bondXp: 15,
      bondLevel: 1,
      mood: 'Baru Terpanggil',
      offeringsCount: 0,
      discoveredAt: new Date().toISOString(),
    };
    saveSpiritBond(newBond);
    onSpiritBonded(newBond);
    setResultSpirit(chosenSpirit);
    playGateOpen();
  };

  const handleRetake = () => {
    playClick();
    setResultSpirit(null);
    setStepIndex(0);
    setScores({
      fenrir: 0,
      phoenix: 0,
      qilin: 0,
      kitsune: 0,
      griffin: 0,
      leviathan: 0,
    });
  };

  if (resultSpirit) {
    return (
      <div className="rounded-2xl border border-[#2A7A53]/55 bg-gradient-to-b from-[#10251B]/60 to-[#0B110E] p-6 sm:p-8 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 flex flex-col items-center justify-center rounded-2xl border border-[#BFC8C1]/15 bg-[#080B09] p-6">
            <SpiritEmblemSvg spiritId={resultSpirit.id} accentColor={resultSpirit.accentColor} />
            <p className="mt-3 text-[11px] font-mono tracking-[0.18em] text-[#6EE7B7]">
              HEWAN MITOLOGI PENDAMPINGMU
            </p>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#6EE7B7]">
              <span>{resultSpirit.species}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#BFC8C1]">{resultSpirit.element}</span>
            </div>

            <h2 className="font-serif text-3xl sm:text-4xl text-[#E7ECE8]">
              {resultSpirit.name}
            </h2>
            <p className="font-serif italic text-lg text-[#BFC8C1]">{resultSpirit.title}</p>

            <p className="text-sm leading-relaxed text-[#E7ECE8]/90">{resultSpirit.lore}</p>

            <div className="rounded-xl border border-[#BFC8C1]/15 bg-[#080B09] p-4 space-y-1.5">
              <p className="text-[11px] font-mono tracking-[0.14em] text-[#2A7A53]">
                KARAKTER VOKAL &amp; AURA PANGGUNG
              </p>
              <p className="text-xs sm:text-sm text-[#BFC8C1]">{resultSpirit.vocalTrait}</p>
            </div>

            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  playClick();
                  onGoToInteraction();
                }}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-[#2A7A53] bg-[#1D563A] px-6 py-3 text-xs font-medium tracking-[0.14em] text-[#E7ECE8] hover:bg-[#2A7A53]"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>INTERAKSI DENGAN {resultSpirit.name}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={handleRetake}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-5 py-3 text-xs font-medium tracking-[0.12em] text-[#BFC8C1] hover:border-[#2A7A53] hover:text-[#E7ECE8]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>ULANGI KUIS ROH</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#BFC8C1]/18 bg-[#0D1310] p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#BFC8C1]/12 pb-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-mono tracking-[0.2em] text-[#2A7A53]">
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            <span>RITUAL PEMANGGILAN ROH MITOLOGI</span>
          </p>
          <h2 className="mt-1 font-serif text-2xl sm:text-3xl text-[#E7ECE8]">
            Kuis Roh Pendamping
          </h2>
        </div>

        <span className="font-mono text-xs tabular-nums text-[#6EE7B7]">
          PERTANYAAN 0{stepIndex + 1} / 0{SPIRIT_QUIZ_QUESTIONS.length}
        </span>
      </div>

      {/* Progress Bar */}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#080B09]">
        <div
          className="h-full bg-[#2A7A53] transition-all duration-300"
          style={{
            width: `${((stepIndex + 1) / SPIRIT_QUIZ_QUESTIONS.length) * 100}%`,
          }}
        />
      </div>

      <p className="font-serif text-xl sm:text-2xl leading-snug text-[#E7ECE8]">
        {currentQuestion.prompt}
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {currentQuestion.options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => handleChooseOption(opt.scores)}
            className="flex flex-col justify-between rounded-xl border border-[#BFC8C1]/15 bg-[#080B09] p-5 text-left transition-colors hover:border-[#2A7A53] hover:bg-[#10251B]/55"
          >
            <span className="text-sm leading-relaxed text-[#E7ECE8]">{opt.label}</span>
            <span className="mt-3 text-[11px] font-mono tracking-wider text-[#6EE7B7]">
              {opt.sublabel}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
