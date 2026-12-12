import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AudioLines,
  CheckCircle2,
  CloudUpload,
  Download,
  Loader2,
  Mic,
  Pause,
  Play,
  Square,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { DOMINION_MAP_REGIONS, type DominionSlug } from '../../data/magicalAppData';
import { useSound } from '../../audio/SoundContext';
import { useFirebaseSession } from '../../firebase/FirebaseContext';
import {
  deleteRvnVocalTake,
  fetchMyRvnTakes,
  saveRvnVocalTake,
  type RvnVocalTakeRecord,
} from '../../firebase/chronicleService';

interface VocalAnalysisResult {
  vocalArchetype: string;
  recommendedRole: string;
  dominionAffinity: DominionSlug;
  medianPitchHz: number;
  noteApprox: string;
  stabilityScore: number;
  durationSec: number;
  advice: string;
}

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

function hzToNote(freq: number): string {
  if (!freq || freq < 50) return '—';
  const noteNum = Math.round(12 * (Math.log(freq / 440) / Math.log(2))) + 69;
  const name = NOTE_NAMES[((noteNum % 12) + 12) % 12];
  const octave = Math.floor(noteNum / 12) - 1;
  return `${name}${octave}`;
}

/**
 * Autocorrelation F0 detector on Float32 time-domain audio frames.
 */
function detectFundamentalPitch(buf: Float32Array, sampleRate: number): number {
  const size = buf.length;
  let rms = 0;
  for (let i = 0; i < size; i++) {
    rms += buf[i] * buf[i];
  }
  rms = Math.sqrt(rms / size);
  if (rms < 0.015) return -1;

  let r1 = 0;
  let r2 = size - 1;
  const thres = 0.2;
  for (let i = 0; i < size / 2; i++) {
    if (Math.abs(buf[i]) < thres) {
      r1 = i;
      break;
    }
  }
  for (let i = 1; i < size / 2; i++) {
    if (Math.abs(buf[size - i]) < thres) {
      r2 = size - i;
      break;
    }
  }

  const trimmed = buf.subarray(r1, r2);
  const len = trimmed.length;
  if (len < 32) return -1;

  const c = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    let sum = 0;
    for (let j = 0; j < len - i; j++) {
      sum += trimmed[j] * trimmed[j + i];
    }
    c[i] = sum;
  }

  let d = 0;
  while (d < len - 1 && c[d] > c[d + 1]) d++;
  let maxval = -1;
  let maxpos = -1;
  for (let i = d; i < len; i++) {
    if (c[i] > maxval) {
      maxval = c[i];
      maxpos = i;
    }
  }
  if (maxpos <= 0) return -1;
  const freq = sampleRate / maxpos;
  if (freq < 65 || freq > 980) return -1;
  return freq;
}

