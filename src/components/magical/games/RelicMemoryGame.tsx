import { useEffect, useRef, useState } from 'react';
import { Award, Layers, RotateCcw, Sparkles } from 'lucide-react';
import { useSound } from '../../../audio/SoundContext';

type RelicGameState = 'TITLE_MENU' | 'PLAYING' | 'GAME_OVER';

interface RelicCard {
  uid: number;
  pairId: string;
  label: string;
  symbol: string;
  color: string;
  flipped: boolean;
  matched: boolean;
}

const RELIC_SYMBOLS = [
  { pairId: 'gate', label: 'Gerbang Nol', symbol: '⛩', color: '#6EE7B7' },
  { pairId: 'dragon', label: 'Naga Vareth', symbol: '◈', color: '#34D399' },
  { pairId: 'mirror', label: 'Cermin Nythera', symbol: '◇', color: '#A7F3D0' },
  { pairId: 'compass', label: 'Kompas Hollow', symbol: '✦', color: '#38BDF8' },
  { pairId: 'flame', label: 'Bara Emerald', symbol: '▲', color: '#10B981' },
  { pairId: 'moon', label: 'Bulan Abyssara', symbol: '☾', color: '#C084FC' },
  { pairId: 'crown', label: 'Segel Perak', symbol: '♛', color: '#F59E0B' },
  { pairId: 'star', label: 'Kristal Nada', symbol: '✳', color: '#FB7185' },
];

const BEST_SCORE_KEY = 'draeven_relic_best_moves_v1';

function buildShuffledDeck(): RelicCard[] {
  const doubled = [...RELIC_SYMBOLS, ...RELIC_SYMBOLS].map((item, index) => ({
    uid: index + 1,
    pairId: item.pairId,
    label: item.label,
    symbol: item.symbol,
    color: item.color,
    flipped: false,
    matched: false,
  }));

  for (let i = doubled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [doubled[i], doubled[j]] = [doubled[j], doubled[i]];
  }
  return doubled;
}

