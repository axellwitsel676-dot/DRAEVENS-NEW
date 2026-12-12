import { useState } from 'react';
import {
  ArrowRight,
  Heart,
  MessageCircle,
  Music,
  Sparkles,
  Sun,
} from 'lucide-react';
import {
  MYTH_SPIRITS,
  saveSpiritBond,
  type SpiritBondState,
  type SpiritId,
} from '../../../data/magicalGamesData';
import { SpiritEmblemSvg } from './SpiritEmblemSvg';
import { useSound } from '../../../audio/SoundContext';

interface SpiritInteractionGameProps {
  bond: SpiritBondState | null;
  onBondChange: (next: SpiritBondState) => void;
  onGoToQuiz: () => void;
}

const OFFERINGS = [
  { id: 'dew', label: 'Embun Bulan', xp: 20, mood: 'Tenang & Bercahaya' },
  { id: 'ember', label: 'Bara Emerald', xp: 26, mood: 'Bersemangat Tinggi' },
  { id: 'incense', label: 'Kemenyan Perak', xp: 18, mood: 'Harmoni Penuh' },
];

export function SpiritInteractionGame({
  bond,
  onBondChange,
  onGoToQuiz,
}: SpiritInteractionGameProps) {
  const { playClick, playFeed, playGateOpen } = useSound();
  const [speechText, setSpeechText] = useState<string>(
    bond
      ? MYTH_SPIRITS[bond.spiritId].greetings[0]
      : 'Pilih atau panggil roh pendamping melalui kuis terlebih dahulu untuk membuka ruang interaksi.'
  );
  const [isReacting, setIsReacting] = useState(false);

  const triggerReaction = (message: string, xpGain: number, nextMood?: string) => {
    if (!bond) return;
    setIsReacting(true);
    window.setTimeout(() => setIsReacting(false), 520);
    setSpeechText(message);

    let nextXp = bond.bondXp + xpGain;
    let nextLevel = bond.bondLevel;
    const cap = nextLevel * 60;
    if (nextXp >= cap) {
      nextXp -= cap;
      nextLevel += 1;
      playGateOpen();
    } else {
      playFeed(2);
    }

    const updated: SpiritBondState = {
      ...bond,
      bondXp: nextXp,
      bondLevel: nextLevel,
      mood: nextMood ?? bond.mood,
      offeringsCount: bond.offeringsCount + (nextMood ? 1 : 0),
    };
    saveSpiritBond(updated);
    onBondChange(updated);
  };

  const quickSummonSpirit = (id: SpiritId) => {
    playGateOpen();
    const spirit = MYTH_SPIRITS[id];
    const fresh: SpiritBondState = {
      spiritId: id,
      bondXp: 10,
      bondLevel: 1,
      mood: 'Baru Dipanggil',
      offeringsCount: 0,
      discoveredAt: new Date().toISOString(),
    };
    saveSpiritBond(fresh);
    onBondChange(fresh);
    setSpeechText(spirit.greetings[0]);
  };

  if (!bond) {
    return (
      <div className="rounded-2xl border border-[#BFC8C1]/18 bg-[#0D1310] p-6 sm:p-8 space-y-6">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-mono tracking-[0.2em] text-[#2A7A53]">
            BELUM ADA ROH TERIKAT
          </p>
          <h2 className="font-serif text-3xl text-[#E7ECE8]">
            Panggil Roh Pendamping Terlebih Dahulu
          </h2>
          <p className="text-sm text-[#BFC8C1]/85 leading-relaxed">
            Kamu belum mengikuti kuis untuk menentukan hewan mitologi pendampingmu. Ikuti kuis
            ritual atau pilih salah satu roh di bawah ini untuk langsung berinteraksi.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            playClick();
            onGoToQuiz();
          }}
          className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-[#2A7A53] bg-[#1D563A] px-6 py-3 text-xs font-medium tracking-[0.14em] text-[#E7ECE8] hover:bg-[#2A7A53]"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span>IKUTI KUIS ROH PENDAMPING</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="border-t border-[#BFC8C1]/12 pt-5">
          <p className="text-xs font-mono text-[#7E8982] mb-3">
            ATAU PANGGIL LANGSUNG UNTUK UJI COBA:
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {(Object.values(MYTH_SPIRITS)).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => quickSummonSpirit(s.id)}
                className="rounded-xl border border-[#BFC8C1]/15 bg-[#080B09] p-3 text-left hover:border-[#2A7A53]"
              >
                <p className="text-[10px] font-mono" style={{ color: s.accentColor }}>
                  {s.element.split('&')[0]}
                </p>
                <p className="mt-1 font-serif text-sm text-[#E7ECE8]">{s.name}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const spirit = MYTH_SPIRITS[bond.spiritId];
  const cap = bond.bondLevel * 60;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* LEFT: INTERACTIVE SPIRIT SANCTUARY */}
      <div className="lg:col-span-6 flex flex-col justify-between rounded-2xl border border-[#2A7A53]/50 bg-gradient-to-b from-[#10251B]/55 to-[#080B09] p-6 sm:p-8 space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-[#BFC8C1]/12 pb-4">
          <div>
            <p className="text-[11px] font-mono tracking-[0.18em] text-[#6EE7B7]">
              IKATAN ROH LEVEL {bond.bondLevel} · {bond.mood.toUpperCase()}
            </p>
            <h2 className="mt-1 font-serif text-3xl text-[#E7ECE8]">{spirit.name}</h2>
            <p className="text-xs text-[#7E8982]">{spirit.species}</p>
          </div>
          <div className="text-right font-mono text-xs tabular-nums">
            <p className="text-[#BFC8C1]">
              {bond.bondXp} / {cap} XP
            </p>
            <p className="text-[#7E8982]">Sesajen: {bond.offeringsCount}</p>
          </div>
        </div>

        {/* Clickable Spirit Figure */}
        <button
          type="button"
          onClick={() => {
            const greet =
              spirit.greetings[Math.floor(Math.random() * spirit.greetings.length)];
            triggerReaction(greet, 10);
          }}
          className="group relative flex flex-col items-center justify-center rounded-2xl border border-[#BFC8C1]/12 bg-[#070B09]/85 py-6 transition-colors hover:border-[#2A7A53]"
        >
          <SpiritEmblemSvg
            spiritId={spirit.id}
            accentColor={spirit.accentColor}
            isReacting={isReacting}
          />
          <span className="mt-2 text-[11px] font-mono text-[#7E8982] group-hover:text-[#6EE7B7]">
            Klik roh pendamping untuk menyentuh &amp; berinteraksi
          </span>
        </button>

        {/* Dialogue Speech Box */}
        <div className="rounded-xl border border-[#2A7A53]/40 bg-[#0B1410] p-5 space-y-2">
          <p className="text-[10px] font-mono tracking-[0.16em] text-[#6EE7B7]">
            SUARA BATIN {spirit.name}
          </p>
          <p className="font-serif italic text-lg leading-relaxed text-[#E7ECE8]">
            “{speechText}”
          </p>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] font-mono text-[#BFC8C1] tabular-nums">
            <span>Keselarasan Jiwa</span>
            <span>{Math.round((bond.bondXp / cap) * 100)}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#080B09]">
            <div
              className="h-full transition-all duration-300"
              style={{
                width: `${Math.min(100, (bond.bondXp / cap) * 100)}%`,
                backgroundColor: spirit.accentColor,
              }}
            />
          </div>
        </div>
      </div>

      {/* RIGHT: DIALOGUES & OFFERINGS */}
      <div className="lg:col-span-6 flex flex-col justify-between space-y-5">
        <div className="rounded-2xl border border-[#BFC8C1]/15 bg-[#0D1310] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-[#BFC8C1]/10 pb-3">
            <MessageCircle className="h-4 w-4 text-[#2A7A53]" aria-hidden="true" />
            <h3 className="font-serif text-xl text-[#E7ECE8]">Ajak Berbicara &amp; Berlatih</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                const msg =
                  spirit.prophecies[Math.floor(Math.random() * spirit.prophecies.length)];
                triggerReaction(msg, 12);
              }}
              className="flex flex-col items-start rounded-xl border border-[#BFC8C1]/15 bg-[#080B09] p-4 text-left hover:border-[#2A7A53]"
            >
              <Sun className="h-4 w-4 text-[#6EE7B7]" aria-hidden="true" />
              <span className="mt-2 text-xs font-medium text-[#E7ECE8]">
                Minta Ramalan Hari Ini
              </span>
              <span className="mt-0.5 text-[11px] text-[#7E8982]">+12 Ikatan Jiwa</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const tip =
                  spirit.vocalTips[Math.floor(Math.random() * spirit.vocalTips.length)];
                triggerReaction(tip, 16);
              }}
              className="flex flex-col items-start rounded-xl border border-[#BFC8C1]/15 bg-[#080B09] p-4 text-left hover:border-[#2A7A53]"
            >
              <Music className="h-4 w-4 text-[#6EE7B7]" aria-hidden="true" />
              <span className="mt-2 text-xs font-medium text-[#E7ECE8]">
                Minta Saran Latihan RVN
              </span>
              <span className="mt-0.5 text-[11px] text-[#7E8982]">+16 Ikatan Jiwa</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const story =
                  spirit.pastStories[Math.floor(Math.random() * spirit.pastStories.length)];
                triggerReaction(story, 14);
              }}
              className="flex flex-col items-start rounded-xl border border-[#BFC8C1]/15 bg-[#080B09] p-4 text-left hover:border-[#2A7A53]"
            >
              <Sparkles className="h-4 w-4 text-[#6EE7B7]" aria-hidden="true" />
              <span className="mt-2 text-xs font-medium text-[#E7ECE8]">
                Dengar Kisah Masa Lalu
              </span>
              <span className="mt-0.5 text-[11px] text-[#7E8982]">+14 Ikatan Jiwa</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const greet =
                  spirit.greetings[Math.floor(Math.random() * spirit.greetings.length)];
                triggerReaction(greet, 15, 'Sangat Dekat');
              }}
              className="flex flex-col items-start rounded-xl border border-[#BFC8C1]/15 bg-[#080B09] p-4 text-left hover:border-[#2A7A53]"
            >
              <Heart className="h-4 w-4 text-[#6EE7B7]" aria-hidden="true" />
              <span className="mt-2 text-xs font-medium text-[#E7ECE8]">
                Kirim Energi Keselarasan
              </span>
              <span className="mt-0.5 text-[11px] text-[#7E8982]">+15 Ikatan Jiwa</span>
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-[#BFC8C1]/15 bg-[#0D1310] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#BFC8C1]/10 pb-3">
            <h3 className="font-serif text-xl text-[#E7ECE8]">Beri Sesajen Cahaya</h3>
            <button
              type="button"
              onClick={() => {
                playClick();
                onGoToQuiz();
              }}
              className="text-[11px] font-mono text-[#7E8982] hover:text-[#6EE7B7] underline"
            >
              Ganti / Kuis Ulang Roh
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {OFFERINGS.map((off) => (
              <button
                key={off.id}
                type="button"
                onClick={() =>
                  triggerReaction(
                    `Persembahan ${off.label} diterima hangat! Energi ikatan kita mengalir semakin jernih.`,
                    off.xp,
                    off.mood
                  )
                }
                className="flex flex-col items-center rounded-xl border border-[#2A7A53]/45 bg-[#080B09] p-3 text-center hover:border-[#6EE7B7] hover:bg-[#10251B]"
              >
                <span className="text-xs font-medium text-[#E7ECE8]">{off.label}</span>
                <span className="mt-1 text-[10px] font-mono text-[#6EE7B7]">+{off.xp} XP</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