function classifyVocalProfile(
  pitches: number[],
  brightnessAvg: number,
  durationSec: number
): VocalAnalysisResult {
  const valid = [...pitches].sort((a, b) => a - b);
  const medianPitchHz =
    valid.length > 0 ? Math.round(valid[Math.floor(valid.length / 2)]) : 185;

  // Stability from pitch variance around median
  let stabilityScore = 76;
  if (valid.length >= 6) {
    const diffs = valid.map((p) => Math.abs(p - medianPitchHz) / Math.max(60, medianPitchHz));
    const avgRelDev = diffs.reduce((acc, d) => acc + d, 0) / diffs.length;
    stabilityScore = Math.max(42, Math.min(98, Math.round(100 - avgRelDev * 175)));
  }

  let vocalArchetype = 'Obsidian Sovereign Vocal';
  let recommendedRole = 'Main Vocal · Center Line';
  let dominionAffinity: DominionSlug = 'vareth';
  let advice =
    'Artikulasi dan stabilitas nada menengahmu cocok memegang chorus utama dan nada kunci agensi.';

  if (valid.length < 4 || (brightnessAvg > 0.34 && stabilityScore < 64)) {
    vocalArchetype = 'Kinetic Labirin Rapper';
    recommendedRole = 'Main Rapper · Ad-Libs';
    dominionAffinity = 'the-hollow';
    advice =
      'Serangan konsonan ritmis dan dinamika cepatmu kuat untuk part rap, chant, serta ad-libs berenergi tinggi.';
  } else if (medianPitchHz < 165) {
    vocalArchetype = 'Abyssal Velvet Baritone';
    recommendedRole = 'Low-Register Vocal · Sub-Rap';
    dominionAffinity = 'the-hollow';
    advice =
      'Resonansi register bawahmu memberi bobot sinematik yang mahal pada intro, verse dalam, dan harmoni oktaf bawah.';
  } else if (medianPitchHz < 235) {
    vocalArchetype = 'Verdant Relic Alto / Tenor';
    recommendedRole = 'Lead Vocal · Emotional Bridge';
    dominionAffinity = 'eldraeth';
    advice =
      'Warna suara hangat dan bulat di wilayah tengah sangat kuat menyampaikan emosi pada verse serta bridge K-Pop.';
  } else if (medianPitchHz < 330) {
    vocalArchetype = 'Obsidian Sovereign Mezzo';
    recommendedRole = 'Main Vocal · Chorus Anchor';
    dominionAffinity = 'vareth';
    advice =
      'Proyeksi nadamu seimbang antara kekuatan chest-voice dan kelenturan mix-voice untuk chorus berkarisma.';
  } else {
    vocalArchetype = 'Silver Veil Soprano';
    recommendedRole = 'High-Note Climax · Harmonies';
    dominionAffinity = 'nythera';
    advice =
      'Register atasmu jernih dan ringan menembus instrumen, ideal untuk high-note klimaks, falsetto, dan layering.';
  }

  return {
    vocalArchetype,
    recommendedRole,
    dominionAffinity,
    medianPitchHz,
    noteApprox: hzToNote(medianPitchHz),
    stabilityScore,
    durationSec: Math.max(0.5, Number(durationSec.toFixed(1))),
    advice,
  };
}

