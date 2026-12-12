import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  Award,
  Ban,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogIn,
  MessageSquare,
  Mic,
  Palette,
  RefreshCw,
  Shield,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { DimensionalImage } from '../components/DimensionalImage';
import { KeepersSection } from '../components/KeepersSection';
import { HERO_GATE_IMAGE } from '../data/draevenData';
import { draevenConfig } from '../data/draevenConfig';
import { usePageMeta } from '../hooks/usePageMeta';
import { useSound } from '../audio/SoundContext';
import { useFirebaseSession } from '../firebase/FirebaseContext';
import {
  createAuditionSample,
  DEFAULT_CLOSED_MESSAGE,
  fetchMyAuditionSamples,
  fetchPublicSiteConfig,
  fetchRecruitmentSettings,
  submitAuditionApplication,
  uploadSampleMediaFile,
  type ApplicantTrack,
  type AuditionApplicationRecord,
  type AuditionPathway,
  type AuditionSampleRecord,
  type AuditionStatus,
  type MemberRole,
  type PublicSiteConfigRecord,
  type RecruitmentSettingsRecord,
  type SampleCategory,
  type SampleMediaKind,
  type SampleVisibility,
} from '../firebase/chronicleService';
import { RegistrationSampleFields } from '../components/RegistrationSampleFields';
import { ApplicantSamplesManager } from '../components/ApplicantSamplesManager';
import { StaffInterviewCardPanel } from '../components/staff/StaffInterviewCardPanel';
import { JudgesConsole } from '../components/JudgesConsole';
import { AdminConsole } from '../components/admin/AdminConsole';
import {
  STAFF_DIVISIONS,
  formatStaffDivisionChoice,
  getDefaultSampleCategoryForStaff,
  parseStaffDivisionChoice,
  staffDivisionRequiresSample,
  type StaffDivisionSpec,
} from '../data/staffDivisions';

const TRAINEE_DIVISIONS = ['Vocal', 'Rap'] as const;

const EDITOR_SPECIALIZATIONS: Array<{
  label: string;
  category: SampleCategory;
  desc: string;
}> = [
  { label: 'Editor Poster', category: 'staff-editor-poster', desc: 'Poster debut, flyer & promosi' },
  { label: 'Editor Video', category: 'staff-editor-video', desc: 'Edit video RVN, TikTok & Reels' },
  { label: 'Editor Event', category: 'staff-editor-event', desc: 'Kebutuhan visual & konten event' },
  { label: 'Editor CCL', category: 'staff-editor-ccl', desc: 'Color Coded Lyrics & line dist' },
  { label: 'Editor MVL', category: 'staff-editor-mvl', desc: 'Music Video Lyric & visual MVL' },
  { label: 'All Rounder', category: 'staff-editor-all', desc: 'Menguasai semua divisi editing' },
];

function getEditorCategoryFromLabel(label: string): SampleCategory {
  const found = EDITOR_SPECIALIZATIONS.find(
    (item) => item.label.toLowerCase() === label.trim().toLowerCase()
  );
  return found ? found.category : 'staff-editor-poster';
}

function getEditorLabelFromCategory(cat: SampleCategory): string {
  const found = EDITOR_SPECIALIZATIONS.find((item) => item.category === cat);
  return found ? found.label : 'Editor Poster';
}

function getTrackDisplayLabel(track: ApplicantTrack): string {
  if (track === 'editor') return 'EDITOR (SAMPLE OPSIONAL / MENYUSUL)';
  if (track === 'staff') return 'STAFF · THE COVENANT (WAWANCARA)';
  return 'TRAINEE (VOCAL / RAP)';
}

const ROLE_LABELS: Record<MemberRole, string> = {
  audition: 'Tahap Audisi',
  trainee: 'Trainee · THE DISCOVERED',
  idol: 'Idol · THE AWAKENED',
  staff: 'Staff · THE COVENANT',
  petinggi: 'Petinggi · THE SOVEREIGN',
};

const STATUS_META: Record<
  AuditionStatus,
  { label: string; desc: string; borderClass: string; textClass: string }
> = {
  pending: {
    label: 'MENUNGGU TINJAUAN',
    desc: 'Berkas pendaftaranmu masih dalam antrean peninjauan dewan manajemen DRAEVEN’S. Periksa kembali secara berkala.',
    borderClass: 'border-white/15 bg-[#0F1613]',
    textClass: 'text-[#F1F5F3]',
  },
  reviewing: {
    label: 'TAHAP EVALUASI / TRIAL',
    desc: 'Kamu lolos ke tahap evaluasi lanjutan / masa percobaan (trial). Pantau catatan admin dan pesan di kontakmu.',
    borderClass: 'border-amber-400/45 bg-amber-950/20',
    textClass: 'text-amber-200',
  },
  accepted: {
    label: 'SELAMAT! LOLOS · DITERIMA RESMI',
    desc: 'Pintu dimensi terbuka untukmu! Kamu dinyatakan lolos dan kini tercatat aktif di Buku Chronicle Anggota DRAEVEN’S.',
    borderClass: 'border-[#5CD69C]/55 bg-[#13241D]',
    textClass: 'text-[#5CD69C]',
  },
  rejected: {
    label: 'BELUM LOLOS GELOMBANG INI',
    desc: 'Pada gelombang ini kamu belum lolos seleksi. Perbarui catatan pengalaman atau sampel karyamu lalu daftar ulang.',
    borderClass: 'border-rose-400/45 bg-rose-950/20',
    textClass: 'text-rose-200',
  },
  inactive: {
    label: 'STATUS NONAKTIF',
    desc: 'Status pendaftaran atau keanggotaanmu saat ini dinonaktifkan sementara oleh pengelola.',
    borderClass: 'border-white/15 bg-[#0F1613]',
    textClass: 'text-[#8A9991]',
  },
};

function formatDateId(ms: number): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return 'Baru saja';
  }
}

function maskContactHandle(raw: string): string {
  const s = raw.trim();
  if (s.length <= 4) return '••••';
  return `${s.slice(0, 3)}${'•'.repeat(Math.min(8, Math.max(3, s.length - 5)))}${s.slice(-2)}`;
}

function maskEmail(raw: string): string {
  const [userPart, domain] = raw.split('@');
  if (!domain) return maskContactHandle(raw);
  const visible = userPart.slice(0, 2);
  return `${visible}••••@${domain}`;
}

const SUSPENSE_MESSAGES = [
  'Membuka segel arsip THE COVENANT...',
  'Menyelaraskan frekuensi suara dan catatan evaluasi...',
  'Menarik keputusan akhir dari ruang inti DRAEVEN...',
];