export function RelicMemoryGame() {
  const { playClick, playFeed, playFail, playGateOpen } = useSound();
  const [gameState, setGameState] = useState<RelicGameState>('TITLE_MENU');
  const [cards, setCards] = useState<RelicCard[]>(() => buildShuffledDeck());
  const [selectedUids, setSelectedUids] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [matchedPairs, setMatchedPairs] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [bestMoves, setBestMoves] = useState<number | null>(() => {
    try {
      const val = window.localStorage.getItem(BEST_SCORE_KEY);
      return val ? Number(val) : null;
    } catch {
      return null;
    }
  });

  const lockBoardRef = useRef(false);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    if (gameState !== 'PLAYING') return;
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [gameState]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    };
  }, []);

  const startGame = () => {
    playClick();
    if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    lockBoardRef.current = false;
    setCards(buildShuffledDeck());
    setSelectedUids([]);
    setMoves(0);
    setCombo(0);
    setMaxCombo(0);
    setMatchedPairs(0);
    setSeconds(0);
    setGameState('PLAYING');
  };

  const handleFlip = (card: RelicCard) => {
    if (gameState !== 'PLAYING') return;
    if (lockBoardRef.current || card.flipped || card.matched) return;

    playClick();
    const nextCards = cards.map((c) => (c.uid === card.uid ? { ...c, flipped: true } : c));
    setCards(nextCards);

    const nextSelected = [...selectedUids, card.uid];
    setSelectedUids(nextSelected);

    if (nextSelected.length === 2) {
      lockBoardRef.current = true;
      const nextMoves = moves + 1;
      setMoves(nextMoves);

      const [uidA, uidB] = nextSelected;
      const cardA = nextCards.find((c) => c.uid === uidA)!;
      const cardB = nextCards.find((c) => c.uid === uidB)!;

      if (cardA.pairId === cardB.pairId) {
        const nextCombo = combo + 1;
        setCombo(nextCombo);
        setMaxCombo((m) => Math.max(m, nextCombo));
        playFeed(Math.min(5, nextCombo));

        const resolved = nextCards.map((c) =>
          c.uid === uidA || c.uid === uidB ? { ...c, matched: true } : c
        );
        setCards(resolved);
        setSelectedUids([]);
        lockBoardRef.current = false;

        const nextPairs = matchedPairs + 1;
        setMatchedPairs(nextPairs);

        if (nextPairs === RELIC_SYMBOLS.length) {
          playGateOpen();
          setGameState('GAME_OVER');
          if (bestMoves === null || nextMoves < bestMoves) {
            setBestMoves(nextMoves);
            try {
              window.localStorage.setItem(BEST_SCORE_KEY, String(nextMoves));
            } catch {
              // ignore
            }
          }
        }
      } else {
        setCombo(0);
        playFail();
        timeoutRef.current = window.setTimeout(() => {
          setCards((prev) =>
            prev.map((c) =>
              c.uid === uidA || c.uid === uidB ? { ...c, flipped: false } : c
            )
          );
          setSelectedUids([]);
          lockBoardRef.current = false;
        }, 720);
      }
    }
  };

  if (gameState === 'TITLE_MENU') {
    return (
      <div className="rounded-2xl border border-[#BFC8C1]/18 bg-[#0D1310] p-6 sm:p-10 space-y-6">
        <div className="max-w-2xl space-y-3">
          <p className="inline-flex items-center gap-1.5 text-xs font-mono tracking-[0.2em] text-[#2A7A53]">
            <Layers className="h-4 w-4" aria-hidden="true" />
            <span>MINI-GAME LAINNYA · ARSIP THE RELIC</span>
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#E7ECE8]">
            Uji Memori Segel Relik Kuno
          </h2>
          <p className="text-sm sm:text-base leading-relaxed text-[#BFC8C1]/85">
            Cocokkan 8 pasang kartu segel relik dari lima wilayah DRAEVEN dalam langkah sesedikit
            mungkin dan raih kombo beruntun tertinggi!
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-[#BFC8C1]">
          <span>PAPAN: 4×4 (8 Pasang Relik)</span>
          <span aria-hidden="true">·</span>
          <span>
            REKOR TERBAIK: {bestMoves !== null ? `${bestMoves} Langkah` : 'Belum Tercatat'}
          </span>
        </div>

        <button
          type="button"
          onClick={startGame}
          className="inline-flex min-h-[48px] items-center gap-2.5 rounded-xl border border-[#2A7A53] bg-[#1D563A] px-7 py-3 text-xs font-medium tracking-[0.16em] text-[#E7ECE8] hover:bg-[#2A7A53]"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span>MULAI PERMAINAN</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* HUD BAR */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#BFC8C1]/15 bg-[#0D1310] px-5 py-4 text-xs font-mono tabular-nums">
        <div className="flex flex-wrap items-center gap-5">
          <span className="text-[#E7ECE8]">
            PASANGAN: <strong className="text-[#6EE7B7]">{matchedPairs} / 8</strong>
          </span>
          <span className="text-[#BFC8C1]">
            LANGKAH: <strong className="text-[#E7ECE8]">{moves}</strong>
          </span>
          <span className="text-[#BFC8C1]">
            KOMBO: <strong className="text-[#6EE7B7]">{combo}x</strong>
          </span>
          <span className="text-[#7E8982]">
            WAKTU: <strong className="text-[#E7ECE8]">{seconds}d</strong>
          </span>
        </div>

        <button
          type="button"
          onClick={startGame}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#BFC8C1]/25 bg-[#080B09] px-3.5 py-1.5 text-[11px] text-[#E7ECE8] hover:border-[#2A7A53]"
        >
          <RotateCcw className="h-3.5 w-3.5 text-[#2A7A53]" aria-hidden="true" />
          <span>Acak Ulang</span>
        </button>
      </div>

      {/* VICTORY BANNER */}
      {gameState === 'GAME_OVER' && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#6EE7B7]/60 bg-[#10251B]/80 p-6">
          <div className="flex items-start gap-3.5">
            <Award className="h-8 w-8 text-[#6EE7B7] shrink-0" aria-hidden="true" />
            <div>
              <p className="text-xs font-mono tracking-[0.18em] text-[#6EE7B7]">
                SELURUH SEGEL TERBUKA!
              </p>
              <h3 className="font-serif text-2xl text-[#E7ECE8]">
                Selesai dalam {moves} Langkah ({seconds} Detik)
              </h3>
              <p className="text-xs text-[#BFC8C1] tabular-nums">
                Kombo Tertinggi: {maxCombo}x · Rekor Terbaik: {bestMoves} Langkah
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={startGame}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#6EE7B7] bg-[#1D563A] px-6 py-2.5 text-xs font-medium tracking-[0.14em] text-[#E7ECE8] hover:bg-[#2A7A53] whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>MAIN LAGI</span>
          </button>
        </div>
      )}

      {/* 4x4 RELIC CARD BOARD */}
      <div className="mx-auto max-w-2xl grid grid-cols-4 gap-3 sm:gap-4">
        {cards.map((card) => {
          const isOpen = card.flipped || card.matched;
          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => handleFlip(card)}
              disabled={isOpen}
              aria-label={isOpen ? card.label : 'Kartu Relik Tertutup'}
              className={`aspect-square flex flex-col items-center justify-center rounded-2xl border p-2 transition-all duration-200 select-none ${
                card.matched
                  ? 'border-[#2A7A53] bg-[#10251B]/90'
                  : isOpen
                  ? 'border-[#6EE7B7]/80 bg-[#0F1B15]'
                  : 'border-[#BFC8C1]/20 bg-[#0A100D] hover:border-[#2A7A53] hover:bg-[#0D1611]'
              }`}
            >
              {isOpen ? (
                <>
                  <span className="text-2xl sm:text-3xl" style={{ color: card.color }}>
                    {card.symbol}
                  </span>
                  <span className="mt-1.5 text-[10px] sm:text-[11px] font-mono text-[#E7ECE8] text-center leading-tight">
                    {card.label}
                  </span>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center opacity-55">
                  <span className="text-xl text-[#2A7A53]">❖</span>
                  <span className="mt-1 text-[9px] font-mono tracking-widest text-[#7E8982]">
                    DRAEVEN
                  </span>
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