export function RvnVocalStudioTab() {
  const { playClick, playLock, playGateOpen } = useSound();
  const { user, authReady, authBusy, signInWithGoogle, updateVocalSummary } =
    useFirebaseSession();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const pitchSamplesRef = useRef<number[]>([]);
  const brightnessSamplesRef = useRef<number[]>([]);
  const recordStartRef = useRef<number>(0);

  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioFilename, setAudioFilename] = useState<string>('DRAEVEN-RVN-TAKE.webm');
  const [isPlaying, setIsPlaying] = useState(false);
  const [liveHz, setLiveHz] = useState<number | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [takeLabel, setTakeLabel] = useState('Audisi RVN Take #1');
  const [analysis, setAnalysis] = useState<VocalAnalysisResult | null>(null);
  const [savedTakes, setSavedTakes] = useState<RvnVocalTakeRecord[]>([]);
  const [savingTake, setSavingTake] = useState(false);
  const [cloudNote, setCloudNote] = useState<string | null>(null);

  useEffect(() => {
    if (!authReady || !user) {
      setSavedTakes([]);
      return;
    }
    void fetchMyRvnTakes(user)
      .then(setSavedTakes)
      .catch(() => setSavedTakes([]));
  }, [authReady, user]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const drawIdleVisualizer = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = canvas.width;
    const H = canvas.height;
    ctx.fillStyle = '#060A08';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(42, 122, 83, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, H / 2);
    ctx.lineTo(W, H / 2);
    ctx.stroke();
  };

  useEffect(() => {
    drawIdleVisualizer();
  }, []);

  const runLiveVisualizerLoop = (activeCheck: () => boolean, trackStats: boolean) => {
    const canvas = canvasRef.current;
    const analyser = analyserRef.current;
    const audioCtx = audioCtxRef.current;
    if (!canvas || !analyser || !audioCtx) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const timeData = new Float32Array(analyser.fftSize);
    const freqData = new Uint8Array(analyser.frequencyBinCount);

    const tick = () => {
      if (!activeCheck()) return;

      analyser.getFloatTimeDomainData(timeData);
      analyser.getByteFrequencyData(freqData);

      const hz = detectFundamentalPitch(timeData, audioCtx.sampleRate);
      if (hz > 0) {
        setLiveHz(Math.round(hz));
        if (trackStats) pitchSamplesRef.current.push(hz);
      } else {
        setLiveHz(null);
      }

      if (trackStats) {
        let hiEnergy = 0;
        let total = 1;
        for (let i = 0; i < freqData.length; i++) {
          total += freqData[i];
          if (i > freqData.length * 0.25) hiEnergy += freqData[i];
        }
        brightnessSamplesRef.current.push(hiEnergy / total);
        setElapsedSec((performance.now() - recordStartRef.current) / 1000);
      }

      // Render spectrum bars + crisp emerald waveform
      const W = canvas.width;
      const H = canvas.height;
      ctx.fillStyle = '#060A08';
      ctx.fillRect(0, 0, W, H);

      const barCount = 42;
      const step = Math.max(1, Math.floor(freqData.length / barCount));
      const barW = W / barCount;
      for (let i = 0; i < barCount; i++) {
        const val = freqData[i * step] / 255;
        const bh = Math.max(4, val * (H * 0.65));
        ctx.fillStyle = `rgba(42, 122, 83, ${0.22 + val * 0.55})`;
        ctx.fillRect(i * barW + 2, H - bh, barW - 4, bh);
      }

      ctx.strokeStyle = '#6EE7B7';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      const sliceW = W / timeData.length;
      for (let i = 0; i < timeData.length; i++) {
        const y = H / 2 + timeData[i] * (H * 0.42);
        if (i === 0) ctx.moveTo(0, y);
        else ctx.lineTo(i * sliceW, y);
      }
      ctx.stroke();

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const recordingFlagRef = useRef(false);

  const startRecording = async () => {
    setMicError(null);
    setCloudNote(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setMicError(
        'Browser atau iframe saat ini tidak mengizinkan akses mikrofon langsung. Gunakan tombol Unggah File Audio RVN di sebelah kanan.'
      );
      return;
    }

    try {
      playLock();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const audioCtx = new AudioContext();
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);
      analyserRef.current = analyser;

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];
      pitchSamplesRef.current = [];
      brightnessSamplesRef.current = [];
      recordStartRef.current = performance.now();
      setElapsedSec(0);

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        const nextUrl = URL.createObjectURL(blob);
        setAudioUrl(nextUrl);
        setAudioFilename(`DRAEVEN-RVN-${Date.now()}.webm`);
        setIsPlaying(false);

        const duration = Math.max(0.8, (performance.now() - recordStartRef.current) / 1000);
        const avgBright =
          brightnessSamplesRef.current.length > 0
            ? brightnessSamplesRef.current.reduce((a, b) => a + b, 0) /
              brightnessSamplesRef.current.length
            : 0.2;
        const result = classifyVocalProfile(pitchSamplesRef.current, avgBright, duration);
        setAnalysis(result);
        updateVocalSummary({
          vocalArchetype: result.vocalArchetype,
          recommendedRole: result.recommendedRole,
          dominionAffinity: result.dominionAffinity,
          medianPitchHz: result.medianPitchHz,
          stabilityScore: result.stabilityScore,
        });
        playGateOpen();
      };

      recorder.start();
      recordingFlagRef.current = true;
      setIsRecording(true);
      runLiveVisualizerLoop(() => recordingFlagRef.current, true);
    } catch {
      setMicError(
        'Izin mikrofon ditolak atau tidak tersedia. Kamu tetap bisa menguji rekaman suaramu melalui Unggah File Audio RVN.'
      );
    }
  };

  const stopRecording = () => {
    playClick();
    recordingFlagRef.current = false;
    setIsRecording(false);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    mediaRecorderRef.current?.stop();
    streamRef.current?.getTracks().forEach((t) => t.stop());
  };

  const handleUploadAudio = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    playLock();
    setMicError(null);
    setCloudNote(null);
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    const nextUrl = URL.createObjectURL(file);
    setAudioUrl(nextUrl);
    setAudioFilename(file.name || 'DRAEVEN-RVN-UPLOAD.mp3');
    setIsPlaying(false);

    // Quick offline buffer decode for immediate analysis without requiring manual playback first
    void file.arrayBuffer().then(async (buf) => {
      try {
        const ctx = new AudioContext();
        const decoded = await ctx.decodeAudioData(buf);
        const channel = decoded.getChannelData(0);
        const step = Math.max(2048, Math.floor(channel.length / 45));
        const pitches: number[] = [];
        for (let i = 0; i + 2048 < channel.length; i += step) {
          const hz = detectFundamentalPitch(channel.subarray(i, i + 2048), decoded.sampleRate);
          if (hz > 0) pitches.push(hz);
        }
        const analyzed = classifyVocalProfile(pitches, 0.24, decoded.duration);
        setAnalysis(analyzed);
        updateVocalSummary({
          vocalArchetype: analyzed.vocalArchetype,
          recommendedRole: analyzed.recommendedRole,
          dominionAffinity: analyzed.dominionAffinity,
          medianPitchHz: analyzed.medianPitchHz,
          stabilityScore: analyzed.stabilityScore,
        });
        await ctx.close();
      } catch {
        const fallback = classifyVocalProfile([215, 224, 210, 232], 0.24, 15);
        setAnalysis(fallback);
        updateVocalSummary({
          vocalArchetype: fallback.vocalArchetype,
          recommendedRole: fallback.recommendedRole,
          dominionAffinity: fallback.dominionAffinity,
          medianPitchHz: fallback.medianPitchHz,
          stabilityScore: fallback.stabilityScore,
        });
      }
    });
  };

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio || !audioUrl) return;
    playClick();
    if (audio.paused) {
      void audio.play();
      setIsPlaying(true);
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  };

  const handleSaveCloudTake = async () => {
    if (!analysis || savingTake) return;
    playLock();
    setSavingTake(true);
    setCloudNote(null);
    try {
      const activeUser = user ?? (await signInWithGoogle());
      if (!activeUser) return;
      await saveRvnVocalTake(activeUser, {
        takeLabel: takeLabel.trim() || 'Audisi RVN Take',
        vocalArchetype: analysis.vocalArchetype,
        recommendedRole: analysis.recommendedRole,
        dominionAffinity: analysis.dominionAffinity,
        medianPitchHz: analysis.medianPitchHz,
        stabilityScore: analysis.stabilityScore,
        durationSec: analysis.durationSec,
      });
      updateVocalSummary({
        vocalArchetype: analysis.vocalArchetype,
        recommendedRole: analysis.recommendedRole,
        dominionAffinity: analysis.dominionAffinity,
        medianPitchHz: analysis.medianPitchHz,
        stabilityScore: analysis.stabilityScore,
      });
      const updated = await fetchMyRvnTakes(activeUser);
      setSavedTakes(updated);
      setCloudNote('Log analisis resonansi RVN tersimpan ke akun & Paspor Warga.');
    } catch {
      setCloudNote('Gagal menyimpan log vokal. Silakan coba lagi.');
    } finally {
      setSavingTake(false);
    }
  };

  const handleDeleteTake = async (takeId: string) => {
    playClick();
    try {
      await deleteRvnVocalTake(takeId);
      setSavedTakes((prev) => prev.filter((t) => t.id !== takeId));
    } catch {
      // Ignore error
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Live Recorder, Audio Upload & Oscilloscope */}
        <div className="lg:col-span-7 rounded-2xl border border-[#BFC8C1]/18 bg-[#0D1310] p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#BFC8C1]/12 pb-3">
            <div className="inline-flex items-center gap-2 text-xs font-mono tracking-[0.18em] text-[#6EE7B7]">
              <AudioLines className="h-4 w-4" aria-hidden="true" />
              <span>STUDIO RESONANSI VOKAL RVN</span>
            </div>
            <span className="font-mono text-xs text-[#7E8982] tabular-nums">
              {isRecording
                ? `MEREKAM · ${elapsedSec.toFixed(1)}S`
                : liveHz
                ? `NADA: ${liveHz} HZ (${hzToNote(liveHz)})`
                : 'SIAP UJI VOKAL'}
            </span>
          </div>

          <p className="text-xs leading-relaxed text-[#BFC8C1]/85">
            Uji suara untuk audisi atau cover <span className="text-[#E7ECE8]">RVN (Real Voice Note)</span>{' '}
            K-Pop DRAEVEN. Sistem membaca frekuensi nada, kestabilan pitch, dan merekomendasikan
            posisi vokal/rap K-Pop paling sesuai untukmu.
          </p>

          {/* Oscilloscope & Harmonic Spectrum Canvas */}
          <div className="overflow-hidden rounded-xl border border-[#2A7A53]/45 bg-[#060A08] p-2">
            <canvas
              ref={canvasRef}
              width={720}
              height={210}
              className="block h-44 w-full rounded-lg"
              aria-label="Grafik spektrum dan gelombang frekuensi suara RVN"
            />
          </div>

          {/* Capture Controls */}
          <div className="flex flex-wrap items-center gap-3">
            {!isRecording ? (
              <button
                type="button"
                onClick={() => void startRecording()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#6EE7B7]/65 bg-[#1D563A] px-5 py-2.5 text-xs font-medium tracking-[0.14em] text-[#E7ECE8] hover:bg-[#2A7A53]"
              >
                <Mic className="h-4 w-4" aria-hidden="true" />
                <span>MULAI REKAM RVN</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopRecording}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-amber-400/65 bg-amber-950/60 px-5 py-2.5 text-xs font-medium tracking-[0.14em] text-amber-200 hover:bg-amber-900/70"
              >
                <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>HENTIKAN &amp; ANALISIS</span>
              </button>
            )}

            <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-4 py-2.5 text-xs font-medium tracking-[0.12em] text-[#E7ECE8] hover:border-[#2A7A53]">
              <Upload className="h-4 w-4 text-[#6EE7B7]" aria-hidden="true" />
              <span>UNGGAH FILE AUDIO RVN</span>
              <input
                type="file"
                accept="audio/*"
                onChange={handleUploadAudio}
                className="sr-only"
              />
            </label>
          </div>

          {micError && (
            <p className="rounded-xl border border-amber-500/35 bg-amber-950/35 px-4 py-3 text-xs leading-relaxed text-amber-200">
              {micError}
            </p>
          )}

          {/* Playback & Direct Take Export */}
          {audioUrl && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#BFC8C1]/16 bg-[#080B09] p-4">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={isPlaying ? 'Jeda audio' : 'Putar audio'}
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#2A7A53] bg-[#10251B] text-[#6EE7B7] hover:bg-[#1D563A]"
                >
                  {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                </button>
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-[#E7ECE8]">{audioFilename}</p>
                  <p className="font-mono text-[11px] text-[#7E8982]">
                    SIAP DIUNDUH UNTUK FORM AUDISI / WHATSAPP XEVIAN
                  </p>
                </div>
              </div>

              <a
                href={audioUrl}
                download={audioFilename}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#2A7A53]/70 bg-[#10251B] px-3.5 py-2 text-xs font-medium text-[#6EE7B7] hover:bg-[#1D563A] hover:text-white"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>UNDUH CLIP</span>
              </a>

              <audio
                ref={audioRef}
                src={audioUrl}
                onEnded={() => setIsPlaying(false)}
                className="hidden"
              />
            </div>
          )}
        </div>

        {/* Right: Vocal Archetype Analysis Result & Cloud Log */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl border border-[#2A7A53]/45 bg-[#0B120E] p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 text-xs font-mono tracking-[0.18em] text-[#6EE7B7]">
              <Activity className="h-4 w-4" aria-hidden="true" />
              <span>DIAGNOSIS RESONANSI RVN</span>
            </div>

            {analysis ? (
              <div className="space-y-4">
                <div>
                  <p className="text-[11px] font-mono tracking-[0.16em] text-[#7E8982]">
                    ARKETIPE SUARA TERDETEKSI
                  </p>
                  <h3 className="mt-1 font-serif text-3xl text-[#E7ECE8]">
                    {analysis.vocalArchetype}
                  </h3>
                  <p className="mt-1 font-mono text-xs text-[#6EE7B7]">
                    {analysis.recommendedRole}
                  </p>
                </div>

                <dl className="grid grid-cols-3 gap-2.5 border-y border-[#BFC8C1]/12 py-3 text-center">
                  <div className="rounded-lg bg-[#080B09] p-2.5">
                    <dt className="text-[10px] font-mono text-[#7E8982]">PITCH RATA2</dt>
                    <dd className="mt-1 font-mono text-sm font-semibold text-[#E7ECE8] tabular-nums">
                      {analysis.medianPitchHz} Hz
                    </dd>
                    <dd className="font-mono text-[10px] text-[#6EE7B7]">{analysis.noteApprox}</dd>
                  </div>
                  <div className="rounded-lg bg-[#080B09] p-2.5">
                    <dt className="text-[10px] font-mono text-[#7E8982]">STABILITAS</dt>
                    <dd className="mt-1 font-mono text-sm font-semibold text-[#6EE7B7] tabular-nums">
                      {analysis.stabilityScore}%
                    </dd>
                    <dd className="font-mono text-[10px] text-[#7E8982]">KONTROL</dd>
                  </div>
                  <div className="rounded-lg bg-[#080B09] p-2.5">
                    <dt className="text-[10px] font-mono text-[#7E8982]">AFFINITAS</dt>
                    <dd className="mt-1 font-mono text-xs font-semibold text-[#E7ECE8]">
                      {DOMINION_MAP_REGIONS[analysis.dominionAffinity].name}
                    </dd>
                    <dd className="font-mono text-[10px] text-[#7E8982]">
                      {analysis.durationSec}s
                    </dd>
                  </div>
                </dl>

                <p className="text-xs leading-relaxed text-[#BFC8C1]/90">{analysis.advice}</p>

                <div className="space-y-2 pt-2 border-t border-[#BFC8C1]/12">
                  <label className="block">
                    <span className="block text-[10px] font-mono tracking-[0.14em] text-[#7E8982] mb-1">
                      LABEL TAKE REKAMAN
                    </span>
                    <input
                      type="text"
                      maxLength={64}
                      value={takeLabel}
                      onChange={(e) => setTakeLabel(e.target.value)}
                      className="w-full rounded-lg border border-[#BFC8C1]/20 bg-[#080B09] px-3 py-2 text-xs text-[#E7ECE8] focus:border-[#2A7A53] focus:outline-none"
                    />
                  </label>

                  <button
                    type="button"
                    disabled={savingTake || authBusy}
                    onClick={() => void handleSaveCloudTake()}
                    className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[#2A7A53] bg-[#1D563A] px-4 py-2 text-xs font-medium tracking-[0.12em] text-[#E7ECE8] hover:bg-[#2A7A53] disabled:opacity-50"
                  >
                    {savingTake || authBusy ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CloudUpload className="h-4 w-4" />
                    )}
                    <span>
                      {user
                        ? 'SIMPAN LOG RESONANSI KE AKUN'
                        : 'MASUK GOOGLE & SIMPAN LOG VOKAL'}
                    </span>
                  </button>

                  {cloudNote && (
                    <p className="flex items-center gap-1.5 text-xs text-[#6EE7B7]">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>{cloudNote}</span>
                    </p>
                  )}

                  <Link
                    to="/pendaftaran?pathway=trainee"
                    onClick={() => playClick()}
                    className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-4 py-2 text-xs font-medium text-[#6EE7B7] hover:border-[#2A7A53] hover:text-white"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Daftar &amp; Lampirkan Sample Vokal →</span>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="py-8 text-center space-y-2">
                <Volume2 className="mx-auto h-7 w-7 text-[#2A7A53]" aria-hidden="true" />
                <p className="text-sm text-[#E7ECE8]">Belum ada sampel vokal yang diuji</p>
                <p className="text-xs leading-relaxed text-[#7E8982]">
                  Rekam nyanyian/rap singkat 5–15 detik atau unggah rekaman suaramu untuk melihat
                  karakter resonansi RVN-mu.
                </p>
              </div>
            )}
          </div>

          {/* Saved Vocal Logs for Authenticated User */}
          {user && savedTakes.length > 0 && (
            <div className="rounded-2xl border border-[#BFC8C1]/16 bg-[#0D1310] p-5 space-y-3">
              <p className="text-xs font-mono tracking-[0.16em] text-[#7E8982]">
                RIWAYAT UJI VOKAL TERSIMPAN ({savedTakes.length})
              </p>
              <ul className="space-y-2">
                {savedTakes.map((take) => (
                  <li
                    key={take.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#BFC8C1]/12 bg-[#080B09] px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-[#E7ECE8]">{take.takeLabel}</p>
                      <p className="font-mono text-[11px] text-[#6EE7B7]">
                        {take.vocalArchetype} · {take.medianPitchHz}Hz · {take.stabilityScore}%
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteTake(take.id)}
                      aria-label={`Hapus ${take.takeLabel}`}
                      className="text-[#7E8982] hover:text-amber-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