export function GatePage() {
  usePageMeta(
    "PENDAFTARAN & SELEKSI — THE GATE | DRAEVEN'S ENTERTAINMENT",
    'Daftar langsung Trainee atau Staff DRAEVEN’S ENTERTAINMENT, buka segel status seleksimu, dan akses link grup resmi.'
  );

  const shouldReduceMotion = useReducedMotion();
  const { recruitment } = draevenConfig;
  const { playClick, playLock, playGateOpen } = useSound();
  const {
    user,
    isAdmin,
    isJudge,
    isBlacklisted,
    blacklistReason,
    authReady,
    authBusy,
    authError,
    signInWithGoogle,
    identity,
    vocalSummary,
    myApplication,
    setMyApplication,
    refreshMyApplication,
  } = useFirebaseSession();

  const [searchParams, setSearchParams] = useSearchParams();
  const [activeView, setActiveView] = useState<'applicant' | 'judges' | 'admin'>(() => {
    const t = searchParams.get('tab');
    if (t === 'admin') return 'admin';
    if (t === 'judges') return 'judges';
    return 'applicant';
  });
  const [isEditing, setIsEditing] = useState(false);

  const [publicConfig, setPublicConfig] = useState<PublicSiteConfigRecord>({
    isRegistrationOpen: true,
    isTraineeOpen: true,
    isStaffOpen: true,
    isEditorOpen: true,
    closedMessage: DEFAULT_CLOSED_MESSAGE,
    updatedBy: '',
    updatedAtMs: 0,
  });

  useEffect(() => {
    void fetchPublicSiteConfig().then(setPublicConfig).catch(() => undefined);
  }, []);

  const isTrackOpen = useCallback(
    (track: ApplicantTrack): boolean => {
      if (track === 'trainee') return publicConfig.isTraineeOpen;
      if (track === 'staff') return publicConfig.isStaffOpen;
      return publicConfig.isEditorOpen;
    },
    [publicConfig]
  );

  const anyTrackOpen =
    publicConfig.isTraineeOpen || publicConfig.isStaffOpen || publicConfig.isEditorOpen;

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab === 'judges') {
      setActiveView('judges');
    } else if (isAdmin && tab === 'admin') {
      setActiveView('admin');
    } else if (!tab) {
      setActiveView('applicant');
    }
  }, [isAdmin, searchParams]);

  // Suspenseful Reveal State (NEVER reveal pass/fail upfront!)
  const [revealPhase, setRevealPhase] = useState<'sealed' | 'suspense' | 'revealed'>('sealed');
  const [suspenseStep, setSuspenseStep] = useState(0);
  const [suspenseCountdown, setSuspenseCountdown] = useState(3);
  const suspenseTimerRef = useRef<number[]>([]);
  const samplesSectionRef = useRef<HTMLDivElement | null>(null);
  const [showPrivateData, setShowPrivateData] = useState(false);

  // Base Group Link Settings
  const [groupSettings, setGroupSettings] = useState<RecruitmentSettingsRecord | null>(null);
  const [copiedGroupLink, setCopiedGroupLink] = useState(false);

  // Applicant Form States
  const [applicantTrack, setApplicantTrack] = useState<ApplicantTrack>(() => {
    const p = searchParams.get('pathway');
    if (p === 'staff') return 'staff';
    if (p === 'editor') return 'editor';
    return 'trainee';
  });
  const pathway: AuditionPathway = applicantTrack === 'trainee' ? 'trainee' : 'staff';

  const [traineeDivision, setTraineeDivision] = useState<'Vocal' | 'Rap'>('Vocal');
  const [staffDivisionId, setStaffDivisionId] = useState<StaffDivisionSpec['id']>('div-01');
  const [staffPosition, setStaffPosition] = useState<string>(STAFF_DIVISIONS[0].positions[0]);
  const [editorDivision, setEditorDivision] = useState<string>('Editor Poster');
  const [bandlabRoomUrl, setBandlabRoomUrl] = useState('');

  const [realName, setRealName] = useState('');
  const [birthLine, setBirthLine] = useState('');
  const [contactHandle, setContactHandle] = useState('');
  const [faceClaim, setFaceClaim] = useState('');
  const [experienceNote, setExperienceNote] = useState('');

  // Mandatory Social Media Follow Verification States
  const [visitedSocials, setVisitedSocials] = useState<Record<string, boolean>>({});
  const [followedSocials, setFollowedSocials] = useState<Record<string, boolean>>({});
  const [followerAccounts, setFollowerAccounts] = useState('');
  const [socialStepHint, setSocialStepHint] = useState<string | null>(null);

  // Optional Sample Upload States inside Registration Form (Trainee & Editor can submit now OR later)
  const [sampleSubmissionMode, setSampleSubmissionMode] = useState<'later' | 'now'>('later');
  const [sampleCategory, setSampleCategory] = useState<SampleCategory>(() => {
    const p = searchParams.get('pathway');
    if (p === 'editor') return 'staff-editor-poster';
    return 'trainee-vocal';
  });
  const [sampleTitle, setSampleTitle] = useState('');
  const [sampleToolsUsed, setSampleToolsUsed] = useState('');
  const [sampleDescription, setSampleDescription] = useState('');
  const [sampleExternalUrl, setSampleExternalUrl] = useState('');
  const [sampleVisibility, setSampleVisibility] = useState<SampleVisibility>('admin-only');
  const [sampleFile, setSampleFile] = useState<File | Blob | null>(null);
  const [sampleFileName, setSampleFileName] = useState('');
  const [sampleMime, setSampleMime] = useState('');
  const [samplePreviewUrl, setSamplePreviewUrl] = useState<string | null>(null);
  const [samplePreviewKind, setSamplePreviewKind] = useState<'audio' | 'image' | 'video' | null>(
    null
  );

  const [submitting, setSubmitting] = useState(false);
  const [formFeedback, setFormFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  useEffect(() => {
    const p = searchParams.get('pathway');
    if (p === 'staff' || p === 'editor' || p === 'trainee') {
      setApplicantTrack(p);
      if (p === 'editor') {
        setSampleCategory('staff-editor-poster');
      } else if (p === 'trainee') {
        setSampleCategory('trainee-vocal');
      }
    }
  }, [searchParams]);

  useEffect(() => {
    if (isEditing || isAdmin) return;
    if (!isTrackOpen(applicantTrack) && anyTrackOpen) {
      if (publicConfig.isTraineeOpen) setApplicantTrack('trainee');
      else if (publicConfig.isStaffOpen) setApplicantTrack('staff');
      else if (publicConfig.isEditorOpen) setApplicantTrack('editor');
    }
  }, [applicantTrack, anyTrackOpen, isAdmin, isEditing, isTrackOpen, publicConfig]);

  useEffect(() => {
    return () => {
      if (samplePreviewUrl) URL.revokeObjectURL(samplePreviewUrl);
    };
  }, [samplePreviewUrl]);

  const clearInlineSampleMedia = () => {
    if (samplePreviewUrl) URL.revokeObjectURL(samplePreviewUrl);
    setSampleFile(null);
    setSampleFileName('');
    setSampleMime('');
    setSamplePreviewUrl(null);
    setSamplePreviewKind(null);
  };

  const [mySamples, setMySamples] = useState<AuditionSampleRecord[]>([]);

  const selectedStaffDivision =
    STAFF_DIVISIONS.find((d) => d.id === staffDivisionId) || STAFF_DIVISIONS[0];
  const staffNeedsSample =
    applicantTrack === 'staff' && selectedStaffDivision.requiresSample;

  const activeDivisionChoice =
    applicantTrack === 'trainee'
      ? traineeDivision
      : applicantTrack === 'editor'
      ? editorDivision
      : formatStaffDivisionChoice(selectedStaffDivision, staffPosition);

  const allSocialsFollowed = draevenConfig.socials.every((s) => Boolean(followedSocials[s.id]));
  const followedSocialsCount = draevenConfig.socials.filter((s) =>
    Boolean(followedSocials[s.id])
  ).length;
  const hasValidSampleExternalUrl = /^https:\/\/.+$/.test(sampleExternalUrl.trim());
  const hasAttachedAnySampleNow = Boolean(sampleFile || hasValidSampleExternalUrl);
  const divisionRequirementMet = activeDivisionChoice.length >= 2;
  const bandlabRequirementMet =
    applicantTrack !== 'trainee' ||
    !bandlabRoomUrl.trim() ||
    /^https:\/\/.+$/.test(bandlabRoomUrl.trim());
  const socialRequirementMet = allSocialsFollowed && followerAccounts.trim().length >= 2;
  const canSubmitForm = socialRequirementMet && divisionRequirementMet && bandlabRequirementMet;

  const clearSuspenseTimers = useCallback(() => {
    suspenseTimerRef.current.forEach((id) => window.clearTimeout(id));
    suspenseTimerRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearSuspenseTimers();
  }, [clearSuspenseTimers]);

  // Fetch Base Group settings whenever user is registered or admin
  const loadGroupSettings = useCallback(async () => {
    if (!user || (!myApplication && !isAdmin)) {
      setGroupSettings(null);
      return;
    }
    const cfg = await fetchRecruitmentSettings();
    if (cfg) {
      setGroupSettings(cfg);
    }
  }, [user, myApplication, isAdmin]);

  useEffect(() => {
    void loadGroupSettings();
  }, [loadGroupSettings]);

  useEffect(() => {
    if (!authReady || !user) {
      setMySamples([]);
      return;
    }
    void fetchMyAuditionSamples(user)
      .then(setMySamples)
      .catch(() => setMySamples([]));
  }, [authReady, user]);

  const startSuspenseReveal = () => {
    clearSuspenseTimers();
    playGateOpen();
    setRevealPhase('suspense');
    setSuspenseStep(0);
    setSuspenseCountdown(3);

    if (shouldReduceMotion) {
      const t = window.setTimeout(() => {
        playLock();
        setRevealPhase('revealed');
      }, 650);
      suspenseTimerRef.current.push(t);
      return;
    }

    const t1 = window.setTimeout(() => {
      playClick();
      setSuspenseStep(1);
      setSuspenseCountdown(2);
    }, 1050);

    const t2 = window.setTimeout(() => {
      playClick();
      setSuspenseStep(2);
      setSuspenseCountdown(1);
    }, 2100);

    const t3 = window.setTimeout(() => {
      playLock();
      setRevealPhase('revealed');
    }, 3150);

    suspenseTimerRef.current.push(t1, t2, t3);
  };

  const reloadMySamples = useCallback(async () => {
    if (!user) {
      setMySamples([]);
      return;
    }
    try {
      const list = await fetchMyAuditionSamples(user);
      setMySamples(list);
      await refreshMyApplication();
    } catch {
      setMySamples([]);
    }
  }, [user, refreshMyApplication]);

  const beginEditing = () => {
    if (myApplication) {
      const track = myApplication.applicantTrack;
      setApplicantTrack(track);
      if (track === 'trainee') {
        const div = myApplication.divisionChoice === 'Rap' ? 'Rap' : 'Vocal';
        setTraineeDivision(div);
        setSampleCategory(div === 'Rap' ? 'trainee-rap' : 'trainee-vocal');
      } else if (track === 'editor') {
        const spec = myApplication.divisionChoice || 'Editor Poster';
        setEditorDivision(spec);
        setSampleCategory(getEditorCategoryFromLabel(spec));
      } else {
        const parsed = parseStaffDivisionChoice(myApplication.divisionChoice || '');
        const div = parsed.division || STAFF_DIVISIONS[0];
        const pos = parsed.position || div.positions[0];
        setStaffDivisionId(div.id);
        setStaffPosition(pos);
        setSampleCategory(getDefaultSampleCategoryForStaff(div.id, pos));
        setSampleSubmissionMode(div.requiresSample ? 'now' : 'later');
      }
      setBandlabRoomUrl(myApplication.bandlabRoomUrl || '');
      setRealName(myApplication.realName);
      setBirthLine(myApplication.birthLine);
      setContactHandle(myApplication.contactHandle);
      setFaceClaim(myApplication.faceClaim);
      setExperienceNote(myApplication.experienceNote);
      setFollowerAccounts(myApplication.followerAccounts || '');
      if (myApplication.socialFollowVerified) {
        const allTrue: Record<string, boolean> = {};
        for (const soc of draevenConfig.socials) allTrue[soc.id] = true;
        setVisitedSocials(allTrue);
        setFollowedSocials(allTrue);
      }
    } else if (user?.displayName && !realName) {
      setRealName(user.displayName);
    }
    setFormFeedback(null);
    setSocialStepHint(null);
    setIsEditing(true);
  };

  useEffect(() => {
    if (!myApplication && user?.displayName && !realName) {
      setRealName(user.displayName);
    }
  }, [myApplication, user?.displayName, realName]);

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || submitting) return;
    if (isBlacklisted && !isAdmin) {
      setFormFeedback({
        type: 'err',
        text: `Akunmu masuk dalam daftar Blacklist DRAEVEN (${blacklistReason || 'Tidak dapat mendaftar'}).`,
      });
      return;
    }
    if (!isEditing && !isAdmin && (!anyTrackOpen || !isTrackOpen(applicantTrack))) {
      setFormFeedback({
        type: 'err',
        text: publicConfig.closedMessage || DEFAULT_CLOSED_MESSAGE,
      });
      return;
    }

    const cleanName = realName.trim();
    const cleanBirth = birthLine.trim();
    const cleanContact = contactHandle.trim();
    const cleanExp = experienceNote.trim();
    const cleanFollowers = followerAccounts.trim();
    const cleanSampleUrl = sampleExternalUrl.trim();
    const cleanSampleTitle = sampleTitle.trim();
    const cleanBandlab = bandlabRoomUrl.trim();
    const cleanDivision = activeDivisionChoice.trim();

    if (cleanDivision.length < 2) {
      setFormFeedback({
        type: 'err',
        text:
          applicantTrack === 'staff'
            ? 'Ketik posisi / divisi Staff yang kamu lamar (minimal 2 karakter) terlebih dahulu.'
            : 'Pilih divisi atau spesialisasi terlebih dahulu.',
      });
      return;
    }

    if (cleanBandlab && !/^https:\/\/.+$/.test(cleanBandlab)) {
      setFormFeedback({
        type: 'err',
        text: 'Jika mengisi Link BandLab Room, tautan harus diawali dengan "https://". Atau kosongkan jika menyusul.',
      });
      return;
    }

    if (!allSocialsFollowed) {
      const missingPlatforms = draevenConfig.socials
        .filter((s) => !followedSocials[s.id])
        .map((s) => s.platform)
        .join(', ');
      setFormFeedback({
        type: 'err',
        text: `Belum bisa daftar: Wajib follow dan centang seluruh akun media sosial DRAEVEN’S terlebih dahulu (${missingPlatforms}).`,
      });
      return;
    }

    if (cleanFollowers.length < 2) {
      setFormFeedback({
        type: 'err',
        text: 'Belum bisa daftar: Masukkan username TikTok / nama YouTube / kontak yang kamu pakai untuk follow akun DRAEVEN’S.',
      });
      return;
    }

    if (cleanName.length < 2) {
      setFormFeedback({ type: 'err', text: 'Nama panggilan / panggung minimal 2 karakter.' });
      return;
    }
    if (cleanBirth.length < 2) {
      setFormFeedback({
        type: 'err',
        text: 'Isi line / tahun lahir minimal 2 karakter (mis. 2007 atau 07L).',
      });
      return;
    }
    if (cleanContact.length < 4) {
      setFormFeedback({
        type: 'err',
        text: 'Masukkan kontak aktif (WhatsApp / IG / Discord) minimal 4 karakter.',
      });
      return;
    }
    if (cleanExp.length < 4) {
      setFormFeedback({
        type: 'err',
        text: 'Tuliskan minat, keahlian, atau pengalaman singkatmu minimal 4 karakter.',
      });
      return;
    }

    const canHaveSample = applicantTrack !== 'staff' || selectedStaffDivision.requiresSample;
    const hasNewSampleInput =
      canHaveSample && sampleSubmissionMode === 'now' && Boolean(sampleFile || cleanSampleUrl);

    if (canHaveSample && sampleSubmissionMode === 'now') {
      if (cleanSampleUrl && !/^https:\/\/.+$/.test(cleanSampleUrl)) {
        setFormFeedback({
          type: 'err',
          text: 'Tautan sample eksternal harus diawali dengan "https://".',
        });
        return;
      }
      if (hasNewSampleInput && cleanSampleTitle.length < 3) {
        setFormFeedback({
          type: 'err',
          text: 'Isi judul sample karya minimal 3 karakter karena kamu melampirkan file/tautan sample.',
        });
        return;
      }
    }

    playLock();
    setSubmitting(true);
    setFormFeedback(null);

    try {
      let summaryNote = '';

      if (canHaveSample) {
        if (hasNewSampleInput) {
          let uploadedMediaUrl = '';
          let uploadedMime = '';
          let resolvedKind: SampleMediaKind = 'link';

          if (sampleFile) {
            const up = await uploadSampleMediaFile(user, sampleFile, sampleMime);
            uploadedMediaUrl = up.mediaUrl;
            uploadedMime = up.mimeType;
            resolvedKind = up.mediaKind;
          }

          const created = await createAuditionSample(user, {
            pathway,
            category: sampleCategory,
            uploaderName: cleanName,
            attachedCallName: identity?.callName || '',
            title: cleanSampleTitle,
            specialtyTag: cleanDivision,
            toolsUsed: sampleToolsUsed.trim(),
            description: sampleDescription.trim(),
            mediaKind: resolvedKind,
            mediaUrl: uploadedMediaUrl,
            mimeType: uploadedMime,
            externalUrl: cleanSampleUrl,
            visibility: sampleVisibility,
          });

          const listAfter = await fetchMyAuditionSamples(user).catch(() => []);
          setMySamples(listAfter);
          const refTarget = created.externalUrl || created.mediaUrl || created.mediaKind;
          summaryNote = `${created.title} (${refTarget})`.slice(0, 240);
        } else if (mySamples.length > 0) {
          const latest = mySamples[0];
          const refTarget = latest.externalUrl || latest.mediaUrl || latest.mediaKind;
          summaryNote = `${latest.title} (${refTarget})`.slice(0, 240);
        }
      }

      const resolvedHasSample = Boolean(
        canHaveSample &&
          (hasNewSampleInput ||
            mySamples.length > 0 ||
            (applicantTrack === 'trainee' && /^https:\/\/.+$/.test(cleanBandlab)))
      );

      const saved = await submitAuditionApplication(user, {
        pathway,
        applicantTrack,
        divisionChoice: cleanDivision,
        bandlabRoomUrl: applicantTrack === 'trainee' ? cleanBandlab : '',
        realName: cleanName,
        birthLine: cleanBirth,
        contactHandle: cleanContact,
        faceClaim: faceClaim.trim(),
        experienceNote: cleanExp,
        vocalSampleNote: summaryNote,
        hasSubmittedSample: resolvedHasSample,
        socialFollowVerified: true,
        followerAccounts: cleanFollowers,
        attachedNameKey: identity?.nameKey || '',
        attachedCallName: identity?.callName || '',
        attachedDominion: identity?.dominionName || '',
        vocalRoleSnapshot: vocalSummary
          ? `${vocalSummary.recommendedRole} (${vocalSummary.vocalArchetype})`
          : '',
      });

      clearInlineSampleMedia();
      setSampleTitle('');
      setSampleToolsUsed('');
      setSampleDescription('');
      setSampleExternalUrl('');

      setMyApplication(saved);
      setIsEditing(false);
      setRevealPhase('sealed');
      setFormFeedback({
        type: 'ok',
        text:
          applicantTrack === 'staff'
            ? 'Pendaftaran Staff berhasil dikirim! Unduh Kartu Identitas Sementara (1:1) di bawah ini sebelum masuk ke Grup Base untuk wawancara.'
            : resolvedHasSample
            ? 'Pendaftaran & sample berhasil dikirim! Segel status seleksimu telah tercatat dan akses Grup Base DRAEVEN’S sudah dibuka di bawah.'
            : 'Biodata pendaftaran berhasil dikirim! Kamu bisa melengkapi pengiriman sample suara/karya kapan saja lewat menu unggah sample di bawah.',
      });
      const cfg = await fetchRecruitmentSettings();
      if (cfg) setGroupSettings(cfg);
    } catch (err) {
      setFormFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Gagal mengirim pendaftaran ke server. Pastikan koneksi stabil dan coba kembali.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const currentStatusMeta = myApplication ? STATUS_META[myApplication.status] : null;
  const activeInviteUrl = useMemo(() => {
    if (!groupSettings || !myApplication) return '';
    if (myApplication.pathway === 'staff' && groupSettings.staffGroupUrl) {
      return groupSettings.staffGroupUrl;
    }
    return groupSettings.baseGroupUrl;
  }, [groupSettings, myApplication]);

  const handleCopyInviteLink = async () => {
    if (!activeInviteUrl) return;
    playClick();
    try {
      await navigator.clipboard.writeText(activeInviteUrl);
      setCopiedGroupLink(true);
      window.setTimeout(() => setCopiedGroupLink(false), 2500);
    } catch {
      // Clipboard fallback unavailable
    }
  };

  return (
    <Layout hideFooterKeepers>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 sm:py-9 space-y-6">
        {/* Hero Banner */}
        <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#141C19] p-6 sm:p-9">
          <div className="absolute inset-0 opacity-35">
            <DimensionalImage
              src={HERO_GATE_IMAGE}
              alt="Gerbang pendaftaran DRAEVEN"
              className="h-full w-full"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0C1110] via-[#0C1110]/88 to-[#0C1110]/70" />
          </div>

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-medium text-[#5CD69C]">
                Status Audisi:{' '}
                <span className={anyTrackOpen ? 'text-[#5CD69C]' : 'text-rose-300'}>
                  {!anyTrackOpen
                    ? 'Ditutup'
                    : publicConfig.isTraineeOpen &&
                      publicConfig.isStaffOpen &&
                      publicConfig.isEditorOpen
                    ? 'Dibuka (Semua Jalur)'
                    : [
                        publicConfig.isTraineeOpen ? 'Trainee Dibuka' : 'Trainee Ditutup',
                        publicConfig.isStaffOpen ? 'Staff Dibuka' : 'Staff Ditutup',
                        publicConfig.isEditorOpen ? 'Editor Dibuka' : 'Editor Ditutup',
                      ].join(' · ')}
                </span>
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl font-medium tracking-wide text-[#F1F5F3] text-balance">
                Pendaftaran &amp; Seleksi DRAEVEN’S
              </h1>
              <p className="text-sm sm:text-base leading-relaxed text-[#C0CCC6]">
                Daftar langsung sebagai{' '}
                <strong className="font-semibold text-[#F1F5F3]">Trainee (The Discovered)</strong>,{' '}
                <strong className="font-semibold text-[#F1F5F3]">Staff (Divisi 01–06)</strong>, atau{' '}
                <strong className="font-semibold text-[#F1F5F3]">Editor</strong>. Data kontak
                pribadimu dijaga rahasia khusus untuk admin seleksi.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link
                to="/magical-app?tab=chronicle"
                onClick={() => playClick()}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-white/15 bg-[#0F1613]/90 px-4 py-2 text-xs font-medium text-[#F1F5F3] hover:border-[#5CD69C]/45 whitespace-nowrap shrink-0"
              >
                <Users className="h-3.5 w-3.5 text-[#5CD69C]" aria-hidden="true" />
                <span>Daftar Anggota Chronicle</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Workspace Mode Switcher */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#141C19] px-5 py-4">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-[#5CD69C]">
              {isAdmin
                ? 'Akses Pengelola Terverifikasi'
                : isJudge
                ? 'Mode Judges Aktif · Coach / Juri Trainee'
                : 'Portal Audisi & Penilaian'}
            </p>
            <p className="text-xs text-[#C0CCC6]">
              {isAdmin
                ? 'Kelola kelulusan pelamar, atur Kode Akses Judges & Member, link Grup Base, dan rekapan PDF.'
                : 'Pelamar mendaftar di sini, sedangkan Coach/Juri dapat masuk lewat Mode Judges dengan kode Admin.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-[#0F1613] p-1 self-start md:self-auto shrink-0">
            <button
              type="button"
              onClick={() => {
                playClick();
                setActiveView('applicant');
                setSearchParams({});
              }}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'applicant'
                  ? 'bg-[#1D6B48] text-white'
                  : 'text-[#C0CCC6] hover:text-white'
              }`}
            >
              Pendaftaran &amp; Status
            </button>

            <button
              type="button"
              onClick={() => {
                playClick();
                setActiveView('judges');
                setSearchParams({ tab: 'judges' });
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'judges'
                  ? 'bg-[#1D6B48] text-white'
                  : 'text-[#C0CCC6] hover:text-white'
              }`}
            >
              <Award className="h-3.5 w-3.5 text-[#5CD69C]" aria-hidden="true" />
              <span>Mode Judges{isJudge ? ' (Aktif)' : ''}</span>
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setActiveView('admin');
                  setSearchParams({ tab: 'admin' });
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activeView === 'admin'
                    ? 'bg-[#1D6B48] text-white'
                    : 'text-[#C0CCC6] hover:text-white'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#5CD69C]" aria-hidden="true" />
                <span>Konsol Admin</span>
              </button>
            )}
          </div>
        </div>

        {/* MAIN WORKSPACE */}
        {!authReady ? (
          <div className="flex items-center justify-center rounded-2xl border border-white/10 bg-[#141C19] py-16 gap-3 text-xs text-[#8A9991]">
            <Loader2 className="h-4 w-4 animate-spin text-[#5CD69C]" />
            <span>Memuat Gerbang Pendaftaran...</span>
          </div>
        ) : activeView === 'judges' ? (
          <JudgesConsole />
        ) : activeView === 'admin' && isAdmin && user ? (
          <AdminConsole
            user={user}
            refreshMyApplication={refreshMyApplication}
            onPublicConfigUpdated={setPublicConfig}
            onGroupSettingsUpdated={setGroupSettings}
          />
        ) : !user ? (
          /* ================= LOGGED-OUT SIGN-IN PROMPT ================= */
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 rounded-2xl border border-[#5CD69C]/30 bg-[#141C19] p-7 sm:p-9 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                {!anyTrackOpen && (
                  <div className="rounded-xl border border-rose-400/40 bg-rose-950/35 px-4 py-3 text-xs text-rose-100 space-y-1">
                    <p className="font-semibold text-rose-200">
                      Gerbang Audisi Baru Sedang Ditutup
                    </p>
                    <p>{publicConfig.closedMessage}</p>
                  </div>
                )}
                {anyTrackOpen &&
                  (!publicConfig.isTraineeOpen ||
                    !publicConfig.isStaffOpen ||
                    !publicConfig.isEditorOpen) && (
                    <div className="rounded-xl border border-amber-400/35 bg-amber-950/25 px-4 py-3 text-xs text-amber-100 space-y-1">
                      <p className="font-semibold text-amber-200">
                        Status Jalur: Trainee{' '}
                        {publicConfig.isTraineeOpen ? 'Dibuka' : 'Ditutup'} · Staff{' '}
                        {publicConfig.isStaffOpen ? 'Dibuka' : 'Ditutup'} · Editor{' '}
                        {publicConfig.isEditorOpen ? 'Dibuka' : 'Ditutup'}
                      </p>
                      <p>{publicConfig.closedMessage}</p>
                    </div>
                  )}
                <p className="text-xs font-semibold text-[#5CD69C]">
                  Formulir Online &amp; Status Seleksi
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl text-[#F1F5F3] text-balance">
                  {anyTrackOpen
                    ? 'Masuk dengan Google untuk Mengisi Formulir Audisi'
                    : 'Masuk dengan Google untuk Cek Status atau Mode Admin'}
                </h2>
                <p className="text-sm leading-relaxed text-[#C0CCC6]">
                  Data pribadi seperti nomor HP/kontak dan email hanya bisa dilihat oleh dirimu dan
                  admin seleksi—tidak pernah ditampilkan ke publik. Khusus pendaftar Staff akan
                  langsung mendapatkan Kartu Identitas Sementara (1:1) untuk wawancara di grup.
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
                  className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-xl bg-[#1D6B48] px-6 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#248057] disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  {authBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>Masuk dengan Google</span>
                </button>
                <p className="text-xs text-[#8A9991]">
                  Pengelola agensi? Masuk menggunakan akun Google admin untuk membuka Konsol Admin.
                </p>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#141C19] p-7 sm:p-9 space-y-4">
              <p className="text-xs font-semibold text-[#5CD69C]">Tiga Jalur Pendaftaran Resmi</p>
              <div className="space-y-4 border-t border-white/10 pt-4">
                <div>
                  <h3 className="font-serif text-xl text-[#F1F5F3]">01. Trainee (Vocal / Rap)</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#C0CCC6]">
                    Khusus divisi Vocal dan Rap. Isi pendataan terlebih dahulu—sample suara &amp;
                    link BandLab Room bisa dikirim langsung atau menyusul.
                  </p>
                </div>
                <div className="border-t border-white/8 pt-4">
                  <h3 className="font-serif text-xl text-[#F1F5F3]">02. Staff (Divisi 01–06)</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#C0CCC6]">
                    Pilih divisi &amp; posisi resmi. Divisi 02 (Musik) &amp; Divisi 03 (Digital)
                    melampirkan sample; divisi lainnya langsung wawancara menggunakan Kartu
                    Identitas Sementara 1:1.
                  </p>
                </div>
                <div className="border-t border-white/8 pt-4">
                  <h3 className="font-serif text-xl text-[#F1F5F3]">03. Editor Kreatif</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#C0CCC6]">
                    Pilih Poster, Video, Event, CCL, MVL, atau All Rounder. Sample karya dapat
                    dikirim saat daftar atau menyusul.
                  </p>
                </div>
              </div>
            </div>
          </section>
        ) : isBlacklisted && !isAdmin ? (
          /* ================= BLACKLISTED USER BLOCK ================= */
          <section className="rounded-2xl border border-rose-400/45 bg-[#191012] p-8 sm:p-10 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-rose-400/50 bg-rose-950/50">
              <Ban className="h-6 w-6 text-rose-300" aria-hidden="true" />
            </div>
            <p className="text-xs font-semibold text-rose-300">Akses Audisi Diblokir</p>
            <h2 className="font-serif text-3xl text-[#F1F5F3]">
              Akun Ini Masuk Dalam Daftar Blacklist DRAEVEN’S
            </h2>
            <p className="mx-auto max-w-lg text-sm leading-relaxed text-rose-100/85">
              {blacklistReason ||
                'Akun kamu dinonaktifkan dari proses pendaftaran audisi oleh pengelola DRAEVEN’S ENTERTAINMENT.'}
            </p>
            <div className="pt-2">
              <Link
                to="/pengumuman"
                className="inline-flex min-h-[42px] items-center rounded-xl border border-white/15 bg-[#141C19] px-5 py-2 text-xs text-[#F1F5F3] hover:border-[#5CD69C]/45"
              >
                Lihat Papan Pengumuman
              </Link>
            </div>
          </section>
        ) : myApplication && !isEditing ? (
          /* ================= APPLICANT SUSPENSE STATUS + TEMP STAFF CARD + BASE GROUP LINK ================= */
          <section aria-label="Status Pendaftaran Saya" className="space-y-6">
            <div className="rounded-2xl border border-white/10 bg-[#141C19] p-6 sm:p-8 space-y-6">
              {/* Applicant Header Strip */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-5">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                    <span className="text-[#5CD69C]">
                      {getTrackDisplayLabel(myApplication.applicantTrack)}
                      {myApplication.divisionChoice ? ` · ${myApplication.divisionChoice}` : ''}
                    </span>
                    {(myApplication.applicantTrack !== 'staff' ||
                      staffDivisionRequiresSample(myApplication.divisionChoice)) && (
                      myApplication.hasSubmittedSample || mySamples.length > 0 ? (
                        <span className="rounded-lg border border-[#5CD69C]/45 bg-[#182922] px-2.5 py-0.5 text-[11px] text-[#5CD69C]">
                          ✓ Sudah Mengirim Sample
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            samplesSectionRef.current?.scrollIntoView({ behavior: 'smooth' })
                          }
                          className="rounded-lg border border-amber-400/50 bg-amber-950/35 px-2.5 py-0.5 text-[11px] text-amber-200 hover:bg-amber-900/45"
                        >
                          ○ Belum Mengirim Sample · Upload Sekarang ↓
                        </button>
                      )
                    )}
                  </div>
                  <h2 className="font-serif text-3xl sm:text-4xl text-[#F1F5F3]">
                    {myApplication.realName}
                  </h2>
                  {myApplication.attachedCallName && (
                    <p className="text-xs text-[#C0CCC6]">
                      Persona Chronicle: {myApplication.attachedCallName} ({myApplication.attachedDominion})
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setRevealPhase('sealed');
                      void refreshMyApplication();
                      void loadGroupSettings();
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/15 bg-[#0F1613] px-4 py-2 text-xs font-medium text-[#F1F5F3] hover:border-[#5CD69C]/45 whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Perbarui Data</span>
                  </button>

                  {(myApplication.status === 'pending' || myApplication.status === 'rejected') && (
                    <button
                      type="button"
                      onClick={() => {
                        playClick();
                        beginEditing();
                      }}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#1D6B48] px-4 py-2 text-xs font-medium text-white hover:bg-[#248057] whitespace-nowrap shrink-0"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>
                        {myApplication.status === 'rejected' ? 'Daftar Ulang' : 'Edit Berkas'}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {formFeedback && (
                <div
                  className={`rounded-xl border px-4 py-3 text-xs ${
                    formFeedback.type === 'ok'
                      ? 'border-[#5CD69C]/45 bg-[#14251E] text-[#5CD69C]'
                      : 'border-rose-400/45 bg-rose-950/30 text-rose-200'
                  }`}
                >
                  {formFeedback.text}
                </div>
              )}

              {/* SUSPENSE REVEAL MODULE (Never spoils pass/fail upfront!) */}
              {revealPhase === 'sealed' ? (
                <div className="rounded-2xl border border-[#5CD69C]/35 bg-[#101714] p-6 sm:p-9 text-center space-y-5">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[#5CD69C]/40 bg-[#0F1613]">
                    <Lock className="h-7 w-7 text-[#5CD69C]" aria-hidden="true" />
                  </div>
                  <div className="max-w-lg mx-auto space-y-2">
                    <p className="text-xs font-semibold text-[#5CD69C]">
                      Amplop Keputusan Dimensi · Tersegel
                    </p>
                    <h3 className="font-serif text-3xl text-[#F1F5F3]">
                      Siap Membuka Hasil Seleksi, {myApplication.realName}?
                    </h3>
                    <p className="text-xs sm:text-sm leading-relaxed text-[#C0CCC6]">
                      Status kelulusanmu disimpan di balik segel gerbang. Ketuk tombol di bawah
                      untuk membuka segel dewan manajemen DRAEVEN’S secara langsung.
                    </p>
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={startSuspenseReveal}
                      className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-xl bg-[#1D6B48] px-8 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#248057] whitespace-nowrap"
                    >
                      <Eye className="h-4 w-4 text-[#5CD69C]" aria-hidden="true" />
                      <span>Lihat Status Seleksi</span>
                    </button>
                  </div>
                </div>
              ) : revealPhase === 'suspense' ? (
                <div className="rounded-2xl border border-[#5CD69C]/50 bg-[#0F1613] p-8 sm:p-10 text-center space-y-6">
                  <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
                    <motion.div
                      animate={shouldReduceMotion ? undefined : { rotate: 360 }}
                      transition={{ duration: 2.4, repeat: Infinity, ease: 'linear' }}
                      className="absolute inset-0 rounded-full border border-dashed border-[#5CD69C]/65"
                    />
                    <motion.div
                      animate={
                        shouldReduceMotion ? undefined : { scale: [1, 1.08, 1], opacity: [0.65, 1, 0.65] }
                      }
                      transition={{ duration: 0.9, repeat: Infinity }}
                      className="flex h-16 w-16 items-center justify-center rounded-full border border-[#5CD69C]/65 bg-[#14251E]"
                    >
                      <span className="font-serif text-3xl font-semibold text-[#5CD69C] tabular-nums">
                        {suspenseCountdown}
                      </span>
                    </motion.div>
                  </div>

                  <div className="max-w-md mx-auto space-y-2">
                    <p className="text-xs font-semibold text-[#5CD69C]">
                      Membuka Segel Gerbang DRAEVEN...
                    </p>
                    <p className="font-serif text-2xl text-[#F1F5F3]">
                      {SUSPENSE_MESSAGES[suspenseStep] || SUSPENSE_MESSAGES[0]}
                    </p>
                  </div>

                  <div className="mx-auto max-w-sm h-1.5 overflow-hidden rounded-full bg-[#141C19]">
                    <motion.div
                      initial={{ width: '8%' }}
                      animate={{ width: '100%' }}
                      transition={{ duration: shouldReduceMotion ? 0.6 : 3.05, ease: 'easeInOut' }}
                      className="h-full bg-[#5CD69C]"
                    />
                  </div>
                </div>
              ) : (
                currentStatusMeta && (
                  <motion.div
                    initial={shouldReduceMotion ? undefined : { opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.35 }}
                    className={`rounded-xl border p-6 sm:p-7 space-y-4 ${currentStatusMeta.borderClass}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        {myApplication.status === 'accepted' ? (
                          <CheckCircle2 className="h-6 w-6 text-[#5CD69C]" aria-hidden="true" />
                        ) : myApplication.status === 'rejected' ||
                          myApplication.status === 'inactive' ? (
                          <AlertCircle
                            className={`h-6 w-6 ${currentStatusMeta.textClass}`}
                            aria-hidden="true"
                          />
                        ) : (
                          <Clock
                            className={`h-6 w-6 ${currentStatusMeta.textClass}`}
                            aria-hidden="true"
                          />
                        )}
                        <span
                          className={`font-mono text-sm sm:text-base font-semibold tracking-[0.12em] ${currentStatusMeta.textClass}`}
                        >
                          {currentStatusMeta.label}
                        </span>
                      </div>

                      <span className="font-mono text-xs text-[#F1F5F3]">
                        Peran: {ROLE_LABELS[myApplication.assignedRole]}
                      </span>
                    </div>

                    <p className="text-sm sm:text-base leading-relaxed text-[#F1F5F3]/92">
                      {currentStatusMeta.desc}
                    </p>

                    {myApplication.adminNote && (
                      <div className="border-t border-white/10 pt-3 text-xs">
                        <span className="text-[11px] font-semibold text-[#5CD69C]">
                          Catatan dari Tim Seleksi:
                        </span>
                        <p className="mt-1 text-sm text-[#F1F5F3]">{myApplication.adminNote}</p>
                      </div>
                    )}

                    <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-white/10">
                      <button
                        type="button"
                        onClick={() => {
                          playClick();
                          setRevealPhase('sealed');
                        }}
                        className="inline-flex items-center gap-1.5 text-xs text-[#8A9991] hover:text-[#F1F5F3]"
                      >
                        <Lock className="h-3 w-3" />
                        <span>Tutup Kembali Segel</span>
                      </button>

                      {myApplication.status === 'accepted' && (
                        <Link
                          to="/magical-app?tab=chronicle"
                          onClick={() => playClick()}
                          className="text-xs font-medium text-[#5CD69C] hover:text-white"
                        >
                          Cek Namamu di Daftar Anggota Chronicle →
                        </Link>
                      )}
                    </div>
                  </motion.div>
                )
              )}

              {/* POST-REGISTRATION STAFF 1:1 TEMPORARY INTERVIEW IDENTITY CARD */}
              {myApplication.applicantTrack === 'staff' && (
                <StaffInterviewCardPanel application={myApplication} />
              )}

              {/* POST-REGISTRATION DRAEVEN'S BASE GROUP LINK */}
              <div className="rounded-2xl border border-[#5CD69C]/35 bg-[#101714] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
                <div className="space-y-1.5">
                  <p className="inline-flex items-center gap-2 text-xs font-semibold text-[#5CD69C]">
                    <MessageSquare className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {myApplication.applicantTrack === 'staff'
                        ? 'Langkah Berikutnya: Masuk Grup Base & Wawancara'
                        : 'Akses Komunitas Setelah Pendaftaran'}
                    </span>
                  </p>
                  <h3 className="font-serif text-2xl text-[#F1F5F3]">
                    {groupSettings?.groupLabel || "Grup Base DRAEVEN'S"}
                  </h3>
                  <p className="text-xs leading-relaxed text-[#C0CCC6] max-w-xl">
                    {activeInviteUrl
                      ? groupSettings?.groupNote ||
                        (myApplication.applicantTrack === 'staff'
                          ? 'Setelah mengunduh Kartu Identitas Sementara (1:1) di atas, masuk ke Grup Base untuk mengikuti wawancara Staff.'
                          : 'Silakan bergabung ke grup base resmi calon Trainee & Staff DRAEVEN’S untuk briefing dan info lanjutan.')
                      : 'Tautan undangan grup base sedang disiapkan oleh pengelola agensi. Cek kembali berkala atau hubungi CP Xevian.'}
                  </p>
                </div>

                {activeInviteUrl ? (
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <a
                      href={activeInviteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => playClick()}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#1D6B48] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#248057] whitespace-nowrap shrink-0"
                    >
                      <span>Gabung Grup Base (GC)</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      onClick={() => void handleCopyInviteLink()}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/15 bg-[#141C19] px-4 py-2.5 text-xs font-medium text-[#F1F5F3] hover:border-[#5CD69C]/45 whitespace-nowrap shrink-0"
                    >
                      {copiedGroupLink ? (
                        <Check className="h-3.5 w-3.5 text-[#5CD69C]" />
                      ) : (
                        <ClipboardCopy className="h-3.5 w-3.5" />
                      )}
                      <span>{copiedGroupLink ? 'Disalin' : 'Salin Link'}</span>
                    </button>
                  </div>
                ) : null}
              </div>

              {/* Inline Applicant Sample Manager (Trainee, Editor, AND Staff Div 02/03) */}
              {myApplication.applicantTrack === 'staff' &&
              !staffDivisionRequiresSample(myApplication.divisionChoice) ? (
                <div className="rounded-2xl border border-white/10 bg-[#101714] p-5 sm:p-6 space-y-2">
                  <p className="text-xs font-semibold text-[#5CD69C]">
                    Tahap Wawancara Staff · {myApplication.divisionChoice || 'The Covenant'}
                  </p>
                  <p className="text-sm text-[#C0CCC6]">
                    Divisi pilihanmu tidak memerlukan unggahan sample karya. Unduh Kartu Identitas
                    Sementara (1:1) di atas, lalu bergabung ke Grup Base DRAEVEN’S untuk mengikuti
                    sesi wawancara.
                  </p>
                </div>
              ) : (
                <div ref={samplesSectionRef}>
                  <ApplicantSamplesManager
                    user={user}
                    pathway={myApplication.pathway}
                    staffDivisionId={
                      myApplication.applicantTrack === 'staff'
                        ? parseStaffDivisionChoice(myApplication.divisionChoice).division?.id || null
                        : null
                    }
                    uploaderName={myApplication.realName}
                    attachedCallName={myApplication.attachedCallName}
                    samples={mySamples}
                    onSamplesChanged={reloadMySamples}
                  />
                </div>
              )}

              {/* Privacy-Masked Submitted Personal Summary */}
              <div className="border-t border-white/10 pt-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-medium text-[#8A9991]">
                    Ringkasan Data Pribadi (Hanya Kamu &amp; Admin yang Dapat Melihat)
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setShowPrivateData((v) => !v);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5CD69C] hover:text-white"
                  >
                    {showPrivateData ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        <span>Sembunyikan Data Pribadi</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        <span>Tampilkan Data Pribadi Saya</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
                  <div className="space-y-1">
                    <span className="block text-[11px] font-medium text-[#8A9991]">
                      Email &amp; Line Kelahiran
                    </span>
                    <p className="text-sm text-[#F1F5F3] font-mono">
                      {showPrivateData
                        ? `${myApplication.applicantEmail} · Line ${myApplication.birthLine}`
                        : `${maskEmail(myApplication.applicantEmail)} · Line ••••`}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <span className="block text-[11px] font-medium text-[#8A9991]">
                      Kontak Pribadi (No. HP / WA / IG)
                    </span>
                    <p className="text-sm text-[#F1F5F3] font-mono">
                      {showPrivateData
                        ? myApplication.contactHandle
                        : maskContactHandle(myApplication.contactHandle)}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <span className="block text-[11px] font-medium text-[#8A9991]">
                      Divisi &amp; Tautan Terlampir
                    </span>
                    <p className="text-sm text-[#F1F5F3]">
                      {myApplication.divisionChoice || '—'}
                      {myApplication.faceClaim ? ` · FC: ${myApplication.faceClaim}` : ''}
                    </p>
                    {myApplication.bandlabRoomUrl && (
                      <a
                        href={myApplication.bandlabRoomUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-xs text-[#5CD69C] hover:text-white"
                      >
                        <span>BandLab Room Terlampir</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                    {myApplication.vocalRoleSnapshot && (
                      <p className="text-[#C0CCC6]">{myApplication.vocalRoleSnapshot}</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4 text-xs text-[#8A9991]">
                <span className="tabular-nums">
                  Terakhir diperbarui: {formatDateId(myApplication.updatedAtMs)}
                </span>
                <Link
                  to="/magical-app?tab=chronicle"
                  onClick={() => playClick()}
                  className="font-medium text-[#5CD69C] hover:text-white"
                >
                  Lihat Buku Chronicle &amp; Daftar Anggota →
                </Link>
              </div>
            </div>
          </section>
        ) : !anyTrackOpen && !myApplication && !isAdmin ? (
          /* ================= CLOSED REGISTRATION GATE FOR NEW APPLICANTS ================= */
          <section className="rounded-2xl border border-rose-400/40 bg-[#141C19] p-8 sm:p-10 text-center space-y-5">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-rose-400/45 bg-rose-950/40">
              <Lock className="h-6 w-6 text-rose-300" aria-hidden="true" />
            </div>
            <p className="text-xs font-semibold text-rose-300">
              Status Rekrutmen · Ditutup
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#F1F5F3]">
              Pendaftaran Audisi Sedang Ditutup
            </h2>
            <p className="mx-auto max-w-xl text-sm leading-relaxed text-[#C0CCC6]">
              {publicConfig.closedMessage || DEFAULT_CLOSED_MESSAGE}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                to="/pengumuman"
                className="inline-flex min-h-[44px] items-center rounded-xl bg-[#1D6B48] px-5 py-2 text-xs font-semibold text-white hover:bg-[#248057]"
              >
                Pantau Papan Pengumuman
              </Link>
              <Link
                to="/magical-app?tab=chronicle"
                className="inline-flex min-h-[44px] items-center rounded-xl border border-white/15 bg-[#0F1613] px-5 py-2 text-xs text-[#F1F5F3] hover:border-[#5CD69C]/45"
              >
                Lihat Daftar Anggota Chronicle
              </Link>
            </div>
          </section>
        ) : (
          /* ================= DIRECT IN-WEB REGISTRATION FORM ================= */
          <section aria-label="Formulir Pendaftaran Resmi" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={(e) => void handleSubmitApplication(e)}
              className="lg:col-span-8 rounded-2xl border border-white/10 bg-[#141C19] p-6 sm:p-8 space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <p className="text-xs font-semibold text-[#5CD69C]">
                    Formulir Pendaftaran Resmi · Privasi Terjaga
                  </p>
                  <h2 className="mt-1 font-serif text-3xl text-[#F1F5F3]">
                    {isEditing ? 'Perbarui Berkas Pendaftaran' : 'Daftar sebagai Warga DRAEVEN’S'}
                  </h2>
                </div>
                {isEditing && (
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setIsEditing(false);
                    }}
                    className="rounded-xl border border-white/15 bg-[#0F1613] px-4 py-2 text-xs text-[#C0CCC6] hover:text-white"
                  >
                    Batal
                  </button>
                )}
              </div>

              {/* Track Selector */}
              <div className="space-y-4">
                <label className="block text-xs font-semibold text-[#C0CCC6]">
                  01. Pilih Jalur Pendaftaran &amp; Divisi *
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(
                    [
                      {
                        track: 'trainee' as const,
                        title: 'Trainee',
                        desc: 'Divisi Vocal & Rap + Link BandLab Room & sample suara.',
                        icon: Mic,
                        open: publicConfig.isTraineeOpen,
                      },
                      {
                        track: 'staff' as const,
                        title: 'Staff',
                        desc: 'Pilih Divisi 01–06 & posisi. Dapat Kartu Wawancara 1:1.',
                        icon: Shield,
                        open: publicConfig.isStaffOpen,
                      },
                      {
                        track: 'editor' as const,
                        title: 'Editor',
                        desc: 'Poster, Video, Event, CCL, MVL, atau All Rounder.',
                        icon: Palette,
                        open: publicConfig.isEditorOpen,
                      },
                    ] as const
                  ).map((item) => {
                    const Icon = item.icon;
                    const keepOwnClosedTrack =
                      isEditing && myApplication?.applicantTrack === item.track;
                    const trackDisabled = !item.open && !isAdmin && !keepOwnClosedTrack;
                    const active = applicantTrack === item.track;

                    return (
                      <button
                        key={item.track}
                        type="button"
                        disabled={trackDisabled}
                        onClick={() => {
                          if (trackDisabled) return;
                          playClick();
                          setApplicantTrack(item.track);
                          if (item.track === 'trainee') {
                            setSampleCategory(
                              traineeDivision === 'Rap' ? 'trainee-rap' : 'trainee-vocal'
                            );
                          } else if (item.track === 'editor') {
                            setSampleCategory(getEditorCategoryFromLabel(editorDivision));
                          } else {
                            setSampleCategory(
                              getDefaultSampleCategoryForStaff(selectedStaffDivision.id, staffPosition)
                            );
                            if (selectedStaffDivision.requiresSample) {
                              setSampleSubmissionMode('now');
                            }
                          }
                        }}
                        className={`rounded-xl border p-4 text-left transition-colors ${
                          trackDisabled
                            ? 'cursor-not-allowed border-rose-400/25 bg-[#0F1613]/55 text-[#8A9991] opacity-65'
                            : active
                            ? 'border-[#5CD69C]/75 bg-[#182922] text-[#F1F5F3]'
                            : 'border-white/10 bg-[#0F1613] text-[#C0CCC6] hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-serif text-xl font-medium">{item.title}</span>
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              item.open ? 'text-[#5CD69C]' : 'text-rose-300'
                            }`}
                            aria-hidden="true"
                          />
                        </div>
                        <p className="mt-1 text-xs opacity-85">{item.desc}</p>
                        <p
                          className={`mt-2 text-[11px] font-medium ${
                            item.open ? 'text-[#5CD69C]' : 'text-rose-300'
                          }`}
                        >
                          {item.open ? '● Dibuka' : '○ Ditutup'}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {(!publicConfig.isTraineeOpen ||
                  !publicConfig.isStaffOpen ||
                  !publicConfig.isEditorOpen) && (
                  <p className="rounded-xl border border-amber-400/35 bg-amber-950/25 px-4 py-2.5 text-xs text-amber-100">
                    <span className="font-semibold text-amber-200">Info Jalur: </span>
                    {publicConfig.closedMessage}
                  </p>
                )}

                {/* Track-Specific Division Fields */}
                {applicantTrack === 'trainee' && (
                  <div className="rounded-2xl border border-white/10 bg-[#0F1613] p-4 sm:p-5 space-y-4">
                    <div className="space-y-2">
                      <span className="block text-xs font-semibold text-[#5CD69C]">
                        Divisi Trainee (Vocal / Rap) *
                      </span>
                      <div className="grid grid-cols-2 gap-3">
                        {TRAINEE_DIVISIONS.map((div) => (
                          <button
                            key={div}
                            type="button"
                            onClick={() => {
                              playClick();
                              setTraineeDivision(div);
                              setSampleCategory(div === 'Rap' ? 'trainee-rap' : 'trainee-vocal');
                            }}
                            className={`rounded-xl border px-4 py-3 text-left transition-colors ${
                              traineeDivision === div
                                ? 'border-[#5CD69C]/75 bg-[#182922] text-[#F1F5F3]'
                                : 'border-white/10 bg-[#141C19] text-[#C0CCC6] hover:border-white/25'
                            }`}
                          >
                            <p className="font-serif text-lg font-medium text-[#F1F5F3]">{div}</p>
                            <p className="text-[11px] text-[#8A9991]">
                              {div === 'Vocal'
                                ? 'Main / Lead / Sub Vocal RVN'
                                : 'Main / Lead Rapper & Rhythm'}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>

                    <label className="block space-y-1.5">
                      <span className="block text-xs font-medium text-[#5CD69C]">
                        Link BandLab Room Kamu (Opsional — Bisa Menyusul)
                      </span>
                      <input
                        type="url"
                        maxLength={300}
                        value={bandlabRoomUrl}
                        onChange={(e) => setBandlabRoomUrl(e.target.value)}
                        placeholder="https://www.bandlab.com/... (boleh dikosongkan dulu)"
                        className="w-full rounded-xl border border-white/12 bg-[#141C19] px-3.5 py-2.5 text-sm text-[#F1F5F3] placeholder:text-[#8A9991] focus:border-[#5CD69C]/60 focus:outline-none"
                      />
                    </label>
                  </div>
                )}

                {applicantTrack === 'staff' && (
                  <div className="rounded-2xl border border-white/10 bg-[#0F1613] p-4 sm:p-5 space-y-5">
                    {/* Step A: Pick Division 01–06 */}
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#5CD69C]">
                          1A. Pilih Divisi Staff (Division 01 – 06) *
                        </span>
                        <span className="text-[11px] text-[#8A9991]">
                          Div 02 &amp; Div 03 melampirkan sample
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {STAFF_DIVISIONS.map((div) => {
                          const selected = staffDivisionId === div.id;
                          return (
                            <button
                              key={div.id}
                              type="button"
                              onClick={() => {
                                playClick();
                                const nextPos = div.positions[0];
                                setStaffDivisionId(div.id);
                                setStaffPosition(nextPos);
                                setSampleCategory(getDefaultSampleCategoryForStaff(div.id, nextPos));
                                setSampleSubmissionMode(div.requiresSample ? 'now' : 'later');
                              }}
                              className={`rounded-xl border p-3.5 text-left transition-colors ${
                                selected
                                  ? 'border-[#5CD69C]/75 bg-[#182922] text-[#F1F5F3]'
                                  : 'border-white/10 bg-[#141C19] text-[#C0CCC6] hover:border-white/25'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-mono font-semibold text-[#5CD69C]">
                                  {div.code}
                                </span>
                                <span
                                  className={`text-[10px] font-medium px-2 py-0.5 rounded-md ${
                                    div.requiresSample
                                      ? 'bg-[#1D6B48]/40 text-[#5CD69C]'
                                      : 'bg-white/5 text-[#8A9991]'
                                  }`}
                                >
                                  {div.requiresSample ? 'Upload Sample' : 'Tanpa Sample'}
                                </span>
                              </div>
                              <p className="mt-1 text-sm font-semibold text-[#F1F5F3]">
                                {div.shortTitle}
                              </p>
                              <p className="mt-1 text-[11px] leading-relaxed text-[#8A9991]">
                                {div.description}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Step B: Pick Position inside chosen division */}
                    <div className="space-y-2.5 border-t border-white/10 pt-4">
                      <span className="block text-xs font-semibold text-[#5CD69C]">
                        1B. Pilih Posisi pada {selectedStaffDivision.code} —{' '}
                        {selectedStaffDivision.shortTitle} *
                      </span>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {selectedStaffDivision.positions.map((pos) => {
                          const active = staffPosition === pos;
                          return (
                            <button
                              key={pos}
                              type="button"
                              onClick={() => {
                                playClick();
                                setStaffPosition(pos);
                                setSampleCategory(
                                  getDefaultSampleCategoryForStaff(selectedStaffDivision.id, pos)
                                );
                              }}
                              className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-left text-xs font-medium transition-colors ${
                                active
                                  ? 'border-[#5CD69C]/75 bg-[#182922] text-white'
                                  : 'border-white/10 bg-[#141C19] text-[#C0CCC6] hover:border-white/25'
                              }`}
                            >
                              <span>{pos}</span>
                              {active && <Check className="h-4 w-4 text-[#5CD69C] shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <p className="rounded-xl border border-[#5CD69C]/25 bg-[#13211B] px-3.5 py-2.5 text-xs text-[#C0CCC6]">
                      <strong className="text-[#5CD69C]">
                        {selectedStaffDivision.requiresSample
                          ? 'Divisi Dengan Sample:'
                          : 'Jalur Wawancara Langsung:'}
                      </strong>{' '}
                      {selectedStaffDivision.requiresSample
                        ? `${selectedStaffDivision.sampleHint} Setelah mendaftar, kamu juga langsung memperoleh Kartu Identitas Sementara (1:1) untuk wawancara di Grup Base.`
                        : 'Divisi ini tidak memerlukan unggahan sample karya. Setelah mengirim formulir, unduh Kartu Identitas Sementara (1:1) yang langsung muncul untuk sesi wawancara di Grup Base.'}
                    </p>
                  </div>
                )}

                {applicantTrack === 'editor' && (
                  <div className="rounded-2xl border border-white/10 bg-[#0F1613] p-4 sm:p-5 space-y-2.5">
                    <span className="block text-xs font-semibold text-[#5CD69C]">
                      Pilih Bidang Editor *
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {EDITOR_SPECIALIZATIONS.map((spec) => (
                        <button
                          key={spec.label}
                          type="button"
                          onClick={() => {
                            playClick();
                            setEditorDivision(spec.label);
                            setSampleCategory(spec.category);
                          }}
                          className={`rounded-xl border p-3 text-left transition-colors ${
                            editorDivision === spec.label
                              ? 'border-[#5CD69C]/75 bg-[#182922] text-[#F1F5F3]'
                              : 'border-white/10 bg-[#141C19] text-[#C0CCC6] hover:border-white/25'
                          }`}
                        >
                          <p className="text-xs font-semibold text-[#F1F5F3]">{spec.label}</p>
                          <p className="mt-0.5 text-[11px] text-[#8A9991]">{spec.desc}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Mandatory Social Media Follow Gate */}
              <div className="rounded-2xl border border-white/10 bg-[#0F1613] p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-3">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-[#5CD69C]">
                      02. Syarat Wajib: Follow Media Sosial DRAEVEN’S
                    </p>
                    <h3 className="font-serif text-2xl text-[#F1F5F3]">
                      Wajib Follow Semua Akun Resmi Sebelum Mendaftar
                    </h3>
                    <p className="text-xs text-[#C0CCC6]">
                      Klik tombol Buka &amp; Follow di setiap akun di bawah ini, lalu centang tanda
                      konfirmasinya agar tombol pendaftaran terbuka.
                    </p>
                  </div>
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      allSocialsFollowed ? 'text-[#5CD69C]' : 'text-amber-300'
                    }`}
                  >
                    {followedSocialsCount}/{draevenConfig.socials.length} Terikuti
                  </span>
                </div>

                <div className="space-y-2.5">
                  {draevenConfig.socials.map((soc) => {
                    const visited = Boolean(visitedSocials[soc.id]);
                    const checked = Boolean(followedSocials[soc.id]);
                    return (
                      <div
                        key={soc.id}
                        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                          checked
                            ? 'border-[#5CD69C]/60 bg-[#182922]'
                            : 'border-white/10 bg-[#141C19]'
                        }`}
                      >
                        <div className="space-y-0.5 min-w-0">
                          <p className="text-xs font-semibold text-[#F1F5F3]">
                            {soc.platform}{' '}
                            <span className="font-mono text-[#5CD69C] font-normal">
                              · {soc.handle}
                            </span>
                          </p>
                          <p className="text-[11px] text-[#8A9991]">{soc.description}</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <a
                            href={soc.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => {
                              playClick();
                              setSocialStepHint(null);
                              setVisitedSocials((prev) => ({ ...prev, [soc.id]: true }));
                            }}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#1D6B48] px-3 py-1.5 text-[11px] font-medium text-white hover:bg-[#248057] whitespace-nowrap"
                          >
                            <span>{visited ? 'Buka Lagi' : 'Buka & Follow'}</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>

                          <button
                            type="button"
                            onClick={() => {
                              playClick();
                              if (!visited && !checked) {
                                setSocialStepHint(
                                  `Buka tautan ${soc.platform} (${soc.handle}) lewat tombol "Buka & Follow" terlebih dahulu sebelum mencentang konfirmasi.`
                                );
                                return;
                              }
                              setSocialStepHint(null);
                              setFollowedSocials((prev) => ({ ...prev, [soc.id]: !checked }));
                            }}
                            aria-pressed={checked}
                            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                              checked
                                ? 'border-[#5CD69C]/75 bg-[#14251E] text-[#5CD69C]'
                                : 'border-white/15 bg-[#0F1613] text-[#C0CCC6] hover:border-white/30'
                            }`}
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{checked ? 'Sudah Follow' : 'Konfirmasi Follow'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {socialStepHint && (
                  <p className="rounded-xl border border-amber-400/40 bg-amber-950/30 px-3.5 py-2 text-xs text-amber-200">
                    {socialStepHint}
                  </p>
                )}

                <label className="block space-y-1.5 pt-1">
                  <span className="block text-xs font-medium text-[#C0CCC6]">
                    Username Akunmu yang Dipakai Follow (Untuk Cek Admin) *
                  </span>
                  <input
                    type="text"
                    required
                    maxLength={160}
                    value={followerAccounts}
                    onChange={(e) => setFollowerAccounts(e.target.value)}
                    placeholder="Contoh: TikTok @rina_rvn · YouTube Rina Official"
                    className="w-full rounded-xl border border-white/12 bg-[#141C19] px-3.5 py-2.5 text-sm text-[#F1F5F3] placeholder:text-[#8A9991] focus:border-[#5CD69C]/60 focus:outline-none"
                  />
                </label>
              </div>

              {/* Biodata & Input Fields */}
              <div className="space-y-4">
                <p className="text-xs font-semibold text-[#C0CCC6]">
                  03. Data Diri &amp; Pengalaman Pendaftar
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <span className="block text-xs font-medium text-[#C0CCC6]">
                      Nama Panggilan / Panggung *
                    </span>
                    <input
                      type="text"
                      required
                      maxLength={64}
                      value={realName}
                      onChange={(e) => setRealName(e.target.value)}
                      placeholder="Contoh: Raka / Yerin"
                      className="w-full rounded-xl border border-white/12 bg-[#0F1613] px-3.5 py-2.5 text-sm text-[#F1F5F3] placeholder:text-[#8A9991] focus:border-[#5CD69C]/60 focus:outline-none"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="block text-xs font-medium text-[#C0CCC6]">
                      Line / Tahun Kelahiran (Privat) *
                    </span>
                    <input
                      type="text"
                      required
                      maxLength={16}
                      value={birthLine}
                      onChange={(e) => setBirthLine(e.target.value)}
                      placeholder="Contoh: 2008 atau 08L"
                      className="w-full rounded-xl border border-white/12 bg-[#0F1613] px-3.5 py-2.5 text-sm text-[#F1F5F3] placeholder:text-[#8A9991] focus:border-[#5CD69C]/60 focus:outline-none"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="block text-xs font-medium text-[#C0CCC6]">
                      No. HP / WhatsApp / IG (Khusus Admin) *
                    </span>
                    <input
                      type="text"
                      required
                      maxLength={64}
                      value={contactHandle}
                      onChange={(e) => setContactHandle(e.target.value)}
                      placeholder="Contoh: 0812xxxx atau IG @nama"
                      className="w-full rounded-xl border border-white/12 bg-[#0F1613] px-3.5 py-2.5 text-sm text-[#F1F5F3] placeholder:text-[#8A9991] focus:border-[#5CD69C]/60 focus:outline-none"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="block text-xs font-medium text-[#C0CCC6]">
                      Face Claim / Referensi Idol (Opsional)
                    </span>
                    <input
                      type="text"
                      maxLength={64}
                      value={faceClaim}
                      onChange={(e) => setFaceClaim(e.target.value)}
                      placeholder="Contoh: Karina / Sunoo / OC"
                      className="w-full rounded-xl border border-white/12 bg-[#0F1613] px-3.5 py-2.5 text-sm text-[#F1F5F3] placeholder:text-[#8A9991] focus:border-[#5CD69C]/60 focus:outline-none"
                    />
                  </label>
                </div>

                <label className="block space-y-1.5">
                  <span className="block text-xs font-medium text-[#C0CCC6]">
                    {applicantTrack === 'staff'
                      ? 'Pengalaman, Kesiapan Wawancara & Komitmen Staff *'
                      : applicantTrack === 'editor'
                      ? 'Pengalaman Editing, Aplikasi & Komitmen *'
                      : 'Karakter Suara (Vocal/Rap), Pengalaman & Alasan Bergabung *'}
                  </span>
                  <textarea
                    required
                    rows={4}
                    maxLength={500}
                    value={experienceNote}
                    onChange={(e) => setExperienceNote(e.target.value)}
                    placeholder={
                      applicantTrack === 'staff'
                        ? 'Ceritakan kesiapanmu pada posisi staff tersebut, pengalaman, dan jam aktifmu...'
                        : applicantTrack === 'editor'
                        ? 'Ceritakan pengalaman mengeditmu (Poster/Video/Event/CCL/MVL) dan aplikasi yang dikuasai...'
                        : 'Ceritakan karakter suaramu di Vocal/Rap, pengalaman bernyanyi, dan alasan memilih DRAEVEN’S...'
                    }
                    className="w-full rounded-xl border border-white/12 bg-[#0F1613] px-3.5 py-2.5 text-sm text-[#F1F5F3] placeholder:text-[#8A9991] focus:border-[#5CD69C]/60 focus:outline-none"
                  />
                </label>
              </div>

              {/* Conditional Sample Upload (Trainee, Editor, AND Staff Div 02/03) OR Direct Interview Notice */}
              {applicantTrack === 'staff' && !staffNeedsSample ? (
                <div className="rounded-2xl border border-white/10 bg-[#0F1613] p-5 sm:p-6 space-y-2">
                  <p className="text-xs font-semibold text-[#5CD69C]">
                    04. Seleksi Divisi Tanpa Sample (Wawancara Langsung)
                  </p>
                  <h3 className="font-serif text-2xl text-[#F1F5F3]">
                    Dapatkan Kartu Identitas Sementara (1:1) &amp; Langsung Wawancara
                  </h3>
                  <p className="text-xs leading-relaxed text-[#C0CCC6]">
                    Pelamar{' '}
                    <strong className="text-white">
                      {selectedStaffDivision.code} ({staffPosition})
                    </strong>{' '}
                    tidak perlu mengunggah sample. Setelah mengirim formulir ini, kamu akan langsung
                    memperoleh Kartu Identitas Sementara (1:1) untuk digunakan saat wawancara di
                    Grup Base DRAEVEN’S.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-[#C0CCC6]">
                    04. Unggah Sample Karya ({activeDivisionChoice})
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        playClick();
                        setSampleSubmissionMode('now');
                      }}
                      className={`rounded-xl border p-4 text-left transition-colors ${
                        sampleSubmissionMode === 'now'
                          ? 'border-[#5CD69C]/75 bg-[#182922] text-[#F1F5F3]'
                          : 'border-white/10 bg-[#0F1613] text-[#C0CCC6] hover:border-white/25'
                      }`}
                    >
                      <p className="text-xs font-semibold text-[#F1F5F3]">
                        Upload Sample Sekarang
                      </p>
                      <p className="mt-1 text-[11px] text-[#8A9991]">
                        {staffNeedsSample
                          ? 'Khusus Divisi 02 (Musik) & Divisi 03 (Digital), tombol upload sample aktif di bawah ini.'
                          : 'Sudah menyiapkan audio/video/poster atau tautan Drive? Lampirkan langsung di sini.'}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        playClick();
                        setSampleSubmissionMode('later');
                      }}
                      className={`rounded-xl border p-4 text-left transition-colors ${
                        sampleSubmissionMode === 'later'
                          ? 'border-[#5CD69C]/75 bg-[#182922] text-[#F1F5F3]'
                          : 'border-white/10 bg-[#0F1613] text-[#C0CCC6] hover:border-white/25'
                      }`}
                    >
                      <p className="text-xs font-semibold text-[#F1F5F3]">
                        Upload Sample Menyusul
                      </p>
                      <p className="mt-1 text-[11px] text-[#8A9991]">
                        Kirim biodata dulu, lalu unggah file sample karya kapan saja dari halaman status.
                      </p>
                    </button>
                  </div>

                  {sampleSubmissionMode === 'now' && (
                    <RegistrationSampleFields
                      pathway={pathway}
                      staffDivisionId={
                        applicantTrack === 'staff' ? selectedStaffDivision.id : null
                      }
                      category={sampleCategory}
                      onCategoryChange={(nextCat) => {
                        setSampleCategory(nextCat);
                        if (applicantTrack === 'trainee') {
                          setTraineeDivision(nextCat === 'trainee-rap' ? 'Rap' : 'Vocal');
                        } else if (applicantTrack === 'editor') {
                          setEditorDivision(getEditorLabelFromCategory(nextCat));
                        }
                      }}
                      title={sampleTitle}
                      onTitleChange={setSampleTitle}
                      toolsUsed={sampleToolsUsed}
                      onToolsUsedChange={setSampleToolsUsed}
                      description={sampleDescription}
                      onDescriptionChange={setSampleDescription}
                      externalUrl={sampleExternalUrl}
                      onExternalUrlChange={setSampleExternalUrl}
                      visibility={sampleVisibility}
                      onVisibilityChange={setSampleVisibility}
                      selectedFile={sampleFile}
                      selectedFileName={sampleFileName}
                      localPreviewUrl={samplePreviewUrl}
                      localPreviewKind={samplePreviewKind}
                      onFileSelected={(file, fileName, mime, kind) => {
                        if (samplePreviewUrl) URL.revokeObjectURL(samplePreviewUrl);
                        setSampleFile(file);
                        setSampleFileName(fileName);
                        setSampleMime(mime);
                        setSamplePreviewUrl(URL.createObjectURL(file));
                        setSamplePreviewKind(kind);
                      }}
                      onClearMedia={clearInlineSampleMedia}
                      existingSamplesCount={mySamples.length}
                      required={false}
                    />
                  )}
                </div>
              )}

              <p className="text-xs text-[#8A9991]">
                Data nomor HP, kontak, dan tahun lahir dijaga privat (hanya kamu dan admin
                seleksi yang dapat melihat).
              </p>

              {/* Pre-submit Gate Checklist */}
              <div className="rounded-xl border border-white/10 bg-[#0F1613] p-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
                <span className={divisionRequirementMet ? 'text-[#5CD69C]' : 'text-amber-300'}>
                  {divisionRequirementMet ? '✓' : '○'}{' '}
                  {applicantTrack === 'staff'
                    ? `Staff: ${activeDivisionChoice}`
                    : `Divisi: ${activeDivisionChoice}`}
                </span>
                {applicantTrack === 'trainee' && (
                  <span className={bandlabRequirementMet ? 'text-[#5CD69C]' : 'text-amber-300'}>
                    {bandlabRequirementMet
                      ? bandlabRoomUrl.trim()
                        ? '✓ Link BandLab Valid'
                        : '✓ BandLab Opsional'
                      : '○ Link BandLab harus https://'}
                  </span>
                )}
                <span className={socialRequirementMet ? 'text-[#5CD69C]' : 'text-amber-300'}>
                  {socialRequirementMet ? '✓' : '○'} Follow {draevenConfig.socials.length} Medsos ({followedSocialsCount}/{draevenConfig.socials.length})
                </span>
                {applicantTrack === 'staff' && !staffNeedsSample ? (
                  <span className="text-[#5CD69C]">✓ Tanpa Sample (Kartu 1:1 &amp; Wawancara GC)</span>
                ) : (
                  <span className="text-[#5CD69C]">
                    ✓{' '}
                    {hasAttachedAnySampleNow || mySamples.length > 0
                      ? 'Sample Siap Diunggah'
                      : 'Sample Opsional / Menyusul'}
                  </span>
                )}
              </div>

              {formFeedback && (
                <p
                  className={`rounded-xl border px-4 py-3 text-xs ${
                    formFeedback.type === 'ok'
                      ? 'border-[#5CD69C]/45 bg-[#14251E] text-[#5CD69C]'
                      : 'border-rose-400/45 bg-rose-950/35 text-rose-200'
                  }`}
                >
                  {formFeedback.text}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting || !canSubmitForm}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#1D6B48] px-6 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#248057] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : !canSubmitForm ? (
                  <Lock className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <UserCheck className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {submitting
                    ? 'Mengirim Pendaftaran...'
                    : !divisionRequirementMet
                    ? 'Pilih Divisi & Posisi Dulu'
                    : !bandlabRequirementMet
                    ? 'Format Link BandLab Harus Diawali https://'
                    : !socialRequirementMet
                    ? 'Follow Semua Medsos DRAEVEN’S Dulu'
                    : isEditing
                    ? 'Simpan & Kirim Ulang Berkas'
                    : applicantTrack === 'staff'
                    ? 'Kirim Pendaftaran & Buat Kartu Wawancara (1:1)'
                    : 'Kirim Pendaftaran & Buka Akses Grup Base'}
                </span>
              </button>
            </form>

            {/* Sidebar: Auto-Attached Lore Profile */}
            <aside className="lg:col-span-4 rounded-2xl border border-white/10 bg-[#141C19] p-6 space-y-5 h-fit">
              <div className="space-y-1 border-b border-white/10 pb-3">
                <p className="text-xs font-semibold text-[#5CD69C]">
                  Profil Warga Terhubung
                </p>
                <p className="text-xs text-[#8A9991]">
                  Akun Google {maskEmail(user.email || '')}.
                </p>
              </div>

              <div className="space-y-4 text-xs">
                <div className="space-y-1">
                  <span className="block text-[11px] font-medium text-[#8A9991]">
                    Nama Fantasi 1-of-1 (Chronicle)
                  </span>
                  {identity ? (
                    <>
                      <p className="font-serif text-xl text-[#F1F5F3]">{identity.callName}</p>
                      <p className="text-[#5CD69C]">
                        {identity.dominionName} · {identity.citizenCode}
                      </p>
                    </>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-[#C0CCC6]">
                        Belum punya nama fantasi unik. Disarankan membuatnya agar otomatis tercatat di
                        Buku Chronicle.
                      </p>
                      <Link
                        to="/magical-app?tab=quiz"
                        className="inline-block font-semibold text-[#5CD69C] hover:text-white"
                      >
                        Buat Nama di Kuis Identitas →
                      </Link>
                    </div>
                  )}
                </div>

                <div className="border-t border-white/10 pt-3 space-y-1">
                  <span className="block text-[11px] font-medium text-[#8A9991]">
                    Hasil Studio Vokal RVN
                  </span>
                  {vocalSummary ? (
                    <>
                      <p className="text-sm font-medium text-[#F1F5F3]">
                        {vocalSummary.recommendedRole}
                      </p>
                      <p className="text-[#C0CCC6]">{vocalSummary.vocalArchetype}</p>
                    </>
                  ) : (
                    <div className="space-y-1.5">
                      <p className="text-[#C0CCC6]">Opsional — uji suaramu di Studio Vokal RVN.</p>
                      <Link
                        to="/magical-app?tab=vocal-studio"
                        className="inline-block font-semibold text-[#5CD69C] hover:text-white"
                      >
                        Buka Studio Vokal RVN →
                      </Link>
                    </div>
                  )}
                </div>

                <div className="border-t border-white/10 pt-3 space-y-1.5">
                  <span className="block text-[11px] font-medium text-[#8A9991]">
                    Ringkasan Pilihanmu
                  </span>
                  <p className={divisionRequirementMet ? 'text-[#5CD69C]' : 'text-amber-300'}>
                    {divisionRequirementMet
                      ? `• Jalur ${applicantTrack.toUpperCase()} (${activeDivisionChoice})`
                      : '• Posisi / divisi belum dipilih'}
                  </p>
                  {applicantTrack === 'trainee' && (
                    <p className={bandlabRequirementMet ? 'text-[#5CD69C]' : 'text-amber-300'}>
                      {bandlabRoomUrl.trim()
                        ? bandlabRequirementMet
                          ? '• Link BandLab Room valid'
                          : '• Link BandLab Room harus diawali https://'
                        : '• Link BandLab Room: Opsional'}
                    </p>
                  )}
                  <p className={socialRequirementMet ? 'text-[#5CD69C]' : 'text-amber-300'}>
                    {socialRequirementMet
                      ? '• Medsos DRAEVEN’S sudah diikuti'
                      : `• Follow medsos: ${followedSocialsCount}/${draevenConfig.socials.length}`}
                  </p>
                  {applicantTrack === 'staff' && !staffNeedsSample ? (
                    <p className="text-[#5CD69C]">• Tanpa sample · Dapat Kartu 1:1 &amp; Wawancara GC</p>
                  ) : (
                    <p className="text-[#5CD69C]">
                      {hasAttachedAnySampleNow || mySamples.length > 0
                        ? '• Sample karya siap dikirim'
                        : '• Sample: Opsional saat ini / menyusul'}
                    </p>
                  )}
                </div>
              </div>
            </aside>
          </section>
        )}

        {/* Requirements & 3-Stage Process Panel */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 rounded-2xl border border-white/10 bg-[#141C19] p-6 sm:p-8">
            <p className="text-xs font-semibold text-[#5CD69C]">
              Persyaratan Umum
            </p>
            <h2 className="mt-1 font-serif text-2xl font-medium text-[#F1F5F3]">
              Sebelum Mengirim Pendaftaran
            </h2>
            <ul className="mt-5 space-y-3 text-sm leading-relaxed text-[#C0CCC6]">
              {recruitment.requirements.map((req, idx) => (
                <li
                  key={idx}
                  className="border-t border-white/10 pt-3 first:border-t-0 first:pt-0"
                >
                  {req}
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-6 rounded-2xl border border-white/10 bg-[#141C19] p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold text-[#5CD69C]">
                Alur Seleksi · 3 Tahap
              </p>
              <h2 className="mt-1 font-serif text-2xl font-medium text-[#F1F5F3]">
                Tahapan Setelah Mendaftar
              </h2>
              <ol className="mt-5 space-y-3 text-sm leading-relaxed text-[#C0CCC6]">
                {recruitment.selectionStages.map((stage, idx) => (
                  <li
                    key={idx}
                    className="border-t border-white/10 pt-3 first:border-t-0 first:pt-0"
                  >
                    {stage}
                  </li>
                ))}
              </ol>
            </div>

            <div className="mt-6 border-t border-white/10 pt-4 flex flex-wrap items-center justify-between gap-4 text-xs">
              <span className="text-[#8A9991]">Cadangan jalur eksternal:</span>
              <div className="flex flex-wrap items-center gap-4">
                <a
                  href={recruitment.traineeFormUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => playClick()}
                  className="inline-flex items-center gap-1 text-[#C0CCC6] hover:text-[#5CD69C]"
                >
                  <span>Google Form Trainee</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
                <a
                  href={recruitment.staffFormUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => playClick()}
                  className="inline-flex items-center gap-1 text-[#C0CCC6] hover:text-[#5CD69C]"
                >
                  <span>Google Form Staff</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </section>
      </div>

      <KeepersSection id="contact" />
    </Layout>
  );
}
