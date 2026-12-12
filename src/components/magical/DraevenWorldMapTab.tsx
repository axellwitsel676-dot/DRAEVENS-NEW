import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { motion } from 'motion/react';
import {
  Compass,
  Crosshair,
  MapPin,
  Maximize2,
  Search,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  DOMINION_MAP_REGIONS,
  MAP_HEIGHT,
  MAP_WIDTH,
  findDominionNearPoint,
  projectToGeoCoords,
  type DominionSlug,
  type TraineeIdentity,
} from '../../data/magicalAppData';
import { useSound } from '../../audio/SoundContext';

interface DraevenWorldMapTabProps {
  identity: TraineeIdentity | null;
  onGoToQuiz: () => void;
}

interface CustomPin {
  x: number;
  y: number;
  label: string;
}

export function DraevenWorldMapTab({ identity, onGoToQuiz }: DraevenWorldMapTabProps) {
  const { playClick, playLock } = useSound();
  const svgRef = useRef<SVGSVGElement | null>(null);

  const [zoom, setZoom] = useState<number>(1);
  const [focusCenter, setFocusCenter] = useState<{ x: number; y: number }>({
    x: MAP_WIDTH / 2,
    y: MAP_HEIGHT / 2,
  });
  const [selectedDominion, setSelectedDominion] = useState<DominionSlug | null>(
    identity?.dominionSlug ?? null
  );
  const [cursorCoords, setCursorCoords] = useState<{
    x: number;
    y: number;
    latString: string;
    lonString: string;
    sectorCode: string;
    regionName: string;
  } | null>(null);

  const [lookupInput, setLookupInput] = useState('');
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [checkedPin, setCheckedPin] = useState<CustomPin | null>(null);

  useEffect(() => {
    if (identity) {
      setSelectedDominion(identity.dominionSlug);
    }
  }, [identity]);

  // Compute dynamic viewBox based on zoom & focusCenter
  const viewW = MAP_WIDTH / zoom;
  const viewH = MAP_HEIGHT / zoom;
  const clampedCenterX = Math.max(viewW / 2, Math.min(MAP_WIDTH - viewW / 2, focusCenter.x));
  const clampedCenterY = Math.max(viewH / 2, Math.min(MAP_HEIGHT - viewH / 2, focusCenter.y));
  const vbX = clampedCenterX - viewW / 2;
  const vbY = clampedCenterY - viewH / 2;

  const clientToMapCoords = (e: MouseEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;

    const relX = (e.clientX - rect.left) / rect.width;
    const relY = (e.clientY - rect.top) / rect.height;
    const mapX = Math.max(0, Math.min(MAP_WIDTH, vbX + relX * viewW));
    const mapY = Math.max(0, Math.min(MAP_HEIGHT, vbY + relY * viewH));
    return { x: Math.round(mapX), y: Math.round(mapY) };
  };

  const handleSvgMouseMove = (e: MouseEvent<SVGSVGElement>) => {
    const pt = clientToMapCoords(e);
    if (!pt) return;
    const projected = projectToGeoCoords(pt.x, pt.y);
    const region = findDominionNearPoint(pt.x, pt.y);
    setCursorCoords({
      x: pt.x,
      y: pt.y,
      ...projected,
      regionName: region ? region.name : 'Perbatasan Kabut / Void',
    });
  };

  const handleSvgClick = (e: MouseEvent<SVGSVGElement>) => {
    const pt = clientToMapCoords(e);
    if (!pt) return;
    playClick();
    const region = findDominionNearPoint(pt.x, pt.y);
    if (region) {
      setSelectedDominion(region.slug);
    }
    setCheckedPin({ x: pt.x, y: pt.y, label: 'TITIK INSPEKSI' });
  };

  const focusOnMyResidence = () => {
    if (!identity) return;
    playLock();
    setFocusCenter({ x: identity.coordX, y: identity.coordY });
    setZoom(1.85);
    setSelectedDominion(identity.dominionSlug);
    setCheckedPin(null);
    setLookupError(null);
  };

  const resetCamera = () => {
    playClick();
    setZoom(1);
    setFocusCenter({ x: MAP_WIDTH / 2, y: MAP_HEIGHT / 2 });
    setCheckedPin(null);
    setLookupError(null);
  };

  const handleLookupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = lookupInput.trim().toUpperCase();
    if (!cleaned) return;

    // Accept formats: "DR-482.154" or "482.154" or "482, 154" or "482 154"
    const match = cleaned.match(/^(?:DR-)?(\d{1,4})[.,\s]+(\d{1,4})$/);
    if (!match) {
      setLookupError('Format tidak valid. Contoh: DR-482.154 atau 482, 154');
      return;
    }
    const x = Number(match[1]);
    const y = Number(match[2]);
    if (x < 0 || x > MAP_WIDTH || y < 0 || y > MAP_HEIGHT) {
      setLookupError(`Koordinat harus berada di rentang X (0–${MAP_WIDTH}) dan Y (0–${MAP_HEIGHT}).`);
      return;
    }

    playLock();
    setLookupError(null);
    setFocusCenter({ x, y });
    setZoom(1.85);
    setCheckedPin({ x, y, label: `PIN DR-${String(x).padStart(3, '0')}.${String(y).padStart(3, '0')}` });
    const region = findDominionNearPoint(x, y);
    if (region) {
      setSelectedDominion(region.slug);
    }
  };

  const activeRegion = selectedDominion ? DOMINION_MAP_REGIONS[selectedDominion] : null;
  const inspectedProjected = checkedPin ? projectToGeoCoords(checkedPin.x, checkedPin.y) : null;
  const inspectedRegion = checkedPin ? findDominionNearPoint(checkedPin.x, checkedPin.y) : null;

  return (
    <div className="space-y-6">
      {/* Identity Coordinate Summary / Prompt Banner */}
      {identity ? (
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-2xl border border-[#2A7A53]/60 bg-[#10251B]/65 p-5 sm:p-6">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tracking-[0.18em] text-[#6EE7B7]">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              <span>KOORDINAT RESMI {identity.callName.toUpperCase()}</span>
              <span className="text-[#7E8982]" aria-hidden="true">·</span>
              <span className="text-[#BFC8C1]">{identity.citizenCode}</span>
            </div>
            <p className="font-serif text-xl sm:text-2xl text-[#E7ECE8]">
              {identity.dominionName}{' '}
              <span className="text-sm font-mono text-[#6EE7B7] ml-2 tabular-nums">
                ({identity.latString} · {identity.lonString})
              </span>
            </p>
            <p className="text-xs text-[#BFC8C1]/85">
              Sektor <span className="font-mono text-[#E7ECE8]">{identity.sectorCode}</span> ·{' '}
              {identity.landmarkDistance} dari{' '}
              <span className="text-[#E7ECE8]">{identity.nearestLandmark}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={focusOnMyResidence}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#6EE7B7]/60 bg-[#1D563A] px-4 py-2 text-xs font-medium tracking-[0.12em] text-[#E7ECE8] transition-colors hover:bg-[#2A7A53] whitespace-nowrap"
            >
              <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
              <span>VERIFIKASI &amp; FOKUS KOORDINATKU</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#BFC8C1]/20 bg-[#0D1310] p-5">
          <div>
            <p className="text-xs font-mono tracking-[0.18em] text-[#2A7A53]">
              BELUM ADA KOORDINAT PRIBADI
            </p>
            <p className="mt-1 text-sm text-[#BFC8C1]/85">
              Jawab kuis di Fitur 1 terlebih dahulu untuk mendapatkan wilayah tinggal dan koordinat
              akurat milikmu di peta DRAEVEN.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              playClick();
              onGoToQuiz();
            }}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#2A7A53] bg-[#1D563A] px-4 py-2 text-xs font-medium tracking-[0.14em] text-[#E7ECE8] hover:bg-[#2A7A53] whitespace-nowrap shrink-0"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>IKUTI KUIS IDENTITAS</span>
          </button>
        </div>
      )}

      {/* Main Cartographic Map Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 rounded-2xl border border-[#BFC8C1]/20 bg-[#070A08] overflow-hidden">
          {/* Map Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#BFC8C1]/12 bg-[#0B110E] px-4 py-3">
            <div className="flex items-center gap-2 text-xs font-mono tracking-[0.16em] text-[#BFC8C1]">
              <Compass className="h-4 w-4 text-[#2A7A53]" aria-hidden="true" />
              <span>KARTOGRAFI DIMENSI DRAEVEN</span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setZoom((z) => Math.min(2.4, +(z + 0.35).toFixed(2)));
                }}
                aria-label="Perbesar peta"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#BFC8C1]/20 bg-[#080B09] text-[#BFC8C1] hover:border-[#2A7A53] hover:text-[#E7ECE8]"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setZoom((z) => Math.max(1, +(z - 0.35).toFixed(2)));
                }}
                aria-label="Perkecil peta"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#BFC8C1]/20 bg-[#080B09] text-[#BFC8C1] hover:border-[#2A7A53] hover:text-[#E7ECE8]"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={resetCamera}
                aria-label="Reset tampilan peta"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#BFC8C1]/20 bg-[#080B09] px-2.5 text-[11px] font-mono text-[#BFC8C1] hover:border-[#2A7A53] hover:text-[#E7ECE8]"
              >
                <Maximize2 className="h-3 w-3" />
                <span>{zoom.toFixed(1)}x</span>
              </button>
            </div>
          </div>

          {/* Interactive SVG Map */}
          <div className="relative aspect-[1000/640] w-full bg-[#060907]">
            <svg
              ref={svgRef}
              viewBox={`${vbX} ${vbY} ${viewW} ${viewH}`}
              onMouseMove={handleSvgMouseMove}
              onMouseLeave={() => setCursorCoords(null)}
              onClick={handleSvgClick}
              className="h-full w-full cursor-crosshair select-none"
              role="img"
              aria-label="Peta interaktif lima wilayah DRAEVEN"
            >
              <defs>
                <radialGradient id="abyssGlow" cx="50%" cy="50%" r="55%">
                  <stop offset="0%" stopColor="#1D563A" stopOpacity="0.28" />
                  <stop offset="60%" stopColor="#0C1712" stopOpacity="0.55" />
                  <stop offset="100%" stopColor="#050806" stopOpacity="1" />
                </radialGradient>
                <pattern
                  id="mapGrid"
                  width="100"
                  height="80"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 100 0 L 0 0 0 80"
                    fill="none"
                    stroke="#BFC8C1"
                    strokeOpacity="0.07"
                    strokeWidth="1"
                  />
                </pattern>
              </defs>

              {/* Base Void Backdrop & Coordinate Grid */}
              <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="url(#abyssGlow)" />
              <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="url(#mapGrid)" />

              {/* Subtle Degree Axis Labels */}
              {[100, 300, 500, 700, 900].map((gx) => (
                <text
                  key={`gx-${gx}`}
                  x={gx + 4}
                  y={16}
                  fill="#7E8982"
                  fontSize="10"
                  fontFamily="monospace"
                  opacity="0.65"
                >
                  {String(Math.round((gx / MAP_WIDTH) * 100)).padStart(3, '0')}°E
                </text>
              ))}
              {[80, 200, 320, 440, 560].map((gy) => {
                const lat = Math.round(((MAP_HEIGHT / 2 - gy) / (MAP_HEIGHT / 2)) * 40);
                return (
                  <text
                    key={`gy-${gy}`}
                    x={10}
                    y={gy - 4}
                    fill="#7E8982"
                    fontSize="10"
                    fontFamily="monospace"
                    opacity="0.65"
                  >
                    {lat >= 0 ? `${lat}°N` : `${Math.abs(lat)}°S`}
                  </text>
                );
              })}

              {/* Ley-lines connecting all 5 Dominions to THE ZERO GATE (500, 320) */}
              {Object.values(DOMINION_MAP_REGIONS).map((region) => (
                <line
                  key={`ley-${region.slug}`}
                  x1={500}
                  y1={320}
                  x2={region.center.x}
                  y2={region.center.y}
                  stroke="#2A7A53"
                  strokeOpacity="0.32"
                  strokeWidth="1.2"
                  strokeDasharray="5 5"
                />
              ))}

              {/* Five Dominion Territories */}
              {Object.values(DOMINION_MAP_REGIONS).map((region) => {
                const isSelected = selectedDominion === region.slug;
                const isHome = identity?.dominionSlug === region.slug;

                return (
                  <g
                    key={region.slug}
                    onClick={(ev) => {
                      ev.stopPropagation();
                      playClick();
                      setSelectedDominion(region.slug);
                    }}
                    className="cursor-pointer"
                  >
                    <path
                      d={region.svgPath}
                      fill={isHome || isSelected ? '#12291E' : '#0C1611'}
                      fillOpacity={isHome || isSelected ? 0.92 : 0.78}
                      stroke={isHome || isSelected ? region.accentColor : '#BFC8C1'}
                      strokeOpacity={isHome || isSelected ? 0.85 : 0.3}
                      strokeWidth={isHome || isSelected ? 2.2 : 1.2}
                    />

                    {/* Landmarks */}
                    {region.landmarks.map((lm) => (
                      <g key={lm.name}>
                        <circle
                          cx={lm.x}
                          cy={lm.y}
                          r={3.5}
                          fill="#080B09"
                          stroke="#BFC8C1"
                          strokeWidth="1.2"
                        />
                        <text
                          x={lm.x + 7}
                          y={lm.y + 3}
                          fill="#BFC8C1"
                          fontSize="9.5"
                          opacity="0.82"
                        >
                          {lm.name}
                        </text>
                      </g>
                    ))}

                    {/* Dominion Title Plate */}
                    <text
                      x={region.center.x}
                      y={region.bounds.minY - 12}
                      textAnchor="middle"
                      fill={isHome ? '#6EE7B7' : '#E7ECE8'}
                      fontSize="15"
                      fontFamily="serif"
                      letterSpacing="2.5"
                      fontWeight="600"
                    >
                      {region.name}
                    </text>
                  </g>
                );
              })}

              {/* Center THE ZERO GATE Seal */}
              <g transform="translate(500, 320)">
                <circle r="22" fill="#080B09" stroke="#2A7A53" strokeWidth="1.4" strokeDasharray="3 3" />
                <circle r="8" fill="#1D563A" stroke="#6EE7B7" strokeWidth="1.2" />
                <text
                  y="36"
                  textAnchor="middle"
                  fill="#6EE7B7"
                  fontSize="10"
                  fontFamily="monospace"
                  letterSpacing="1.6"
                >
                  THE ZERO GATE
                </text>
              </g>

              {/* Inspected Pin (if user clicked or searched a coordinate) */}
              {checkedPin && (
                <g transform={`translate(${checkedPin.x}, ${checkedPin.y})`}>
                  <circle r="14" fill="none" stroke="#BFC8C1" strokeWidth="1.2" strokeDasharray="3 2" />
                  <circle r="4.5" fill="#E7ECE8" />
                  <text
                    y="-16"
                    textAnchor="middle"
                    fill="#E7ECE8"
                    fontSize="10"
                    fontFamily="monospace"
                  >
                    {checkedPin.label}
                  </text>
                </g>
              )}

              {/* Trainee Personal Residence Beacon Pin */}
              {identity && (
                <g transform={`translate(${identity.coordX}, ${identity.coordY})`}>
                  <motion.circle
                    r="24"
                    fill="none"
                    stroke="#6EE7B7"
                    strokeWidth="1.6"
                    initial={{ scale: 0.5, opacity: 0.9 }}
                    animate={{ scale: 1.5, opacity: 0 }}
                    transition={{ duration: 1.8, repeat: Infinity }}
                  />
                  <circle r="11" fill="#1D563A" fillOpacity="0.65" stroke="#6EE7B7" strokeWidth="1.8" />
                  <circle r="4" fill="#E7ECE8" />
                  <line x1="-16" y1="0" x2="-6" y2="0" stroke="#6EE7B7" strokeWidth="1.2" />
                  <line x1="6" y1="0" x2="16" y2="0" stroke="#6EE7B7" strokeWidth="1.2" />
                  <line x1="0" y1="-16" x2="0" y2="-6" stroke="#6EE7B7" strokeWidth="1.2" />
                  <line x1="0" y1="6" x2="0" y2="16" stroke="#6EE7B7" strokeWidth="1.2" />

                  <rect
                    x="-62"
                    y="-38"
                    width="124"
                    height="20"
                    rx="4"
                    fill="#080B09"
                    fillOpacity="0.92"
                    stroke="#6EE7B7"
                    strokeWidth="1"
                  />
                  <text
                    y="-24"
                    textAnchor="middle"
                    fill="#6EE7B7"
                    fontSize="10"
                    fontFamily="monospace"
                    fontWeight="600"
                  >
                    {identity.callName.toUpperCase()} ({identity.sectorCode})
                  </text>
                </g>
              )}

              {/* Cartographic Compass Rose (Bottom Left) */}
              <g transform="translate(64, 575)" opacity="0.75">
                <circle r="24" fill="none" stroke="#BFC8C1" strokeOpacity="0.35" strokeWidth="1" />
                <polygon points="0,-22 4,-4 0,-8 -4,-4" fill="#6EE7B7" />
                <polygon points="0,22 4,4 0,8 -4,4" fill="#BFC8C1" fillOpacity="0.45" />
                <polygon points="-22,0 -4,-4 -8,0 -4,4" fill="#BFC8C1" fillOpacity="0.45" />
                <polygon points="22,0 4,-4 8,0 4,4" fill="#BFC8C1" fillOpacity="0.45" />
                <text y="-28" textAnchor="middle" fill="#BFC8C1" fontSize="9" fontFamily="monospace">
                  N
                </text>
              </g>
            </svg>

            {/* Live Hover Coordinate HUD */}
            <div className="pointer-events-none flex flex-wrap items-center justify-between gap-2 border-t border-[#BFC8C1]/12 bg-[#080B09]/92 px-4 py-2 text-[11px] font-mono text-[#BFC8C1]">
              {cursorCoords ? (
                <>
                  <span className="text-[#6EE7B7] tabular-nums">
                    KURSOR: {cursorCoords.latString} · {cursorCoords.lonString}
                  </span>
                  <span className="tabular-nums">
                    SEKTOR {cursorCoords.sectorCode} ({cursorCoords.x}, {cursorCoords.y}) ·{' '}
                    {cursorCoords.regionName}
                  </span>
                </>
              ) : (
                <span className="text-[#7E8982]">
                  Gerakkan kursor atau ketuk titik mana saja di peta untuk membaca koordinat akurat.
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Coordinate Verification & Dominion Inspector */}
        <div className="lg:col-span-4 space-y-5">
          {/* Coordinate Lookup Box */}
          <form
            onSubmit={handleLookupSubmit}
            className="rounded-2xl border border-[#BFC8C1]/18 bg-[#0D1310] p-5 space-y-3"
          >
            <div className="flex items-center gap-2 text-xs font-mono tracking-[0.16em] text-[#2A7A53]">
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span>CEK KODE SEKTOR / KOORDINAT</span>
            </div>
            <p className="text-xs leading-relaxed text-[#BFC8C1]/80">
              Masukkan kode sektor milikmu atau rekan trainee (contoh:{' '}
              <span className="font-mono text-[#E7ECE8]">
                {identity ? identity.sectorCode : 'DR-482.154'}
              </span>
              ) untuk melacak titik akuratnya di peta.
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                placeholder={identity ? identity.sectorCode : 'DR-482.154'}
                aria-label="Kode sektor koordinat"
                className="min-w-0 flex-1 rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-3 py-2 text-xs font-mono text-[#E7ECE8] placeholder:text-[#7E8982] focus:border-[#2A7A53] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl border border-[#2A7A53] bg-[#1D563A] px-3.5 py-2 text-xs font-medium tracking-wider text-[#E7ECE8] hover:bg-[#2A7A53] shrink-0"
              >
                LACAK
              </button>
            </div>
            {lookupError && <p className="text-xs text-amber-300">{lookupError}</p>}

            {checkedPin && inspectedProjected && (
              <div className="mt-3 rounded-xl border border-[#BFC8C1]/18 bg-[#080B09] p-3.5 space-y-1 text-xs">
                <p className="font-mono text-[10px] tracking-[0.16em] text-[#6EE7B7]">
                  HASIL INSPEKSI TITIK PETA
                </p>
                <p className="font-mono text-[#E7ECE8] tabular-nums">
                  {inspectedProjected.latString} · {inspectedProjected.lonString}
                </p>
                <p className="font-mono text-[#BFC8C1]/80 tabular-nums">
                  Sektor {inspectedProjected.sectorCode} · Wilayah:{' '}
                  {inspectedRegion ? inspectedRegion.name : 'Perbatasan Kabut'}
                </p>
              </div>
            )}
          </form>

          {/* Active Dominion Telemetry */}
          {activeRegion && (
            <div className="rounded-2xl border border-[#BFC8C1]/18 bg-[#0D1310] p-5 space-y-4">
              <div className="border-b border-[#BFC8C1]/12 pb-3">
                <p className="text-[11px] font-mono tracking-[0.18em] text-[#2A7A53]">
                  DETAIL WILAYAH TERPILIH
                </p>
                <h3 className="mt-1 font-serif text-2xl font-medium text-[#E7ECE8]">
                  {activeRegion.name}
                </h3>
                <p className="text-xs font-mono tracking-[0.14em] text-[#7E8982]">
                  {activeRegion.epithet}
                </p>
              </div>

              <p className="text-xs leading-relaxed text-[#BFC8C1]/85">
                {activeRegion.climateNote}
              </p>

              <div className="space-y-2">
                <p className="text-[11px] font-mono tracking-[0.16em] text-[#7E8982]">
                  TITIK KUNCI WILAYAH
                </p>
                <ul className="space-y-2">
                  {activeRegion.landmarks.map((lm) => {
                    const geo = projectToGeoCoords(lm.x, lm.y);
                    return (
                      <li
                        key={lm.name}
                        className="flex items-center justify-between gap-2 rounded-lg border border-[#BFC8C1]/12 bg-[#080B09] px-3 py-2 text-xs"
                      >
                        <span className="text-[#E7ECE8] truncate">{lm.name}</span>
                        <span className="font-mono text-[10px] text-[#6EE7B7] shrink-0 tabular-nums">
                          {geo.sectorCode}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
