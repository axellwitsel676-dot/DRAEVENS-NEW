import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { User } from 'firebase/auth';
import {
  Award,
  Ban,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  KeyRound,
  Layers,
  Loader2,
  Lock,
  MessageSquare,
  Mic,
  Plus,
  RefreshCw,
  Save,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Unlock,
  Upload,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useSound } from '../../audio/SoundContext';
import { DOMINIONS } from '../../data/draevenData';
import { staffDivisionRequiresSample } from '../../data/staffDivisions';
import {
  blacklistUserAccount,
  DEFAULT_CLOSED_MESSAGE,
  deleteAuditionApplicationFull,
  deleteOfficialMemberEntry,
  deleteUnitProfile,
  fetchAllAuditionApplications,
  fetchAllJudgeEvaluations,
  fetchAllJudgeSessions,
  fetchAllMemberSessions,
  fetchAllSamplesForAdmin,
  fetchBlacklistedUsers,
  fetchJudgeAccessSettings,
  fetchMemberAccessSettings,
  fetchOfficialDataBook,
  fetchPublicSiteConfig,
  fetchRecruitmentSettings,
  fetchUnitProfiles,
  reviewAuditionApplication,
  reviewAuditionSample,
  revokeJudgeSession,
  revokeMemberSession,
  saveJudgeAccessSettings,
  saveMemberAccessSettings,
  savePublicSiteConfig,
  saveRecruitmentSettings,
  saveUnitProfile,
  unblacklistUserAccount,
  uploadPublicImageFile,
  upsertOfficialMemberEntry,
  type AuditionApplicationRecord,
  type AuditionSampleRecord,
  type AuditionStatus,
  type BlacklistedUserRecord,
  type JudgeEvaluationRecord,
  type JudgeRecommendation,
  type JudgeSessionRecord,
  type MemberRole,
  type MemberSessionRecord,
  type OfficialMemberEntryRecord,
  type OfficialRoleGroup,
  type PublicSiteConfigRecord,
  type RecruitmentSettingsRecord,
  type UnitProfileRecord,
} from '../../firebase/chronicleService';
import {
  exportCandidateBookCsv,
  exportOfficialDataBookCsv,
  exportRegistrationRecapCsv,
} from '../../utils/exportCsv';
import {
  exportCandidateBookPdf,
  exportOfficialDataBookPdf,
  exportRegistrationRecapPdf,
} from '../../utils/exportPdf';
import { ResolvedMediaImage } from '../ResolvedMediaImage';
import { SampleMediaViewer } from '../SampleMediaViewer';

interface AdminConsoleProps {
  user: User;
  refreshMyApplication: () => Promise<void>;
  onPublicConfigUpdated?: (cfg: PublicSiteConfigRecord) => void;
  onGroupSettingsUpdated?: (cfg: RecruitmentSettingsRecord) => void;
}

type AdminTab = 'trainee' | 'staff-editor' | 'databook' | 'units' | 'settings';
type TraineeFilter = 'all' | 'Vocal' | 'Rap' | 'pending' | 'reviewing' | 'accepted' | 'sampled' | 'nosample';
type StaffEditorFilter = 'all' | 'staff' | 'editor' | 'pending' | 'reviewing' | 'accepted' | 'sampled' | 'nosample';
type DataBookSection = 'candidates' | 'official';
type OfficialFilter = 'all' | OfficialRoleGroup;

const ROLE_LABELS: Record<MemberRole, string> = {
  audition: 'Tahap Audisi',
  trainee: 'Trainee · THE DISCOVERED',
  idol: 'Idol · THE AWAKENED',
  staff: 'Staff · THE COVENANT',
  petinggi: 'Petinggi · THE SOVEREIGN',
};

const OFFICIAL_GROUP_META: Record<
  OfficialRoleGroup,
  { label: string; shortLabel: string; badgeClass: string }
> = {
  idol: {
    label: 'Idol · THE AWAKENED',
    shortLabel: 'Idol',
    badgeClass: 'border-[#5CD69C]/60 bg-[#14251E] text-[#5CD69C]',
  },
  petinggi: {
    label: 'Petinggi · THE SOVEREIGN',
    shortLabel: 'Petinggi',
    badgeClass: 'border-amber-400/55 bg-amber-950/35 text-amber-200',
  },
  staff: {
    label: 'Staff Tetap · THE COVENANT',
    shortLabel: 'Staff Tetap',
    badgeClass: 'border-sky-400/45 bg-sky-950/30 text-sky-200',
  },
  trainee: {
    label: 'Trainee Resmi · THE DISCOVERED',
    shortLabel: 'Trainee',
    badgeClass: 'border-[#248057] bg-[#0D1812] text-[#C0CCC6]',
  },
};

const STATUS_BADGE: Record<AuditionStatus, { label: string; cls: string }> = {
  pending: {
    label: 'MENUNGGU',
    cls: 'border-[#C0CCC6]/30 bg-[#141C19] text-[#F1F5F3]',
  },
  reviewing: {
    label: 'TRIAL / EVALUASI',
    cls: 'border-amber-400/50 bg-amber-950/30 text-amber-200',
  },
  accepted: {
    label: 'LOLOS RESMI',
    cls: 'border-[#5CD69C]/65 bg-[#14251E] text-[#5CD69C]',
  },
  rejected: {
    label: 'TIDAK LOLOS',
    cls: 'border-rose-400/45 bg-rose-950/25 text-rose-200',
  },
  inactive: {
    label: 'NONAKTIF',
    cls: 'border-[#8A9991]/40 bg-[#141C19] text-[#8A9991]',
  },
};

function formatDateShort(ms: number): string {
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

export function AdminConsole({
  user,
  refreshMyApplication,
  onPublicConfigUpdated,
  onGroupSettingsUpdated,
}: AdminConsoleProps) {
  const { playClick, playLock } = useSound();

  const [activeTab, setActiveTab] = useState<AdminTab>('trainee');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Core data collections
  const [apps, setApps] = useState<AuditionApplicationRecord[]>([]);
  const [samples, setSamples] = useState<AuditionSampleRecord[]>([]);
  const [judgeEvals, setJudgeEvals] = useState<JudgeEvaluationRecord[]>([]);
  const [judgeSessions, setJudgeSessions] = useState<JudgeSessionRecord[]>([]);
  const [blacklistedUsers, setBlacklistedUsers] = useState<BlacklistedUserRecord[]>([]);
  const [unitProfiles, setUnitProfiles] = useState<UnitProfileRecord[]>([]);
  const [officialMembers, setOfficialMembers] = useState<OfficialMemberEntryRecord[]>([]);

  // Public registration gate settings (granular per track)
  const [isTraineeOpen, setIsTraineeOpen] = useState(true);
  const [isStaffOpen, setIsStaffOpen] = useState(true);
  const [isEditorOpen, setIsEditorOpen] = useState(true);
  const isRegistrationOpen = isTraineeOpen || isStaffOpen || isEditorOpen;
  const [closedMessage, setClosedMessage] = useState(DEFAULT_CLOSED_MESSAGE);
  const [savingPublicConfig, setSavingPublicConfig] = useState(false);

  // Group settings
  const [editGroupLabel, setEditGroupLabel] = useState("Grup Base Calon Trainee & Staff DRAEVEN'S");
  const [editBaseGroupUrl, setEditBaseGroupUrl] = useState('');
  const [editStaffGroupUrl, setEditStaffGroupUrl] = useState('');
  const [editGroupNote, setEditGroupNote] = useState(
    'Silakan bergabung ke grup resmi di bawah ini untuk menerima jadwal briefing, materi latihan, dan info seleksi lanjutan.'
  );
  const [savingGroupSettings, setSavingGroupSettings] = useState(false);

  // Judge access settings
  const [judgeAccessEnabled, setJudgeAccessEnabled] = useState(true);
  const [judgeCodeDraft, setJudgeCodeDraft] = useState('');
  const [judgeNoteDraft, setJudgeNoteDraft] = useState('');
  const [showAdminJudgeCode, setShowAdminJudgeCode] = useState(false);
  const [savingJudgeSettings, setSavingJudgeSettings] = useState(false);
  const [copiedJudgeInvite, setCopiedJudgeInvite] = useState(false);

  // Member access gate settings (Editing App & Kartu Anggota / IDC)
  const [memberAccessEnabled, setMemberAccessEnabled] = useState(true);
  const [memberCodeDraft, setMemberCodeDraft] = useState('');
  const [memberNoteDraft, setMemberNoteDraft] = useState('');
  const [memberCodeVersion, setMemberCodeVersion] = useState(1);
  const [showAdminMemberCode, setShowAdminMemberCode] = useState(false);
  const [savingMemberSettings, setSavingMemberSettings] = useState(false);
  const [copiedMemberInvite, setCopiedMemberInvite] = useState(false);
  const [memberSessions, setMemberSessions] = useState<MemberSessionRecord[]>([]);

  // Selection drafts & filters
  const [traineeFilter, setTraineeFilter] = useState<TraineeFilter>('all');
  const [traineeSearch, setTraineeSearch] = useState('');
  const [staffFilter, setStaffFilter] = useState<StaffEditorFilter>('all');
  const [staffSearch, setStaffSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<'chronological' | 'newest' | 'score-desc'>('chronological');

  const [roleDrafts, setRoleDrafts] = useState<Record<string, MemberRole>>({});
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [unitDrafts, setUnitDrafts] = useState<Record<string, string>>({});
  const [genDrafts, setGenDrafts] = useState<Record<string, string>>({});
  const [busyOwnerId, setBusyOwnerId] = useState<string | null>(null);

  // Inline confirmations for Reject / Delete / Blacklist
  const [confirmRejectId, setConfirmRejectId] = useState<string | null>(null);
  const [confirmDeleteAppId, setConfirmDeleteAppId] = useState<string | null>(null);
  const [blacklistTargetId, setBlacklistTargetId] = useState<string | null>(null);
  const [blacklistReasonDraft, setBlacklistReasonDraft] = useState('');

  // Manual Blacklist form
  const [manualBlacklistInput, setManualBlacklistInput] = useState('');
  const [manualBlacklistName, setManualBlacklistName] = useState('');
  const [manualBlacklistReason, setManualBlacklistReason] = useState('');
  const [savingBlacklist, setSavingBlacklist] = useState(false);

  // Data Book states
  const [dataBookSection, setDataBookSection] = useState<DataBookSection>('candidates');
  const [officialFilter, setOfficialFilter] = useState<OfficialFilter>('all');
  const [officialSearch, setOfficialSearch] = useState('');
  const [officialComposerOpen, setOfficialComposerOpen] = useState(false);
  const [editingOfficialId, setEditingOfficialId] = useState<string | undefined>(undefined);
  const [offRealName, setOffRealName] = useState('');
  const [offCallName, setOffCallName] = useState('');
  const [offRoleGroup, setOffRoleGroup] = useState<OfficialRoleGroup>('idol');
  const [offDivision, setOffDivision] = useState('');
  const [offUnitName, setOffUnitName] = useState('');
  const [offGenText, setOffGenText] = useState('');
  const [offBirthLine, setOffBirthLine] = useState('');
  const [offFaceClaim, setOffFaceClaim] = useState('');
  const [offContact, setOffContact] = useState('');
  const [offEmail, setOffEmail] = useState('');
  const [offNotes, setOffNotes] = useState('');
  const [savingOfficial, setSavingOfficial] = useState(false);
  const [confirmDeleteOfficialId, setConfirmDeleteOfficialId] = useState<string | null>(null);

  // Unit Profile CRUD states
  const [unitFormOpen, setUnitFormOpen] = useState(false);
  const [editingUnitId, setEditingUnitId] = useState<string | undefined>(undefined);
  const [unitName, setUnitName] = useState('');
  const [unitConcept, setUnitConcept] = useState('');
  const [unitStatus, setUnitStatus] = useState('Active');
  const [unitDominion, setUnitDominion] = useState('');
  const [unitImageUrl, setUnitImageUrl] = useState('');
  const [unitMembersText, setUnitMembersText] = useState('');
  const [unitHistoryText, setUnitHistoryText] = useState('');
  const [unitSocialUrl, setUnitSocialUrl] = useState('');
  const [unitSecondaryUrl, setUnitSecondaryUrl] = useState('');
  const [uploadingUnitImage, setUploadingUnitImage] = useState(false);
  const [savingUnit, setSavingUnit] = useState(false);
  const [confirmDeleteUnitId, setConfirmDeleteUnitId] = useState<string | null>(null);

  const loadAllAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [
        appList,
        sampleList,
        evalList,
        judgeCfg,
        sessionList,
        memberCfg,
        memberSessionList,
        groupCfg,
        publicCfg,
        blacklistList,
        unitList,
        officialList,
      ] = await Promise.all([
        fetchAllAuditionApplications(120).catch(() => []),
        fetchAllSamplesForAdmin(80).catch(() => []),
        fetchAllJudgeEvaluations(150).catch(() => []),
        fetchJudgeAccessSettings().catch(() => null),
        fetchAllJudgeSessions().catch(() => []),
        fetchMemberAccessSettings().catch(() => null),
        fetchAllMemberSessions().catch(() => []),
        fetchRecruitmentSettings().catch(() => null),
        fetchPublicSiteConfig().catch(() => null),
        fetchBlacklistedUsers(80).catch(() => []),
        fetchUnitProfiles(40).catch(() => []),
        fetchOfficialDataBook(150).catch(() => []),
      ]);

      setApps(appList);
      setSamples(sampleList);
      setJudgeEvals(evalList);
      setJudgeSessions(sessionList);
      setMemberSessions(memberSessionList);
      setBlacklistedUsers(blacklistList);
      setUnitProfiles(unitList);
      setOfficialMembers(officialList);

      if (judgeCfg) {
        setJudgeAccessEnabled(judgeCfg.isEnabled);
        setJudgeCodeDraft(judgeCfg.judgeCode);
        setJudgeNoteDraft(judgeCfg.note);
      }
      if (memberCfg) {
        setMemberAccessEnabled(memberCfg.isEnabled);
        setMemberCodeDraft(memberCfg.memberCode);
        setMemberNoteDraft(memberCfg.note);
        setMemberCodeVersion(memberCfg.codeVersion);
      }
      if (groupCfg) {
        setEditGroupLabel(groupCfg.groupLabel);
        setEditBaseGroupUrl(groupCfg.baseGroupUrl);
        setEditStaffGroupUrl(groupCfg.staffGroupUrl);
        setEditGroupNote(groupCfg.groupNote);
      }
      if (publicCfg) {
        setIsTraineeOpen(publicCfg.isTraineeOpen);
        setIsStaffOpen(publicCfg.isStaffOpen);
        setIsEditorOpen(publicCfg.isEditorOpen);
        setClosedMessage(publicCfg.closedMessage);
        onPublicConfigUpdated?.(publicCfg);
      }

      const nextRoles: Record<string, MemberRole> = {};
      const nextNotes: Record<string, string> = {};
      for (const app of appList) {
        nextRoles[app.ownerId] =
          app.assignedRole !== 'audition'
            ? app.assignedRole
            : app.pathway === 'staff'
            ? 'staff'
            : 'trainee';
        nextNotes[app.ownerId] = app.adminNote || '';
      }
      setRoleDrafts(nextRoles);
      setNoteDrafts(nextNotes);
    } catch {
      setFeedback({ type: 'err', text: 'Gagal memuat data konsol Admin.' });
    } finally {
      setLoading(false);
    }
  }, [onPublicConfigUpdated]);

  useEffect(() => {
    void loadAllAdminData();
  }, [loadAllAdminData]);

  const samplesByOwner = useMemo(() => {
    const map: Record<string, AuditionSampleRecord[]> = {};
    for (const s of samples) {
      if (!map[s.ownerId]) map[s.ownerId] = [];
      map[s.ownerId].push(s);
    }
    return map;
  }, [samples]);

  const evalsByOwner = useMemo(() => {
    const map: Record<string, JudgeEvaluationRecord[]> = {};
    for (const ev of judgeEvals) {
      if (!map[ev.applicantOwnerId]) map[ev.applicantOwnerId] = [];
      map[ev.applicantOwnerId].push(ev);
    }
    return map;
  }, [judgeEvals]);

  const getAverageTraineeScore = useCallback(
    (ownerId: string): number | null => {
      const list = evalsByOwner[ownerId];
      if (!list || list.length === 0) return null;
      return list.reduce((sum, item) => sum + item.averageScore, 0) / list.length;
    },
    [evalsByOwner]
  );

  // Strict Track Separation
  const traineeAppsAll = useMemo(
    () => apps.filter((a) => a.applicantTrack === 'trainee'),
    [apps]
  );
  const staffEditorAppsAll = useMemo(
    () => apps.filter((a) => a.applicantTrack === 'staff' || a.applicantTrack === 'editor'),
    [apps]
  );

  const filteredTrainees = useMemo(() => {
    const q = traineeSearch.trim().toLowerCase();
    const list = traineeAppsAll.filter((app) => {
      if (traineeFilter === 'Vocal' && app.divisionChoice !== 'Vocal') return false;
      if (traineeFilter === 'Rap' && app.divisionChoice !== 'Rap') return false;
      if (traineeFilter === 'pending' && app.status !== 'pending') return false;
      if (traineeFilter === 'reviewing' && app.status !== 'reviewing') return false;
      if (traineeFilter === 'accepted' && app.status !== 'accepted') return false;
      if (traineeFilter === 'sampled' && !app.hasSubmittedSample) return false;
      if (traineeFilter === 'nosample' && app.hasSubmittedSample) return false;
      if (!q) return true;
      return (
        app.realName.toLowerCase().includes(q) ||
        app.applicantEmail.toLowerCase().includes(q) ||
        app.contactHandle.toLowerCase().includes(q) ||
        app.attachedCallName.toLowerCase().includes(q) ||
        app.faceClaim.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortOrder === 'score-desc') {
        const sa = getAverageTraineeScore(a.ownerId) ?? -1;
        const sb = getAverageTraineeScore(b.ownerId) ?? -1;
        if (sb !== sa) return sb - sa;
      }
      if (sortOrder === 'newest') return b.createdAtMs - a.createdAtMs;
      return a.createdAtMs - b.createdAtMs;
    });
  }, [traineeAppsAll, traineeFilter, traineeSearch, sortOrder, getAverageTraineeScore]);

  const filteredStaffEditors = useMemo(() => {
    const q = staffSearch.trim().toLowerCase();
    const list = staffEditorAppsAll.filter((app) => {
      if (staffFilter === 'staff' && app.applicantTrack !== 'staff') return false;
      if (staffFilter === 'editor' && app.applicantTrack !== 'editor') return false;
      if (staffFilter === 'pending' && app.status !== 'pending') return false;
      if (staffFilter === 'reviewing' && app.status !== 'reviewing') return false;
      if (staffFilter === 'accepted' && app.status !== 'accepted') return false;
      if (staffFilter === 'sampled' && !app.hasSubmittedSample) return false;
      if (staffFilter === 'nosample' && app.hasSubmittedSample) return false;
      if (!q) return true;
      return (
        app.realName.toLowerCase().includes(q) ||
        app.applicantEmail.toLowerCase().includes(q) ||
        app.contactHandle.toLowerCase().includes(q) ||
        app.divisionChoice.toLowerCase().includes(q) ||
        app.attachedCallName.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) =>
      sortOrder === 'newest' ? b.createdAtMs - a.createdAtMs : a.createdAtMs - b.createdAtMs
    );
  }, [staffEditorAppsAll, staffFilter, staffSearch, sortOrder]);

  // Active candidates (strictly pending/reviewing — rejected are auto-deleted!)
  const candidateTrainees = useMemo(
    () =>
      traineeAppsAll
        .filter((a) => a.status === 'pending' || a.status === 'reviewing')
        .sort((a, b) => a.createdAtMs - b.createdAtMs),
    [traineeAppsAll]
  );

  const candidateStaffEditors = useMemo(
    () =>
      staffEditorAppsAll
        .filter((a) => a.status === 'pending' || a.status === 'reviewing')
        .sort((a, b) => a.createdAtMs - b.createdAtMs),
    [staffEditorAppsAll]
  );

  const filteredOfficialMembers = useMemo(() => {
    const q = officialSearch.trim().toLowerCase();
    return officialMembers.filter((m) => {
      if (officialFilter !== 'all' && m.roleGroup !== officialFilter) return false;
      if (!q) return true;
      return (
        m.realName.toLowerCase().includes(q) ||
        m.callName.toLowerCase().includes(q) ||
        m.unitName.toLowerCase().includes(q) ||
        m.divisionOrPosition.toLowerCase().includes(q) ||
        m.faceClaim.toLowerCase().includes(q)
      );
    });
  }, [officialMembers, officialFilter, officialSearch]);

  const missingSampleCount = useMemo(
    () =>
      apps.filter(
        (a) =>
          (a.applicantTrack !== 'staff' || staffDivisionRequiresSample(a.divisionChoice)) &&
          !a.hasSubmittedSample &&
          a.status !== 'rejected'
      ).length,
    [apps]
  );

  // Handlers
  const handleDecision = async (app: AuditionApplicationRecord, nextStatus: AuditionStatus) => {
    if (busyOwnerId) return;
    playLock();
    setBusyOwnerId(app.ownerId);
    setFeedback(null);
    setConfirmRejectId(null);

    const selectedRole: MemberRole =
      nextStatus === 'rejected' || nextStatus === 'inactive'
        ? 'audition'
        : roleDrafts[app.ownerId] || (app.pathway === 'staff' ? 'staff' : 'trainee');
    const noteText = (noteDrafts[app.ownerId] || '').trim();
    const unitText = (unitDrafts[app.ownerId] || '').trim();
    const genText = (genDrafts[app.ownerId] || '').trim();

    try {
      const result = await reviewAuditionApplication(app, {
        status: nextStatus,
        assignedRole: selectedRole,
        adminNote: noteText,
        unitName: unitText,
        genText,
      });
      await loadAllAdminData();
      if (app.ownerId === user.uid) {
        await refreshMyApplication();
      }

      if (result.outcome === 'deleted') {
        setFeedback({
          type: 'ok',
          text: `${app.realName} ditandai Tidak Lolos dan berkas audisinya otomatis dihapus dari sistem.`,
        });
      } else if (result.outcome === 'moved') {
        setFeedback({
          type: 'ok',
          text: `${app.realName} dinyatakan LOLOS (${ROLE_LABELS[selectedRole]}) & otomatis dicatat ke Buku Data Anggota Tetap.`,
        });
      } else {
        setFeedback({
          type: 'ok',
          text: `Status ${app.realName} berhasil diperbarui ke ${STATUS_BADGE[nextStatus].label}.`,
        });
      }
    } catch {
      setFeedback({ type: 'err', text: `Gagal memproses keputusan untuk ${app.realName}.` });
    } finally {
      setBusyOwnerId(null);
    }
  };

  const handleDeleteApplicant = async (app: AuditionApplicationRecord) => {
    if (busyOwnerId) return;
    playLock();
    setBusyOwnerId(app.ownerId);
    setFeedback(null);
    setConfirmDeleteAppId(null);
    try {
      await deleteAuditionApplicationFull(app);
      await loadAllAdminData();
      if (app.ownerId === user.uid) await refreshMyApplication();
      setFeedback({
        type: 'ok',
        text: `Berkas pendaftaran ${app.realName} beserta sample terkait telah dihapus permanen.`,
      });
    } catch {
      setFeedback({ type: 'err', text: `Gagal menghapus berkas ${app.realName}.` });
    } finally {
      setBusyOwnerId(null);
    }
  };

  const handleBlacklistApplicant = async (app: AuditionApplicationRecord) => {
    if (busyOwnerId) return;
    playLock();
    setBusyOwnerId(app.ownerId);
    setFeedback(null);
    try {
      await blacklistUserAccount(user, {
        ownerId: app.ownerId,
        email: app.applicantEmail,
        realName: app.realName,
        reason: blacklistReasonDraft.trim() || 'Diblokir oleh Admin seleksi DRAEVEN.',
        applicationToPurge: app,
      });
      setBlacklistTargetId(null);
      setBlacklistReasonDraft('');
      await loadAllAdminData();
      setFeedback({
        type: 'ok',
        text: `Akun ${app.realName} (${app.applicantEmail}) telah masuk daftar Blacklist dan berkas pendaftarannya dihapus.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : `Gagal memblacklist ${app.realName}.`,
      });
    } finally {
      setBusyOwnerId(null);
    }
  };

  const handleManualBlacklist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingBlacklist || !manualBlacklistInput.trim()) return;
    playLock();
    setSavingBlacklist(true);
    setFeedback(null);
    const val = manualBlacklistInput.trim();
    const isEmail = val.includes('@');
    try {
      await blacklistUserAccount(user, {
        ownerId: isEmail ? undefined : val,
        email: isEmail ? val.toLowerCase() : undefined,
        realName: manualBlacklistName.trim() || val,
        reason: manualBlacklistReason.trim() || 'Diblokir manual oleh Admin.',
      });
      setManualBlacklistInput('');
      setManualBlacklistName('');
      setManualBlacklistReason('');
      await loadAllAdminData();
      setFeedback({ type: 'ok', text: `Target "${val}" berhasil ditambahkan ke Blacklist.` });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal menambah blacklist.',
      });
    } finally {
      setSavingBlacklist(false);
    }
  };

  const handleUnblacklist = async (targetId: string, name: string) => {
    playClick();
    try {
      await unblacklistUserAccount(targetId);
      setBlacklistedUsers((prev) => prev.filter((item) => item.targetId !== targetId));
      setFeedback({ type: 'ok', text: `Blacklist untuk ${name} berhasil dibuka kembali.` });
    } catch {
      setFeedback({ type: 'err', text: `Gagal membuka blacklist untuk ${name}.` });
    }
  };

  // Public registration toggle (granular per track)
  const handleSavePublicConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingPublicConfig) return;
    playLock();
    setSavingPublicConfig(true);
    setFeedback(null);
    try {
      const saved = await savePublicSiteConfig(user, {
        isTraineeOpen,
        isStaffOpen,
        isEditorOpen,
        closedMessage,
      });
      onPublicConfigUpdated?.(saved);
      setFeedback({
        type: 'ok',
        text: `Status gerbang audisi diperbarui — Trainee: ${
          saved.isTraineeOpen ? 'DIBUKA' : 'DITUTUP'
        }, Staff: ${saved.isStaffOpen ? 'DIBUKA' : 'DITUTUP'}, Editor: ${
          saved.isEditorOpen ? 'DIBUKA' : 'DITUTUP'
        }.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal menyimpan status pendaftaran.',
      });
    } finally {
      setSavingPublicConfig(false);
    }
  };

  // Group settings
  const handleSaveGroupSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingGroupSettings) return;
    playLock();
    setSavingGroupSettings(true);
    setFeedback(null);
    try {
      const saved = await saveRecruitmentSettings(user, {
        groupLabel: editGroupLabel,
        baseGroupUrl: editBaseGroupUrl,
        staffGroupUrl: editStaffGroupUrl,
        groupNote: editGroupNote,
      });
      onGroupSettingsUpdated?.(saved);
      setFeedback({ type: 'ok', text: 'Tautan Grup Base DRAEVEN’S berhasil diperbarui.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal menyimpan link grup base.',
      });
    } finally {
      setSavingGroupSettings(false);
    }
  };

  // Judge settings
  const handleSaveJudgeSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingJudgeSettings) return;
    playLock();
    setSavingJudgeSettings(true);
    setFeedback(null);
    try {
      const saved = await saveJudgeAccessSettings(user, {
        isEnabled: judgeAccessEnabled,
        judgeCode: judgeCodeDraft,
        note: judgeNoteDraft,
      });
      setJudgeAccessEnabled(saved.isEnabled);
      setJudgeCodeDraft(saved.judgeCode);
      setJudgeNoteDraft(saved.note);
      const updatedSessions = await fetchAllJudgeSessions().catch(() => []);
      setJudgeSessions(updatedSessions);
      setFeedback({
        type: 'ok',
        text: saved.isEnabled
          ? `Kode Akses Judges ("${saved.judgeCode}") aktif disimpan.`
          : 'Mode Judges dinonaktifkan.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal menyimpan pengaturan Mode Judges.',
      });
    } finally {
      setSavingJudgeSettings(false);
    }
  };

  const handleCopyJudgeInvite = async () => {
    const url = typeof window !== 'undefined' ? `${window.location.origin}/judges` : '/judges';
    const text = judgeCodeDraft.trim()
      ? `Portal Mode Judges DRAEVEN'S (Khusus Nilai Trainee):\nLink: ${url}\nKode Akses Judges: ${judgeCodeDraft.trim()}`
      : `Portal Mode Judges DRAEVEN'S: ${url}`;
    playClick();
    try {
      await navigator.clipboard.writeText(text);
      setCopiedJudgeInvite(true);
      window.setTimeout(() => setCopiedJudgeInvite(false), 2500);
    } catch {
      // Ignore clipboard failure
    }
  };

  // Member Access Gate settings (Editing App & Kartu Anggota / IDC)
  const handleSaveMemberSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingMemberSettings) return;
    playLock();
    setSavingMemberSettings(true);
    setFeedback(null);
    try {
      const saved = await saveMemberAccessSettings(user, {
        isEnabled: memberAccessEnabled,
        memberCode: memberCodeDraft,
        note: memberNoteDraft,
      });
      setMemberAccessEnabled(saved.isEnabled);
      setMemberCodeDraft(saved.memberCode);
      setMemberNoteDraft(saved.note);
      setMemberCodeVersion(saved.codeVersion);
      const updatedSessions = await fetchAllMemberSessions().catch(() => []);
      setMemberSessions(updatedSessions);
      setFeedback({
        type: 'ok',
        text: saved.isEnabled
          ? `Kode Akses Member v${saved.codeVersion} ("${saved.memberCode}") aktif disimpan. Member lama dengan kode sebelumnya otomatis diminta memasukkan kode baru.`
          : 'Gerbang Kode Akses Member dinonaktifkan sementara.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal menyimpan Kode Akses Member.',
      });
    } finally {
      setSavingMemberSettings(false);
    }
  };

  const handleCopyMemberInvite = async () => {
    const editingUrl =
      typeof window !== 'undefined' ? `${window.location.origin}/editing-app` : '/editing-app';
    const cardUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/magical-app?tab=card`
        : '/magical-app?tab=card';
    const text = memberCodeDraft.trim()
      ? `Akses Member Resmi DRAEVEN'S (Editing App & Kartu Anggota):\nEditing App: ${editingUrl}\nKartu Anggota (IDC): ${cardUrl}\nKode Member: ${memberCodeDraft.trim()}`
      : `Editing App DRAEVEN'S: ${editingUrl}`;
    playClick();
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMemberInvite(true);
      window.setTimeout(() => setCopiedMemberInvite(false), 2500);
    } catch {
      // Ignore clipboard failure
    }
  };

  // Official Data Book CRUD
  const resetOfficialForm = () => {
    setEditingOfficialId(undefined);
    setOffRealName('');
    setOffCallName('');
    setOffRoleGroup('idol');
    setOffDivision('');
    setOffUnitName('');
    setOffGenText('');
    setOffBirthLine('');
    setOffFaceClaim('');
    setOffContact('');
    setOffEmail('');
    setOffNotes('');
    setOfficialComposerOpen(false);
  };

  const startEditOfficial = (entry: OfficialMemberEntryRecord) => {
    playClick();
    setEditingOfficialId(entry.id);
    setOffRealName(entry.realName);
    setOffCallName(entry.callName);
    setOffRoleGroup(entry.roleGroup);
    setOffDivision(entry.divisionOrPosition);
    setOffUnitName(entry.unitName);
    setOffGenText(entry.genText);
    setOffBirthLine(entry.birthLine);
    setOffFaceClaim(entry.faceClaim);
    setOffContact(entry.contactHandle);
    setOffEmail(entry.applicantEmail);
    setOffNotes(entry.notes);
    setOfficialComposerOpen(true);
  };

  const handleSaveOfficialMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingOfficial) return;
    playLock();
    setSavingOfficial(true);
    setFeedback(null);
    try {
      await upsertOfficialMemberEntry({
        id: editingOfficialId,
        realName: offRealName,
        callName: offCallName,
        roleGroup: offRoleGroup,
        divisionOrPosition: offDivision,
        unitName: offUnitName,
        genText: offGenText,
        birthLine: offBirthLine,
        faceClaim: offFaceClaim,
        contactHandle: offContact,
        applicantEmail: offEmail,
        notes: offNotes,
      });
      await loadAllAdminData();
      setFeedback({
        type: 'ok',
        text: editingOfficialId
          ? `Data anggota "${offRealName}" berhasil diperbarui.`
          : `"${offRealName}" berhasil ditambahkan ke Buku Data Anggota Tetap.`,
      });
      resetOfficialForm();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal menyimpan data anggota tetap.',
      });
    } finally {
      setSavingOfficial(false);
    }
  };

  const handleDeleteOfficial = async (id: string, name: string) => {
    playClick();
    setConfirmDeleteOfficialId(null);
    try {
      await deleteOfficialMemberEntry(id);
      setOfficialMembers((prev) => prev.filter((item) => item.id !== id));
      setFeedback({ type: 'ok', text: `Data "${name}" dihapus dari Buku Data Anggota Tetap.` });
    } catch {
      setFeedback({ type: 'err', text: `Gagal menghapus "${name}".` });
    }
  };

  // Unit Profile CRUD
  const resetUnitForm = () => {
    setEditingUnitId(undefined);
    setUnitName('');
    setUnitConcept('');
    setUnitStatus('Active');
    setUnitDominion('');
    setUnitImageUrl('');
    setUnitMembersText('');
    setUnitHistoryText('');
    setUnitSocialUrl('');
    setUnitSecondaryUrl('');
    setUnitFormOpen(false);
  };

  const startEditUnit = (unit: UnitProfileRecord) => {
    playClick();
    setEditingUnitId(unit.id);
    setUnitName(unit.name);
    setUnitConcept(unit.musicConcept);
    setUnitStatus(unit.activityStatus);
    setUnitDominion(unit.dominionSlug);
    setUnitImageUrl(unit.imageUrl);
    setUnitMembersText(unit.membersText);
    setUnitHistoryText(unit.historyText);
    setUnitSocialUrl(unit.socialUrl);
    setUnitSecondaryUrl(unit.secondarySocialUrl);
    setUnitFormOpen(true);
  };

  const handleUploadUnitImage = async (file: File | undefined) => {
    if (!file || uploadingUnitImage) return;
    setUploadingUnitImage(true);
    setFeedback(null);
    try {
      const uri = await uploadPublicImageFile(user, file);
      setUnitImageUrl(uri);
      setFeedback({ type: 'ok', text: 'Foto profil grup/unit berhasil diunggah.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal mengunggah foto profil unit.',
      });
    } finally {
      setUploadingUnitImage(false);
    }
  };

  const handleSaveUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingUnit || uploadingUnitImage) return;
    playLock();
    setSavingUnit(true);
    setFeedback(null);
    try {
      await saveUnitProfile(user, {
        id: editingUnitId,
        name: unitName,
        musicConcept: unitConcept,
        activityStatus: unitStatus,
        dominionSlug: unitDominion,
        imageUrl: unitImageUrl,
        membersText: unitMembersText,
        historyText: unitHistoryText,
        socialUrl: unitSocialUrl,
        secondarySocialUrl: unitSecondaryUrl,
      });
      await loadAllAdminData();
      setFeedback({
        type: 'ok',
        text: `Profil Grup/Unit "${unitName}" berhasil disimpan dan langsung tampil di menu Grup / Unit (/unit).`,
      });
      resetUnitForm();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal menyimpan profil grup/unit.',
      });
    } finally {
      setSavingUnit(false);
    }
  };

  const handleDeleteUnit = async (id: string, name: string) => {
    playClick();
    setConfirmDeleteUnitId(null);
    try {
      await deleteUnitProfile(id);
      setUnitProfiles((prev) => prev.filter((item) => item.id !== id));
      setFeedback({ type: 'ok', text: `Profil unit "${name}" berhasil dihapus.` });
    } catch {
      setFeedback({ type: 'err', text: `Gagal menghapus unit "${name}".` });
    }
  };

  // Shared card renderer for ordered Trainee / Staff-Editor selection
  const renderApplicantCard = (app: AuditionApplicationRecord, orderIndex: number) => {
    const busyThis = busyOwnerId === app.ownerId;
    const ownerSamples = samplesByOwner[app.ownerId] || [];
    const ownerEvals = evalsByOwner[app.ownerId] || [];
    const avgScore = getAverageTraineeScore(app.ownerId);
    const statusBadge = STATUS_BADGE[app.status];
    const orderTag = `#${String(orderIndex + 1).padStart(2, '0')}`;
    const isTrainee = app.applicantTrack === 'trainee';

    return (
      <article
        key={app.ownerId}
        className="rounded-2xl border border-[#C0CCC6]/20 bg-[#0F1613] overflow-hidden"
      >
        {/* Clean Ordered Header Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#C0CCC6]/12 bg-[#141C19] px-5 py-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex h-8 min-w-[36px] items-center justify-center rounded-lg border border-[#5CD69C]/50 bg-[#14251E] px-2 font-mono text-xs font-bold text-[#5CD69C] tabular-nums">
              {orderTag}
            </span>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-serif text-2xl text-[#F1F5F3]">{app.realName}</h3>
                <span className="font-mono text-xs text-[#8A9991]">(Line {app.birthLine})</span>
                <span className={`rounded-md border px-2 py-0.5 font-mono text-[10px] ${statusBadge.cls}`}>
                  {statusBadge.label}
                </span>
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-mono">
                <span className="text-[#5CD69C]">
                  {isTrainee
                    ? `TRAINEE · ${app.divisionChoice || 'Vocal'}`
                    : `${app.applicantTrack.toUpperCase()} · ${app.divisionChoice || '-'}`}
                </span>
                <span className="text-[#8A9991]">·</span>
                <span className="text-[#C0CCC6]">{ROLE_LABELS[app.assignedRole]}</span>
                {app.applicantTrack === 'staff' && !staffDivisionRequiresSample(app.divisionChoice) ? (
                  <span className="rounded border border-sky-400/40 bg-sky-950/30 px-2 py-0.5 text-[10px] text-sky-200">
                    WAWANCARA (TANPA SAMPLE)
                  </span>
                ) : app.hasSubmittedSample ? (
                  <span className="rounded border border-[#5CD69C]/60 bg-[#14251E] px-2 py-0.5 text-[10px] text-[#5CD69C]">
                    ✓ SUDAH MENGIRIM SAMPLE
                  </span>
                ) : (
                  <span className="rounded border border-amber-400/55 bg-amber-950/35 px-2 py-0.5 text-[10px] text-amber-200">
                    ○ BELUM MENGIRIM SAMPLE (MENYUSUL)
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {isTrainee && avgScore !== null && (
              <div className="rounded-xl border border-[#5CD69C]/55 bg-[#14251E] px-3.5 py-1.5 text-right">
                <span className="block font-mono text-[9px] tracking-[0.14em] text-[#C0CCC6]">
                  NILAI RATA-RATA JURI
                </span>
                <span className="font-mono text-base font-bold text-[#5CD69C] tabular-nums">
                  {avgScore.toFixed(1)} / 100
                </span>
              </div>
            )}
            <span className="font-mono text-[11px] text-[#8A9991] tabular-nums">
              {formatDateShort(app.createdAtMs)}
            </span>
          </div>
        </div>

        {/* Structured Body Grid: Separated Blocks */}
        <div className="p-5 space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
            {/* Block 1: Identitas & Kontak */}
            <div className="rounded-xl border border-[#C0CCC6]/12 bg-[#141C19] p-4 space-y-2">
              <p className="font-mono text-[10px] tracking-[0.16em] text-[#5CD69C]">
                1. IDENTITAS &amp; KONTAK PRIVAT
              </p>
              <div className="space-y-1 text-[#C0CCC6]">
                <p>
                  <span className="text-[#8A9991]">Email:</span>{' '}
                  <span className="font-mono text-[#F1F5F3]">{app.applicantEmail}</span>
                </p>
                <p>
                  <span className="text-[#8A9991]">Kontak HP/WA:</span>{' '}
                  <span className="font-mono text-[#F1F5F3]">{app.contactHandle}</span>
                </p>
                <p>
                  <span className="text-[#8A9991]">Face Claim:</span>{' '}
                  <span className="text-[#F1F5F3]">{app.faceClaim || '—'}</span>
                </p>
                <p>
                  <span className="text-[#8A9991]">Chronicle:</span>{' '}
                  <span className="text-[#F1F5F3]">
                    {app.attachedCallName
                      ? `${app.attachedCallName} (${app.attachedDominion})`
                      : 'Belum ditautkan'}
                  </span>
                </p>
                {app.vocalRoleSnapshot && (
                  <p>
                    <span className="text-[#8A9991]">Studio RVN:</span>{' '}
                    <span className="text-[#5CD69C]">{app.vocalRoleSnapshot}</span>
                  </p>
                )}
                <p>
                  <span className="text-[#8A9991]">Akun Follow:</span>{' '}
                  <span className="text-[#F1F5F3]">{app.followerAccounts || '—'}</span>
                </p>
              </div>
            </div>

            {/* Block 2: Pengalaman & Status Sample / BandLab */}
            <div className="rounded-xl border border-[#C0CCC6]/12 bg-[#141C19] p-4 space-y-2.5">
              <p className="font-mono text-[10px] tracking-[0.16em] text-[#5CD69C]">
                2. PENGALAMAN, BANDLAB &amp; SAMPLE
              </p>
              <p className="leading-relaxed text-[#F1F5F3]/90">{app.experienceNote}</p>

              {isTrainee && (
                <div className="border-t border-[#C0CCC6]/10 pt-2">
                  {app.bandlabRoomUrl ? (
                    <a
                      href={app.bandlabRoomUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#5CD69C]/55 bg-[#14251E] px-3 py-1.5 text-[11px] font-mono text-[#5CD69C] hover:bg-[#1D6B48] hover:text-white"
                    >
                      <span>Buka BandLab Room</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <span className="font-mono text-[11px] text-amber-300/90">
                      Link BandLab Room belum dilampirkan.
                    </span>
                  )}
                </div>
              )}

              {app.vocalSampleNote && (
                <p className="border-t border-[#C0CCC6]/10 pt-2 text-[11px] text-[#C0CCC6]">
                  <span className="font-mono text-[#5CD69C]">Catatan Sample:</span>{' '}
                  {app.vocalSampleNote}
                </p>
              )}
            </div>

            {/* Block 3: Nilai Coach / Juri (Trainee) OR Info Divisi (Staff/Editor) */}
            <div className="rounded-xl border border-[#C0CCC6]/12 bg-[#141C19] p-4 space-y-2">
              {isTrainee ? (
                <>
                  <div className="flex items-center justify-between">
                    <p className="font-mono text-[10px] tracking-[0.16em] text-[#5CD69C]">
                      3. NILAI COACH / JURI ({ownerEvals.length})
                    </p>
                    {avgScore !== null && (
                      <span className="font-mono text-xs font-bold text-[#5CD69C]">
                        {avgScore.toFixed(1)}
                      </span>
                    )}
                  </div>
                  {ownerEvals.length === 0 ? (
                    <p className="text-[11px] text-[#8A9991]">
                      Belum dinilai oleh Coach / Juri di Mode Judges.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {ownerEvals.map((ev) => {
                        const recLabel: Record<JudgeRecommendation, string> = {
                          lolos: 'LAYAK LOLOS',
                          pertimbangkan: 'TRIAL',
                          belum: 'BELUM',
                        };
                        return (
                          <div
                            key={ev.id}
                            className="rounded-lg border border-[#248057]/35 bg-[#0F1613] p-2.5 space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-medium text-[#F1F5F3]">{ev.judgeName}</span>
                              <span className="font-mono text-[11px] text-[#5CD69C]">
                                {ev.averageScore}/100 · {recLabel[ev.recommendation]}
                              </span>
                            </div>
                            <p className="font-mono text-[10px] text-[#8A9991]">
                              T:{ev.techniqueScore} · P:{ev.rhythmPitchScore} · E:{ev.expressionScore}
                            </p>
                            {ev.feedbackNote && (
                              <p className="text-[11px] text-[#C0CCC6]">&ldquo;{ev.feedbackNote}&rdquo;</p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : (
                <>
                  <p className="font-mono text-[10px] tracking-[0.16em] text-[#5CD69C]">
                    3. RINGKASAN JALUR {app.applicantTrack.toUpperCase()}
                  </p>
                  <p className="text-[#F1F5F3]">
                    Posisi/Spesialisasi:{' '}
                    <strong className="text-[#5CD69C]">{app.divisionChoice}</strong>
                  </p>
                  <p className="text-[11px] text-[#C0CCC6]">
                    {app.applicantTrack === 'staff'
                      ? staffDivisionRequiresSample(app.divisionChoice)
                        ? 'Divisi Staff ini (Musik / Digital) dinilai melalui sample karya dan wawancara di Grup Base.'
                        : 'Divisi Staff ini tidak memerlukan sample karya. Evaluasi dilakukan melalui wawancara di Grup Base dengan Kartu 1:1.'
                      : 'Jalur Editor dinilai berdasarkan kualitas portofolio/sample visual yang diunggah.'}
                  </p>
                </>
              )}
            </div>
          </div>

          {/* Attached Media Samples Viewer */}
          {ownerSamples.length > 0 && (
            <div className="rounded-xl border border-[#248057]/35 bg-[#101714] p-4 space-y-3">
              <p className="font-mono text-[10px] tracking-[0.16em] text-[#5CD69C]">
                FILE / TAUTAN SAMPLE TERUNGGAH ({ownerSamples.length})
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {ownerSamples.map((smp) => (
                  <div
                    key={smp.id}
                    className="rounded-xl border border-[#C0CCC6]/14 bg-[#0F1613] p-3 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-[#F1F5F3] truncate">{smp.title}</span>
                      {smp.externalUrl && (
                        <a
                          href={smp.externalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-[11px] text-[#5CD69C] hover:text-white shrink-0"
                        >
                          <span>Buka Link</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                    {smp.toolsUsed && (
                      <p className="font-mono text-[10px] text-[#8A9991]">Tools: {smp.toolsUsed}</p>
                    )}
                    {smp.mediaUrl &&
                      (smp.mediaKind === 'audio' ||
                        smp.mediaKind === 'image' ||
                        smp.mediaKind === 'video') && (
                        <SampleMediaViewer
                          mediaUrl={smp.mediaUrl}
                          mediaKind={smp.mediaKind}
                          title={smp.title}
                        />
                      )}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#C0CCC6]/10 pt-2">
                      <span className="font-mono text-[10px] text-[#C0CCC6]">
                        {smp.reviewStatus.toUpperCase()}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            playClick();
                            void reviewAuditionSample(smp.id, {
                              reviewStatus: 'reviewed',
                              adminNote: smp.adminNote,
                              visibility: smp.visibility,
                            }).then(() => loadAllAdminData());
                          }}
                          className="rounded border border-[#C0CCC6]/25 px-2 py-0.5 text-[10px] font-mono text-[#C0CCC6] hover:border-[#248057] hover:text-white"
                        >
                          Ditinjau
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            playClick();
                            void reviewAuditionSample(smp.id, {
                              reviewStatus: 'featured',
                              adminNote: smp.adminNote,
                              visibility: 'public-showcase',
                            }).then(() => loadAllAdminData());
                          }}
                          className="rounded border border-[#5CD69C]/45 px-2 py-0.5 text-[10px] font-mono text-[#5CD69C] hover:bg-[#1D6B48]"
                        >
                          Unggulan Showcase
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Block 4: Ordered Admin Decision & Moderation Toolbar */}
          <div className="rounded-xl border border-[#C0CCC6]/15 bg-[#141C19] p-4 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
              <div className="md:col-span-3">
                <label className="block space-y-1">
                  <span className="block font-mono text-[10px] text-[#8A9991]">PERAN RESMI</span>
                  <select
                    aria-label={`Peran untuk ${app.realName}`}
                    value={roleDrafts[app.ownerId] || (isTrainee ? 'trainee' : 'staff')}
                    onChange={(e) =>
                      setRoleDrafts((prev) => ({
                        ...prev,
                        [app.ownerId]: e.target.value as MemberRole,
                      }))
                    }
                    className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-3 py-2 text-xs text-[#F1F5F3] focus:border-[#248057] focus:outline-none"
                  >
                    <option value="trainee">Trainee · THE DISCOVERED</option>
                    <option value="idol">Idol · THE AWAKENED</option>
                    <option value="staff">Staff · THE COVENANT</option>
                    <option value="petinggi">Petinggi · THE SOVEREIGN</option>
                  </select>
                </label>
              </div>

              <div className="md:col-span-2">
                <label className="block space-y-1">
                  <span className="block font-mono text-[10px] text-[#8A9991]">UNIT (OPSIONAL)</span>
                  <input
                    type="text"
                    maxLength={80}
                    value={unitDrafts[app.ownerId] || ''}
                    onChange={(e) =>
                      setUnitDrafts((prev) => ({ ...prev, [app.ownerId]: e.target.value }))
                    }
                    placeholder="Mis. RVN / Solis"
                    className="w-full rounded-xl border border-[#C0CCC6]/20 bg-[#0F1613] px-3 py-2 text-xs text-[#F1F5F3] placeholder:text-[#8A9991] focus:border-[#248057] focus:outline-none"
                  />
                </label>
              </div>

              <div className="md:col-span-2">
                <label className="block space-y-1">
                  <span className="block font-mono text-[10px] text-[#8A9991]">GEN (OPSIONAL)</span>
                  <input
                    type="text"
                    maxLength={24}
                    value={genDrafts[app.ownerId] || ''}
                    onChange={(e) =>
                      setGenDrafts((prev) => ({ ...prev, [app.ownerId]: e.target.value }))
                    }
                    placeholder="Mis. Gen 1"
                    className="w-full rounded-xl border border-[#C0CCC6]/20 bg-[#0F1613] px-3 py-2 text-xs text-[#F1F5F3] placeholder:text-[#8A9991] focus:border-[#248057] focus:outline-none"
                  />
                </label>
              </div>

              <div className="md:col-span-5">
                <label className="block space-y-1">
                  <span className="block font-mono text-[10px] text-[#8A9991]">
                    CATATAN SELEKSI UNTUK PENDAFTAR
                  </span>
                  <input
                    type="text"
                    maxLength={320}
                    value={noteDrafts[app.ownerId] || ''}
                    onChange={(e) =>
                      setNoteDrafts((prev) => ({ ...prev, [app.ownerId]: e.target.value }))
                    }
                    placeholder="Catatan jadwal evaluasi, masukan, atau unit debut..."
                    className="w-full rounded-xl border border-[#C0CCC6]/20 bg-[#0F1613] px-3 py-2 text-xs text-[#F1F5F3] placeholder:text-[#8A9991] focus:border-[#248057] focus:outline-none"
                  />
                </label>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busyThis}
                  onClick={() => void handleDecision(app, 'accepted')}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#5CD69C]/65 bg-[#1D6B48] px-3.5 py-1.5 text-xs font-semibold text-[#F1F5F3] hover:bg-[#248057] disabled:opacity-50"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#5CD69C]" />
                  <span>Loloskan &amp; Pindah ke Buku Tetap</span>
                </button>

                <button
                  type="button"
                  disabled={busyThis}
                  onClick={() => void handleDecision(app, 'reviewing')}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-amber-400/45 bg-amber-950/35 px-3.5 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-900/45 disabled:opacity-50"
                >
                  <Clock className="h-3.5 w-3.5" />
                  <span>Tandai Trial</span>
                </button>

                <button
                  type="button"
                  disabled={busyThis}
                  onClick={() => {
                    playClick();
                    setConfirmRejectId((prev) => (prev === app.ownerId ? null : app.ownerId));
                    setConfirmDeleteAppId(null);
                    setBlacklistTargetId(null);
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-rose-400/45 bg-rose-950/30 px-3.5 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-900/40 disabled:opacity-50"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  <span>Tidak Lolos (Auto Hapus)</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busyThis}
                  onClick={() => {
                    playClick();
                    setConfirmDeleteAppId((prev) => (prev === app.ownerId ? null : app.ownerId));
                    setConfirmRejectId(null);
                    setBlacklistTargetId(null);
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#C0CCC6]/20 bg-[#0F1613] px-3 py-1.5 text-xs text-[#C0CCC6] hover:border-rose-400/50 hover:text-rose-200"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Hapus Data</span>
                </button>

                <button
                  type="button"
                  disabled={busyThis}
                  onClick={() => {
                    playClick();
                    setBlacklistTargetId((prev) => (prev === app.ownerId ? null : app.ownerId));
                    setBlacklistReasonDraft('');
                    setConfirmRejectId(null);
                    setConfirmDeleteAppId(null);
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-rose-500/40 bg-[#0F1613] px-3 py-1.5 text-xs text-rose-300 hover:bg-rose-950/40"
                >
                  <Ban className="h-3.5 w-3.5" />
                  <span>Blacklist Akun</span>
                </button>
              </div>
            </div>

            {/* Inline Confirmations */}
            {confirmRejectId === app.ownerId && (
              <div className="rounded-xl border border-rose-400/45 bg-rose-950/30 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <p className="text-rose-100">
                  Yakin nyatakan <strong>{app.realName}</strong> Tidak Lolos? Berkas audisi calon ini
                  akan <strong>otomatis dihapus</strong> dari daftar calon.
                </p>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmRejectId(null)}
                    className="rounded-lg border border-[#C0CCC6]/25 px-3 py-1.5 text-[#C0CCC6] hover:text-white"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={busyThis}
                    onClick={() => void handleDecision(app, 'rejected')}
                    className="rounded-lg border border-rose-400 bg-rose-700 px-3.5 py-1.5 font-semibold text-white hover:bg-rose-600"
                  >
                    Ya, Tolak &amp; Hapus
                  </button>
                </div>
              </div>
            )}

            {confirmDeleteAppId === app.ownerId && (
              <div className="rounded-xl border border-rose-400/45 bg-rose-950/30 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <p className="text-rose-100">
                  Hapus permanen data pendaftaran <strong>{app.realName}</strong> beserta sample
                  medianya? (Akun tidak diblacklist).
                </p>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteAppId(null)}
                    className="rounded-lg border border-[#C0CCC6]/25 px-3 py-1.5 text-[#C0CCC6] hover:text-white"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={busyThis}
                    onClick={() => void handleDeleteApplicant(app)}
                    className="rounded-lg border border-rose-400 bg-rose-700 px-3.5 py-1.5 font-semibold text-white hover:bg-rose-600"
                  >
                    Ya, Hapus Permanen
                  </button>
                </div>
              </div>
            )}

            {blacklistTargetId === app.ownerId && (
              <div className="rounded-xl border border-rose-500/55 bg-rose-950/35 p-3.5 space-y-2.5 text-xs">
                <p className="font-medium text-rose-100">
                  Blokir / Blacklist akun <strong>{app.realName}</strong> ({app.applicantEmail}) —
                  data pendaftaran akan ikut dihapus &amp; akun tidak dapat mendaftar ulang.
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    maxLength={240}
                    value={blacklistReasonDraft}
                    onChange={(e) => setBlacklistReasonDraft(e.target.value)}
                    placeholder="Alasan blacklist (mis. Melanggar aturan / spam pendaftaran)..."
                    className="flex-1 rounded-lg border border-rose-400/40 bg-[#0F1613] px-3 py-2 text-xs text-[#F1F5F3] placeholder:text-[#8A9991] focus:outline-none"
                  />
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setBlacklistTargetId(null)}
                      className="rounded-lg border border-[#C0CCC6]/25 px-3 py-2 text-[#C0CCC6]"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={busyThis}
                      onClick={() => void handleBlacklistApplicant(app)}
                      className="rounded-lg border border-rose-400 bg-rose-700 px-4 py-2 font-semibold text-white hover:bg-rose-600"
                    >
                      Konfirmasi Blacklist
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <section aria-label="Konsol Manajemen Admin DRAEVEN" className="space-y-6">
      {/* Top Executive Admin Header + Global CSV Download */}
      <div className="rounded-2xl border border-[#5CD69C]/45 bg-[#101714] p-5 sm:p-7 space-y-5">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-[#C0CCC6]/12 pb-5">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-2 text-xs font-mono tracking-[0.16em] text-[#5CD69C]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>KONSOL MANAJEMEN ADMIN DRAEVEN’S</span>
            </p>
            <h2 className="font-serif text-3xl text-[#F1F5F3]">
              Pusat Seleksi, Buku Data &amp; Pengaturan Agensi
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                playClick();
                exportRegistrationRecapPdf(apps, judgeEvals);
              }}
              disabled={apps.length === 0}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#5CD69C]/70 bg-[#1D6B48] px-4 py-2 text-xs font-semibold text-[#F1F5F3] hover:bg-[#248057] disabled:opacity-50 whitespace-nowrap"
            >
              <FileText className="h-3.5 w-3.5 text-[#5CD69C]" />
              <span>Unduh Rekapan (.PDF)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playClick();
                exportRegistrationRecapCsv(apps, judgeEvals);
              }}
              disabled={apps.length === 0}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#248057]/70 bg-[#14251E] px-4 py-2 text-xs font-medium text-[#F1F5F3] hover:bg-[#1D6B48] disabled:opacity-50 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5 text-[#5CD69C]" />
              <span>Unduh (.CSV)</span>
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => {
                playClick();
                void loadAllAdminData();
              }}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-4 py-2 text-xs font-mono text-[#F1F5F3] hover:border-[#248057] whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-[#5CD69C]' : ''}`} />
              <span>Muat Ulang</span>
            </button>
          </div>
        </div>

        {/* Summary Counters Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
          <div className="rounded-xl border border-[#C0CCC6]/14 bg-[#0F1613] p-3.5">
            <span className="block font-mono text-[10px] text-[#8A9991]">PENDAFTAR TRAINEE</span>
            <strong className="mt-1 block font-serif text-2xl text-[#F1F5F3] tabular-nums">
              {traineeAppsAll.length}
            </strong>
          </div>
          <div className="rounded-xl border border-[#C0CCC6]/14 bg-[#0F1613] p-3.5">
            <span className="block font-mono text-[10px] text-[#8A9991]">STAFF &amp; EDITOR</span>
            <strong className="mt-1 block font-serif text-2xl text-[#F1F5F3] tabular-nums">
              {staffEditorAppsAll.length}
            </strong>
          </div>
          <div className="rounded-xl border border-[#C0CCC6]/14 bg-[#0F1613] p-3.5">
            <span className="block font-mono text-[10px] text-[#8A9991]">BELUM KIRIM SAMPLE</span>
            <strong className="mt-1 block font-serif text-2xl text-amber-300 tabular-nums">
              {missingSampleCount}
            </strong>
          </div>
          <div className="rounded-xl border border-[#C0CCC6]/14 bg-[#0F1613] p-3.5">
            <span className="block font-mono text-[10px] text-[#8A9991]">ANGGOTA TETAP (BUKU)</span>
            <strong className="mt-1 block font-serif text-2xl text-[#5CD69C] tabular-nums">
              {officialMembers.length}
            </strong>
          </div>
          <div className="rounded-xl border border-[#C0CCC6]/14 bg-[#0F1613] p-3.5">
            <span className="block font-mono text-[10px] text-[#8A9991]">GERBANG AUDISI</span>
            <strong
              className={`mt-1 block font-mono text-xs font-bold ${
                isRegistrationOpen ? 'text-[#5CD69C]' : 'text-rose-300'
              }`}
            >
              {!isRegistrationOpen
                ? '○ CLOSED SEMUA'
                : isTraineeOpen && isStaffOpen && isEditorOpen
                ? '● OPEN SEMUA'
                : '◐ OPEN SEBAGIAN'}
            </strong>
            <span className="mt-0.5 block font-mono text-[10px] text-[#8A9991]">
              T:{isTraineeOpen ? 'ON' : 'OFF'} · S:{isStaffOpen ? 'ON' : 'OFF'} · E:
              {isEditorOpen ? 'ON' : 'OFF'}
            </span>
          </div>
        </div>

        {/* Clean Tab Navigation */}
        <div className="flex flex-wrap gap-1.5 rounded-xl border border-[#C0CCC6]/15 bg-[#0F1613] p-1.5">
          {(
            [
              {
                id: 'trainee',
                label: `1. Seleksi Trainee (${traineeAppsAll.length})`,
                icon: Mic,
              },
              {
                id: 'staff-editor',
                label: `2. Seleksi Staff & Editor (${staffEditorAppsAll.length})`,
                icon: Users,
              },
              {
                id: 'databook',
                label: `3. Buku Data (${candidateTrainees.length + candidateStaffEditors.length} / ${officialMembers.length})`,
                icon: BookOpen,
              },
              {
                id: 'units',
                label: `4. Profil Grup / Unit (${unitProfiles.length})`,
                icon: Layers,
              },
              {
                id: 'settings',
                label: `5. Tutup/Buka, Blacklist & Pengaturan`,
                icon: ShieldAlert,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  playClick();
                  setActiveTab(tab.id);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#1D6B48] text-[#F1F5F3] border border-[#5CD69C]/40'
                    : 'text-[#C0CCC6] hover:text-[#F1F5F3] border border-transparent'
                }`}
              >
                <Icon className="h-3.5 w-3.5 text-[#5CD69C]" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {feedback && (
          <div
            className={`rounded-xl border px-4 py-3 text-xs ${
              feedback.type === 'ok'
                ? 'border-[#5CD69C]/50 bg-[#14251E]/70 text-[#5CD69C]'
                : 'border-rose-400/50 bg-rose-950/35 text-rose-200'
            }`}
          >
            {feedback.text}
          </div>
        )}
      </div>

      {/* ================= TAB 1: SELEKSI TRAINEE (ORDERED & SEPARATED) ================= */}
      {activeTab === 'trainee' && (
        <div className="rounded-2xl border border-[#C0CCC6]/18 bg-[#141C19] p-5 sm:p-7 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#C0CCC6]/12 pb-4">
            <div>
              <p className="text-xs font-mono tracking-[0.16em] text-[#5CD69C]">
                SELEKSI KHUSUS JALUR TRAINEE (VOCAL &amp; RAP) · DATA TERPISAH &amp; BERURUT
              </p>
              <h3 className="mt-1 font-serif text-2xl text-[#F1F5F3]">
                Antrean Kandidat Trainee ({filteredTrainees.length})
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Urutan tampilan Trainee"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as typeof sortOrder)}
                className="rounded-xl border border-[#C0CCC6]/20 bg-[#0F1613] px-3 py-2 text-xs font-mono text-[#F1F5F3] focus:border-[#248057] focus:outline-none"
              >
                <option value="chronological">Urut: Nomor Daftar (Awal → Akhir)</option>
                <option value="newest">Urut: Terbaru Masuk</option>
                <option value="score-desc">Urut: Nilai Juri Tertinggi</option>
              </select>

              <input
                type="search"
                value={traineeSearch}
                onChange={(e) => setTraineeSearch(e.target.value)}
                placeholder="Cari Trainee / FC / kontak..."
                className="w-full sm:w-64 rounded-xl border border-[#C0CCC6]/20 bg-[#0F1613] px-3.5 py-2 text-xs text-[#F1F5F3] placeholder:text-[#8A9991] focus:border-[#248057] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: `Semua (${traineeAppsAll.length})` },
                { id: 'Vocal', label: 'Divisi Vocal' },
                { id: 'Rap', label: 'Divisi Rap' },
                { id: 'pending', label: 'Menunggu' },
                { id: 'reviewing', label: 'Trial' },
                { id: 'accepted', label: 'Lolos' },
                { id: 'sampled', label: 'Sudah Sample' },
                { id: 'nosample', label: 'Belum Sample' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  playClick();
                  setTraineeFilter(f.id);
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs font-mono transition-colors ${
                  traineeFilter === f.id
                    ? 'border-[#248057] bg-[#14251E] text-[#F1F5F3]'
                    : 'border-[#C0CCC6]/15 bg-[#0F1613] text-[#C0CCC6]/80 hover:text-[#F1F5F3]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12 gap-2 text-xs font-mono text-[#8A9991]">
              <Loader2 className="h-4 w-4 animate-spin text-[#5CD69C]" />
              <span>MEMUAT DATA TRAINEE...</span>
            </div>
          ) : filteredTrainees.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#8A9991] border-t border-[#C0CCC6]/10">
              Belum ada pendaftar Trainee pada filter ini.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredTrainees.map((app, idx) => renderApplicantCard(app, idx))}
            </div>
          )}
        </div>
      )}

      {/* ================= TAB 2: SELEKSI STAFF & EDITOR (SEPARATED) ================= */}
      {activeTab === 'staff-editor' && (
        <div className="rounded-2xl border border-[#C0CCC6]/18 bg-[#141C19] p-5 sm:p-7 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#C0CCC6]/12 pb-4">
            <div>
              <p className="text-xs font-mono tracking-[0.16em] text-[#5CD69C]">
                SELEKSI KHUSUS JALUR STAFF &amp; EDITOR (TERPISAH DARI TRAINEE)
              </p>
              <h3 className="mt-1 font-serif text-2xl text-[#F1F5F3]">
                Antrean Kandidat Staff &amp; Editor ({filteredStaffEditors.length})
              </h3>
            </div>

            <input
              type="search"
              value={staffSearch}
              onChange={(e) => setStaffSearch(e.target.value)}
              placeholder="Cari nama, divisi, atau kontak..."
              className="w-full sm:w-64 rounded-xl border border-[#C0CCC6]/20 bg-[#0F1613] px-3.5 py-2 text-xs text-[#F1F5F3] placeholder:text-[#8A9991] focus:border-[#248057] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: `Semua (${staffEditorAppsAll.length})` },
                { id: 'staff', label: 'Jalur Staff (Wawancara)' },
                { id: 'editor', label: 'Jalur Editor' },
                { id: 'pending', label: 'Menunggu' },
                { id: 'reviewing', label: 'Trial' },
                { id: 'accepted', label: 'Lolos' },
                { id: 'sampled', label: 'Sudah Sample' },
                { id: 'nosample', label: 'Belum Sample' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  playClick();
                  setStaffFilter(f.id);
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs font-mono transition-colors ${
                  staffFilter === f.id
                    ? 'border-[#248057] bg-[#14251E] text-[#F1F5F3]'
                    : 'border-[#C0CCC6]/15 bg-[#0F1613] text-[#C0CCC6]/80 hover:text-[#F1F5F3]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12 gap-2 text-xs font-mono text-[#8A9991]">
              <Loader2 className="h-4 w-4 animate-spin text-[#5CD69C]" />
              <span>MEMUAT DATA STAFF &amp; EDITOR...</span>
            </div>
          ) : filteredStaffEditors.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#8A9991] border-t border-[#C0CCC6]/10">
              Belum ada pendaftar Staff atau Editor pada filter ini.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredStaffEditors.map((app, idx) => renderApplicantCard(app, idx))}
            </div>
          )}
        </div>
      )}

      {/* ================= TAB 3: BUKU DATA (CALON AUDISI vs ANGGOTA TETAP) ================= */}
      {activeTab === 'databook' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#248057]/45 bg-[#141C19] p-5 sm:p-7 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#C0CCC6]/12 pb-4">
              <div>
                <p className="text-xs font-mono tracking-[0.16em] text-[#5CD69C]">
                  BUKU DATA ARSIP DRAEVEN’S · CALON AUDISI &amp; ANGGOTA TETAP
                </p>
                <h3 className="mt-1 font-serif text-2xl text-[#F1F5F3]">
                  Pengelolaan Buku Data Terpisah
                </h3>
                <p className="mt-1 text-xs text-[#C0CCC6]/80">
                  Calon yang tidak lolos otomatis terhapus dari Buku Calon, sedangkan yang lolos
                  otomatis pindah masuk ke Buku Data Anggota Tetap (Idol, Petinggi, Staff Tetap,
                  Trainee).
                </p>
              </div>

              <div className="flex flex-wrap gap-2 rounded-xl border border-[#C0CCC6]/15 bg-[#0F1613] p-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setDataBookSection('candidates');
                  }}
                  className={`rounded-lg px-4 py-2 text-xs font-medium whitespace-nowrap ${
                    dataBookSection === 'candidates'
                      ? 'bg-[#1D6B48] text-[#F1F5F3]'
                      : 'text-[#C0CCC6] hover:text-white'
                  }`}
                >
                  Buku Calon (Dalam Audisi · {candidateTrainees.length + candidateStaffEditors.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setDataBookSection('official');
                  }}
                  className={`rounded-lg px-4 py-2 text-xs font-medium whitespace-nowrap ${
                    dataBookSection === 'official'
                      ? 'bg-[#1D6B48] text-[#F1F5F3]'
                      : 'text-[#C0CCC6] hover:text-white'
                  }`}
                >
                  Buku Anggota Tetap ({officialMembers.length})
                </button>
              </div>
            </div>

            {dataBookSection === 'candidates' ? (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs font-mono text-[#C0CCC6]">
                    Menampilkan calon aktif berstatus Menunggu / Trial saja (terpisah antara Calon
                    Trainee dan Calon Staff/Editor).
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={candidateTrainees.length + candidateStaffEditors.length === 0}
                      onClick={() => {
                        playClick();
                        exportCandidateBookPdf(
                          [...candidateTrainees, ...candidateStaffEditors],
                          judgeEvals
                        );
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#5CD69C]/60 bg-[#1D6B48] px-4 py-1.5 text-xs font-medium text-[#F1F5F3] hover:bg-[#248057] disabled:opacity-50"
                    >
                      <FileText className="h-3.5 w-3.5 text-[#5CD69C]" />
                      <span>Unduh PDF Buku Calon</span>
                    </button>
                    <button
                      type="button"
                      disabled={candidateTrainees.length + candidateStaffEditors.length === 0}
                      onClick={() => {
                        playClick();
                        exportCandidateBookCsv([...candidateTrainees, ...candidateStaffEditors]);
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-4 py-1.5 text-xs font-mono text-[#F1F5F3] hover:border-[#248057] disabled:opacity-50"
                    >
                      <Download className="h-3.5 w-3.5 text-[#5CD69C]" />
                      <span>Unduh CSV</span>
                    </button>
                  </div>
                </div>

                {/* Section A: Buku Calon Trainee */}
                <div className="space-y-3">
                  <h4 className="font-serif text-xl text-[#F1F5F3] flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-[#5CD69C]" />
                    <span>Buku Calon Trainee ({candidateTrainees.length})</span>
                  </h4>
                  {candidateTrainees.length === 0 ? (
                    <p className="rounded-xl border border-[#C0CCC6]/12 bg-[#0F1613] p-4 text-xs text-[#8A9991]">
                      Tidak ada calon Trainee aktif dalam tahap audisi.
                    </p>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-[#C0CCC6]/15 bg-[#0F1613]">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-[#C0CCC6]/12 bg-[#141C19] font-mono text-[10px] text-[#5CD69C]">
                          <tr>
                            <th className="px-3.5 py-2.5">No</th>
                            <th className="px-3.5 py-2.5">Nama / Birth Line</th>
                            <th className="px-3.5 py-2.5">Divisi</th>
                            <th className="px-3.5 py-2.5">FC &amp; Chronicle</th>
                            <th className="px-3.5 py-2.5">Kontak</th>
                            <th className="px-3.5 py-2.5">Sample</th>
                            <th className="px-3.5 py-2.5">Nilai Juri</th>
                            <th className="px-3.5 py-2.5">Tahap</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#C0CCC6]/10">
                          {candidateTrainees.map((c, idx) => {
                            const avg = getAverageTraineeScore(c.ownerId);
                            return (
                              <tr key={c.ownerId} className="hover:bg-[#141C19]/60">
                                <td className="px-3.5 py-2.5 font-mono text-[#5CD69C]">
                                  #{String(idx + 1).padStart(2, '0')}
                                </td>
                                <td className="px-3.5 py-2.5">
                                  <span className="font-medium text-[#F1F5F3] block">
                                    {c.realName}
                                  </span>
                                  <span className="font-mono text-[10px] text-[#8A9991]">
                                    Line {c.birthLine}
                                  </span>
                                </td>
                                <td className="px-3.5 py-2.5 font-mono text-[#F1F5F3]">
                                  {c.divisionChoice}
                                </td>
                                <td className="px-3.5 py-2.5 text-[#C0CCC6]">
                                  {c.faceClaim || '—'}
                                  {c.attachedCallName ? ` · ${c.attachedCallName}` : ''}
                                </td>
                                <td className="px-3.5 py-2.5 font-mono text-[#F1F5F3]">
                                  {c.contactHandle}
                                </td>
                                <td className="px-3.5 py-2.5 font-mono text-[11px]">
                                  {c.hasSubmittedSample ? (
                                    <span className="text-[#5CD69C]">Sudah Kirim</span>
                                  ) : (
                                    <span className="text-amber-300">Menyusul</span>
                                  )}
                                </td>
                                <td className="px-3.5 py-2.5 font-mono text-[#5CD69C]">
                                  {avg !== null ? `${avg.toFixed(1)}` : '—'}
                                </td>
                                <td className="px-3.5 py-2.5 font-mono text-[10px]">
                                  {STATUS_BADGE[c.status].label}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Section B: Buku Calon Staff & Editor */}
                <div className="space-y-3">
                  <h4 className="font-serif text-xl text-[#F1F5F3] flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-sky-300" />
                    <span>Buku Calon Staff &amp; Editor ({candidateStaffEditors.length})</span>
                  </h4>
                  {candidateStaffEditors.length === 0 ? (
                    <p className="rounded-xl border border-[#C0CCC6]/12 bg-[#0F1613] p-4 text-xs text-[#8A9991]">
                      Tidak ada calon Staff atau Editor aktif dalam tahap audisi.
                    </p>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-[#C0CCC6]/15 bg-[#0F1613]">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-[#C0CCC6]/12 bg-[#141C19] font-mono text-[10px] text-[#5CD69C]">
                          <tr>
                            <th className="px-3.5 py-2.5">No</th>
                            <th className="px-3.5 py-2.5">Nama / Birth Line</th>
                            <th className="px-3.5 py-2.5">Jalur &amp; Posisi</th>
                            <th className="px-3.5 py-2.5">Kontak</th>
                            <th className="px-3.5 py-2.5">Sample / Wawancara</th>
                            <th className="px-3.5 py-2.5">Tahap</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#C0CCC6]/10">
                          {candidateStaffEditors.map((c, idx) => (
                            <tr key={c.ownerId} className="hover:bg-[#141C19]/60">
                              <td className="px-3.5 py-2.5 font-mono text-[#5CD69C]">
                                #{String(idx + 1).padStart(2, '0')}
                              </td>
                              <td className="px-3.5 py-2.5">
                                <span className="font-medium text-[#F1F5F3] block">
                                  {c.realName}
                                </span>
                                <span className="font-mono text-[10px] text-[#8A9991]">
                                  Line {c.birthLine}
                                </span>
                              </td>
                              <td className="px-3.5 py-2.5">
                                <span className="font-mono text-[#5CD69C]">
                                  {c.applicantTrack.toUpperCase()}
                                </span>{' '}
                                · {c.divisionChoice}
                              </td>
                              <td className="px-3.5 py-2.5 font-mono text-[#F1F5F3]">
                                {c.contactHandle}
                              </td>
                              <td className="px-3.5 py-2.5 font-mono text-[11px]">
                                {c.applicantTrack === 'staff' &&
                                !staffDivisionRequiresSample(c.divisionChoice) ? (
                                  <span className="text-sky-200">Wawancara</span>
                                ) : c.hasSubmittedSample ? (
                                  <span className="text-[#5CD69C]">Sudah Kirim</span>
                                ) : (
                                  <span className="text-amber-300">Menyusul</span>
                                )}
                              </td>
                              <td className="px-3.5 py-2.5 font-mono text-[10px]">
                                {STATUS_BADGE[c.status].label}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* BUKU ANGGOTA TETAP: Idol, Petinggi, Staff Tetap, Trainee */
              <div className="space-y-5">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'all', label: `Semua (${officialMembers.length})` },
                        {
                          id: 'idol',
                          label: `Idol (${officialMembers.filter((m) => m.roleGroup === 'idol').length})`,
                        },
                        {
                          id: 'petinggi',
                          label: `Petinggi (${officialMembers.filter((m) => m.roleGroup === 'petinggi').length})`,
                        },
                        {
                          id: 'staff',
                          label: `Staff Tetap (${officialMembers.filter((m) => m.roleGroup === 'staff').length})`,
                        },
                        {
                          id: 'trainee',
                          label: `Trainee (${officialMembers.filter((m) => m.roleGroup === 'trainee').length})`,
                        },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          playClick();
                          setOfficialFilter(f.id);
                        }}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-mono ${
                          officialFilter === f.id
                            ? 'border-[#248057] bg-[#14251E] text-[#F1F5F3]'
                            : 'border-[#C0CCC6]/15 bg-[#0F1613] text-[#C0CCC6]/80 hover:text-white'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="search"
                      value={officialSearch}
                      onChange={(e) => setOfficialSearch(e.target.value)}
                      placeholder="Cari nama, unit, atau posisi..."
                      className="w-full sm:w-52 rounded-xl border border-[#C0CCC6]/20 bg-[#0F1613] px-3 py-2 text-xs text-[#F1F5F3] placeholder:text-[#8A9991] focus:border-[#248057] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        playClick();
                        const labelMap: Record<OfficialFilter, string> = {
                          all: 'Semua Kategori',
                          idol: 'Idol (THE AWAKENED)',
                          petinggi: 'Petinggi (THE SOVEREIGN)',
                          staff: 'Staff Tetap (THE COVENANT)',
                          trainee: 'Trainee Resmi (THE DISCOVERED)',
                        };
                        exportOfficialDataBookPdf(
                          filteredOfficialMembers,
                          officialFilter,
                          labelMap[officialFilter]
                        );
                      }}
                      disabled={filteredOfficialMembers.length === 0}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#5CD69C]/60 bg-[#1D6B48] px-3.5 py-1.5 text-xs font-semibold text-[#F1F5F3] hover:bg-[#248057] disabled:opacity-50"
                    >
                      <FileText className="h-3.5 w-3.5 text-[#5CD69C]" />
                      <span>Unduh PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playClick();
                        exportOfficialDataBookCsv(filteredOfficialMembers, officialFilter);
                      }}
                      disabled={filteredOfficialMembers.length === 0}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-3.5 py-1.5 text-xs font-mono text-[#F1F5F3] hover:border-[#248057] disabled:opacity-50"
                    >
                      <Download className="h-3.5 w-3.5 text-[#5CD69C]" />
                      <span>Unduh CSV</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playClick();
                        if (officialComposerOpen) resetOfficialForm();
                        else setOfficialComposerOpen(true);
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#5CD69C]/60 bg-[#1D6B48] px-3.5 py-1.5 text-xs font-semibold text-[#F1F5F3] hover:bg-[#248057]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{officialComposerOpen ? 'Tutup Form' : 'Tambah Anggota'}</span>
                    </button>
                  </div>
                </div>

                {/* Add / Edit Official Member Form */}
                {officialComposerOpen && (
                  <form
                    onSubmit={(e) => void handleSaveOfficialMember(e)}
                    className="rounded-2xl border border-[#5CD69C]/40 bg-[#0F1613] p-5 space-y-4"
                  >
                    <p className="font-mono text-xs tracking-[0.14em] text-[#5CD69C]">
                      {editingOfficialId
                        ? 'PERBARUI DATA ANGGOTA TETAP'
                        : 'CATAT ANGGOTA TETAP BARU (IDOL / PETINGGI / STAFF / TRAINEE)'}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                      <label className="block space-y-1">
                        <span className="font-mono text-[10px] text-[#C0CCC6]">
                          KATEGORI PERAN *
                        </span>
                        <select
                          value={offRoleGroup}
                          onChange={(e) => setOffRoleGroup(e.target.value as OfficialRoleGroup)}
                          className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#141C19] px-3 py-2.5 text-xs text-[#F1F5F3]"
                        >
                          <option value="idol">Idol · THE AWAKENED</option>
                          <option value="petinggi">Petinggi · THE SOVEREIGN</option>
                          <option value="staff">Staff Tetap · THE COVENANT</option>
                          <option value="trainee">Trainee Resmi · THE DISCOVERED</option>
                        </select>
                      </label>
                      <label className="block space-y-1">
                        <span className="font-mono text-[10px] text-[#C0CCC6]">
                          NAMA PANGGUNG / PANGGILAN *
                        </span>
                        <input
                          type="text"
                          required
                          maxLength={64}
                          value={offRealName}
                          onChange={(e) => setOffRealName(e.target.value)}
                          placeholder="Nama anggota"
                          className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#141C19] px-3 py-2.5 text-xs text-[#F1F5F3]"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="font-mono text-[10px] text-[#C0CCC6]">
                          NAMA FANTASI CHRONICLE
                        </span>
                        <input
                          type="text"
                          maxLength={64}
                          value={offCallName}
                          onChange={(e) => setOffCallName(e.target.value)}
                          placeholder="Opsional"
                          className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#141C19] px-3 py-2.5 text-xs text-[#F1F5F3]"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="font-mono text-[10px] text-[#C0CCC6]">
                          DIVISI / JABATAN
                        </span>
                        <input
                          type="text"
                          maxLength={80}
                          value={offDivision}
                          onChange={(e) => setOffDivision(e.target.value)}
                          placeholder="Main Vocal / Founder / Editor CCL..."
                          className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#141C19] px-3 py-2.5 text-xs text-[#F1F5F3]"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="font-mono text-[10px] text-[#C0CCC6]">UNIT / GRUP</span>
                        <input
                          type="text"
                          maxLength={80}
                          value={offUnitName}
                          onChange={(e) => setOffUnitName(e.target.value)}
                          placeholder="Mis. NOCTIS / Manajemen"
                          className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#141C19] px-3 py-2.5 text-xs text-[#F1F5F3]"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="font-mono text-[10px] text-[#C0CCC6]">GENERASI</span>
                        <input
                          type="text"
                          maxLength={24}
                          value={offGenText}
                          onChange={(e) => setOffGenText(e.target.value)}
                          placeholder="Gen 1 / Founder"
                          className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#141C19] px-3 py-2.5 text-xs text-[#F1F5F3]"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="font-mono text-[10px] text-[#C0CCC6]">BIRTH LINE</span>
                        <input
                          type="text"
                          maxLength={16}
                          value={offBirthLine}
                          onChange={(e) => setOffBirthLine(e.target.value)}
                          placeholder="07L / 2007"
                          className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#141C19] px-3 py-2.5 text-xs text-[#F1F5F3]"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="font-mono text-[10px] text-[#C0CCC6]">FACE CLAIM</span>
                        <input
                          type="text"
                          maxLength={64}
                          value={offFaceClaim}
                          onChange={(e) => setOffFaceClaim(e.target.value)}
                          placeholder="Nama FC"
                          className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#141C19] px-3 py-2.5 text-xs text-[#F1F5F3]"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="font-mono text-[10px] text-[#C0CCC6]">KONTAK HP/WA/IG</span>
                        <input
                          type="text"
                          maxLength={64}
                          value={offContact}
                          onChange={(e) => setOffContact(e.target.value)}
                          placeholder="0812... / @ig"
                          className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#141C19] px-3 py-2.5 text-xs text-[#F1F5F3]"
                        />
                      </label>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <label className="block space-y-1">
                        <span className="font-mono text-[10px] text-[#C0CCC6]">EMAIL (OPSIONAL)</span>
                        <input
                          type="email"
                          maxLength={120}
                          value={offEmail}
                          onChange={(e) => setOffEmail(e.target.value)}
                          placeholder="email@gmail.com"
                          className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#141C19] px-3 py-2.5 text-xs text-[#F1F5F3]"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="font-mono text-[10px] text-[#C0CCC6]">CATATAN ADMIN</span>
                        <input
                          type="text"
                          maxLength={320}
                          value={offNotes}
                          onChange={(e) => setOffNotes(e.target.value)}
                          placeholder="Catatan singkat posisi atau riwayat..."
                          className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#141C19] px-3 py-2.5 text-xs text-[#F1F5F3]"
                        />
                      </label>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={resetOfficialForm}
                        className="rounded-xl border border-[#C0CCC6]/25 px-4 py-2 text-xs text-[#C0CCC6]"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        disabled={savingOfficial}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#5CD69C]/65 bg-[#1D6B48] px-5 py-2 text-xs font-semibold text-[#F1F5F3] hover:bg-[#248057]"
                      >
                        {savingOfficial ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Save className="h-3.5 w-3.5" />
                        )}
                        <span>Simpan ke Buku Data</span>
                      </button>
                    </div>
                  </form>
                )}

                {filteredOfficialMembers.length === 0 ? (
                  <p className="rounded-xl border border-[#C0CCC6]/12 bg-[#0F1613] p-6 text-center text-xs text-[#8A9991]">
                    Belum ada catatan di Buku Data Anggota Tetap pada kategori ini. Calon yang
                    diloloskan akan otomatis masuk ke sini.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {filteredOfficialMembers.map((m, idx) => {
                      const meta = OFFICIAL_GROUP_META[m.roleGroup];
                      return (
                        <article
                          key={m.id}
                          className="rounded-xl border border-[#C0CCC6]/18 bg-[#0F1613] p-4 space-y-2.5 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-[11px] text-[#8A9991]">
                                  #{String(idx + 1).padStart(2, '0')}
                                </span>
                                <span className={`rounded border px-2 py-0.5 font-mono text-[10px] ${meta.badgeClass}`}>
                                  {meta.label}
                                </span>
                              </div>
                              <h4 className="font-serif text-xl text-[#F1F5F3]">
                                {m.realName}
                                {m.birthLine ? (
                                  <span className="ml-1.5 font-mono text-xs text-[#8A9991]">
                                    ({m.birthLine})
                                  </span>
                                ) : null}
                              </h4>
                              {m.callName && (
                                <p className="font-mono text-[11px] text-[#5CD69C]">
                                  Chronicle: {m.callName}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => startEditOfficial(m)}
                                aria-label={`Edit ${m.realName}`}
                                className="rounded-lg border border-[#C0CCC6]/20 p-1.5 text-[#C0CCC6] hover:border-[#248057] hover:text-white"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDeleteOfficialId((prev) => (prev === m.id ? null : m.id))
                                }
                                aria-label={`Hapus ${m.realName}`}
                                className="rounded-lg border border-[#C0CCC6]/20 p-1.5 text-[#8A9991] hover:border-rose-400/50 hover:text-rose-300"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2 border-t border-[#C0CCC6]/10 pt-2 text-[11px] text-[#C0CCC6]">
                            <p>
                              <span className="text-[#8A9991]">Posisi:</span>{' '}
                              {m.divisionOrPosition || '—'}
                            </p>
                            <p>
                              <span className="text-[#8A9991]">Unit / Gen:</span>{' '}
                              {m.unitName || '—'} {m.genText ? `(${m.genText})` : ''}
                            </p>
                            <p>
                              <span className="text-[#8A9991]">FC:</span> {m.faceClaim || '—'}
                            </p>
                            <p>
                              <span className="text-[#8A9991]">Kontak:</span>{' '}
                              <span className="font-mono text-[#F1F5F3]">{m.contactHandle || '—'}</span>
                            </p>
                          </div>

                          {m.notes && (
                            <p className="text-[11px] text-[#8A9991] border-t border-[#C0CCC6]/10 pt-2">
                              {m.notes}
                            </p>
                          )}

                          {confirmDeleteOfficialId === m.id && (
                            <div className="flex items-center justify-between gap-2 rounded-lg border border-rose-400/45 bg-rose-950/30 p-2.5 text-[11px]">
                              <span className="text-rose-100">Hapus catatan ini?</span>
                              <div className="flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteOfficialId(null)}
                                  className="rounded border border-[#C0CCC6]/25 px-2 py-0.5 text-[#C0CCC6]"
                                >
                                  Batal
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteOfficial(m.id, m.realName)}
                                  className="rounded bg-rose-700 px-2.5 py-0.5 font-semibold text-white"
                                >
                                  Hapus
                                </button>
                              </div>
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= TAB 4: PROFIL GRUP / UNIT DRAEVEN ================= */}
      {activeTab === 'units' && (
        <div className="rounded-2xl border border-[#C0CCC6]/18 bg-[#141C19] p-5 sm:p-7 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#C0CCC6]/12 pb-4">
            <div>
              <p className="text-xs font-mono tracking-[0.16em] text-[#5CD69C]">
                MANAJEMEN GRUP &amp; SUB-UNIT DRAEVEN’S ENTERTAINMENT
              </p>
              <h3 className="mt-1 font-serif text-2xl text-[#F1F5F3]">
                Profil Grup / Unit ({unitProfiles.length})
              </h3>
              <p className="mt-1 text-xs text-[#C0CCC6]/80">
                Unit yang ditambahkan di sini otomatis tampil kepada publik di menu khusus{' '}
                <Link to="/unit" className="text-[#5CD69C] underline">
                  Profil Grup / Unit
                </Link>{' '}
                dan arsip Lore.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                playClick();
                if (unitFormOpen) resetUnitForm();
                else setUnitFormOpen(true);
              }}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#5CD69C]/65 bg-[#1D6B48] px-4 py-2 text-xs font-semibold text-[#F1F5F3] hover:bg-[#248057] whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{unitFormOpen ? 'Tutup Form Unit' : 'Tambah Grup / Unit Baru'}</span>
            </button>
          </div>

          {unitFormOpen && (
            <form
              onSubmit={(e) => void handleSaveUnit(e)}
              className="rounded-2xl border border-[#5CD69C]/40 bg-[#0F1613] p-5 space-y-4"
            >
              <p className="font-mono text-xs tracking-[0.14em] text-[#5CD69C]">
                {editingUnitId ? 'EDIT PROFIL GRUP / UNIT' : 'BUAT PROFIL GRUP / UNIT BARU'}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <label className="block space-y-1">
                  <span className="font-mono text-[10px] text-[#C0CCC6]">NAMA GRUP / UNIT *</span>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={unitName}
                    onChange={(e) => setUnitName(e.target.value)}
                    placeholder="Contoh: RVN-NOCTIS / VALKYR"
                    className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#141C19] px-3.5 py-2.5 text-xs text-[#F1F5F3]"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-mono text-[10px] text-[#C0CCC6]">STATUS AKTIVITAS *</span>
                  <select
                    value={unitStatus}
                    onChange={(e) => setUnitStatus(e.target.value)}
                    className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#141C19] px-3.5 py-2.5 text-xs text-[#F1F5F3]"
                  >
                    <option value="Active">Active (Debut Resmi)</option>
                    <option value="Pre-Debut">Pre-Debut (Persiapan)</option>
                    <option value="Project Unit">Project / Special Unit</option>
                    <option value="Hiatus">Hiatus</option>
                  </select>
                </label>

                <label className="block space-y-1 md:col-span-2">
                  <span className="font-mono text-[10px] text-[#C0CCC6]">KONSEP MUSIK &amp; LORE UNIT *</span>
                  <input
                    type="text"
                    required
                    maxLength={240}
                    value={unitConcept}
                    onChange={(e) => setUnitConcept(e.target.value)}
                    placeholder="Contoh: Dark Synth-Pop & R&B bernuansa ritual malam VARETH"
                    className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#141C19] px-3.5 py-2.5 text-xs text-[#F1F5F3]"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-mono text-[10px] text-[#C0CCC6]">WILAYAH DOMINION (OPSIONAL)</span>
                  <select
                    value={unitDominion}
                    onChange={(e) => setUnitDominion(e.target.value)}
                    className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#141C19] px-3.5 py-2.5 text-xs text-[#F1F5F3]"
                  >
                    <option value="">Lintas Dominion</option>
                    {DOMINIONS.map((d) => (
                      <option key={d.slug} value={d.slug}>
                        {d.romanIndex}. {d.name}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="md:col-span-2 rounded-xl border border-[#C0CCC6]/15 bg-[#141C19] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-[#5CD69C]">
                      <ImageIcon className="h-3.5 w-3.5" />
                      <span>FOTO / COVER PROFIL GRUP &amp; UNIT (OPSIONAL)</span>
                    </span>
                    {unitImageUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          playClick();
                          setUnitImageUrl('');
                        }}
                        className="inline-flex items-center gap-1 font-mono text-[11px] text-rose-300 hover:text-rose-200"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>Hapus Foto</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                    <input
                      type="text"
                      maxLength={400}
                      value={unitImageUrl.startsWith('publicblob://') ? '' : unitImageUrl}
                      onChange={(e) => setUnitImageUrl(e.target.value)}
                      placeholder={
                        unitImageUrl.startsWith('publicblob://')
                          ? 'Foto grup berhasil diunggah langsung dari perangkat'
                          : 'Tempel link gambar https://... atau unggah langsung di kanan'
                      }
                      className="md:col-span-8 w-full rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-3.5 py-2.5 text-xs text-[#F1F5F3]"
                    />
                    <label className="md:col-span-4 inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#248057]/70 bg-[#14251E] px-4 py-2 text-xs font-medium text-[#5CD69C] hover:bg-[#1D6B48] hover:text-white transition-colors">
                      {uploadingUnitImage ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )}
                      <span>{uploadingUnitImage ? 'Mengunggah...' : 'Unggah Foto Unit'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingUnitImage}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          void handleUploadUnitImage(file);
                        }}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  {unitImageUrl && (
                    <div className="overflow-hidden rounded-xl border border-[#C0CCC6]/15 bg-[#0F1613]">
                      <ResolvedMediaImage
                        src={unitImageUrl}
                        alt="Pratinjau foto grup unit"
                        className="max-h-56 w-full object-cover"
                      />
                    </div>
                  )}
                </div>

                <label className="block space-y-1">
                  <span className="font-mono text-[10px] text-[#C0CCC6]">
                    DAFTAR ANGGOTA (PISAHKAN PER BARIS / KOMA)
                  </span>
                  <textarea
                    rows={4}
                    maxLength={800}
                    value={unitMembersText}
                    onChange={(e) => setUnitMembersText(e.target.value)}
                    placeholder={'Raka — Main Vocal / Leader\nYerin — Main Rapper\nSera — Lead Vocal'}
                    className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#141C19] px-3.5 py-2.5 text-xs text-[#F1F5F3]"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-mono text-[10px] text-[#C0CCC6]">
                    SEJARAH DEBUT &amp; PENCAPAIAN UNIT
                  </span>
                  <textarea
                    rows={4}
                    maxLength={1000}
                    value={unitHistoryText}
                    onChange={(e) => setUnitHistoryText(e.target.value)}
                    placeholder="Ceritakan perjalanan debut unit, single RVN pertama, atau pencapaian unit..."
                    className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#141C19] px-3.5 py-2.5 text-xs text-[#F1F5F3]"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-mono text-[10px] text-[#C0CCC6]">LINK YOUTUBE / MEDSOS UTAMA</span>
                  <input
                    type="url"
                    maxLength={300}
                    value={unitSocialUrl}
                    onChange={(e) => setUnitSocialUrl(e.target.value)}
                    placeholder="https://youtube.com/..."
                    className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#141C19] px-3.5 py-2.5 text-xs text-[#F1F5F3]"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-mono text-[10px] text-[#C0CCC6]">LINK MEDSOS KEDUA (TIKTOK / IG)</span>
                  <input
                    type="url"
                    maxLength={300}
                    value={unitSecondaryUrl}
                    onChange={(e) => setUnitSecondaryUrl(e.target.value)}
                    placeholder="https://www.tiktok.com/..."
                    className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#141C19] px-3.5 py-2.5 text-xs text-[#F1F5F3]"
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={resetUnitForm}
                  className="rounded-xl border border-[#C0CCC6]/25 px-4 py-2 text-xs text-[#C0CCC6]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingUnit}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#5CD69C]/65 bg-[#1D6B48] px-5 py-2 text-xs font-semibold text-[#F1F5F3] hover:bg-[#248057]"
                >
                  {savingUnit ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  <span>Simpan Profil Unit</span>
                </button>
              </div>
            </form>
          )}

          {unitProfiles.length === 0 ? (
            <div className="rounded-xl border border-[#C0CCC6]/12 bg-[#0F1613] p-8 text-center text-xs text-[#8A9991]">
              Belum ada grup atau unit yang ditambahkan. Klik &ldquo;Tambah Grup / Unit Baru&rdquo;
              untuk menerbitkan profil grup pertama DRAEVEN’S.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {unitProfiles.map((unit) => (
                <article
                  key={unit.id}
                  className="rounded-xl border border-[#C0CCC6]/18 bg-[#0F1613] p-5 space-y-3 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-[10px] text-[#5CD69C]">
                        {unit.activityStatus.toUpperCase()}
                        {unit.dominionSlug ? ` · ${unit.dominionSlug.toUpperCase()}` : ''}
                      </span>
                      <h4 className="mt-0.5 font-serif text-2xl text-[#F1F5F3]">{unit.name}</h4>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditUnit(unit)}
                        className="rounded-lg border border-[#C0CCC6]/20 px-2.5 py-1 text-[11px] text-[#C0CCC6] hover:border-[#248057] hover:text-white"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDeleteUnitId((prev) => (prev === unit.id ? null : unit.id))
                        }
                        className="rounded-lg border border-rose-400/35 px-2.5 py-1 text-[11px] text-rose-300 hover:bg-rose-950/35"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>

                  {unit.imageUrl && (
                    <div className="aspect-[16/9] w-full overflow-hidden rounded-lg border border-[#C0CCC6]/12 bg-[#141C19]">
                      <ResolvedMediaImage
                        src={unit.imageUrl}
                        alt={`Foto unit ${unit.name}`}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}

                  <p className="text-[#F1F5F3]/90">{unit.musicConcept}</p>
                  {unit.membersText && (
                    <p className="text-[11px] text-[#C0CCC6] whitespace-pre-line border-t border-[#C0CCC6]/10 pt-2">
                      <span className="font-mono text-[10px] text-[#5CD69C] block mb-1">
                        MEMBER UNIT:
                      </span>
                      {unit.membersText}
                    </p>
                  )}

                  {confirmDeleteUnitId === unit.id && (
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-rose-400/45 bg-rose-950/30 p-2.5">
                      <span className="text-rose-100">Hapus unit {unit.name}?</span>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteUnitId(null)}
                          className="rounded border border-[#C0CCC6]/25 px-2 py-0.5 text-[#C0CCC6]"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteUnit(unit.id, unit.name)}
                          className="rounded bg-rose-700 px-2.5 py-0.5 font-semibold text-white"
                        >
                          Ya, Hapus
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================= TAB 5: PENGATURAN PENDAFTARAN, BLACKLIST, GRUP BASE & JUDGES ================= */}
      {activeTab === 'settings' && (
        <div className="space-y-6">
          {/* 1. Granular Open / Close Registration Toggle (Trainee / Staff / Editor) */}
          <form
            onSubmit={(e) => void handleSavePublicConfig(e)}
            className="rounded-2xl border border-[#5CD69C]/45 bg-[#101714] p-5 sm:p-7 space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#C0CCC6]/12 pb-4">
              <div>
                <p className="inline-flex items-center gap-2 text-xs font-mono tracking-[0.16em] text-[#5CD69C]">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>KONTROL STATUS AUDISI PER JALUR (TERPISAH / BERSAMAAN)</span>
                </p>
                <h3 className="mt-1 font-serif text-2xl text-[#F1F5F3]">
                  Buka / Tutup Pendaftaran Audisi DRAEVEN’S
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setIsTraineeOpen(true);
                    setIsStaffOpen(true);
                    setIsEditorOpen(true);
                  }}
                  className="rounded-xl border border-[#248057]/65 bg-[#14251E] px-3 py-2 text-xs font-mono text-[#5CD69C] hover:bg-[#1D6B48]"
                >
                  Buka Semua
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setIsTraineeOpen(false);
                    setIsStaffOpen(false);
                    setIsEditorOpen(false);
                  }}
                  className="rounded-xl border border-rose-400/45 bg-rose-950/30 px-3 py-2 text-xs font-mono text-rose-200 hover:bg-rose-900/40"
                >
                  Tutup Semua
                </button>
                <button
                  type="submit"
                  disabled={savingPublicConfig}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#5CD69C]/65 bg-[#1D6B48] px-5 py-2 text-xs font-semibold text-[#F1F5F3] hover:bg-[#248057] disabled:opacity-50"
                >
                  {savingPublicConfig ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  <span>Simpan Status Gerbang</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setIsTraineeOpen((v) => !v);
                }}
                className={`rounded-xl border p-4 text-left transition-colors ${
                  isTraineeOpen
                    ? 'border-[#5CD69C]/70 bg-[#14251E] text-[#F1F5F3]'
                    : 'border-rose-400/50 bg-rose-950/25 text-rose-100'
                }`}
              >
                <span className="block font-mono text-[10px] tracking-[0.14em] opacity-80">
                  JALUR 01 · VOCAL / RAP
                </span>
                <span className="mt-1 block font-serif text-xl font-medium">Audisi Trainee</span>
                <span
                  className={`mt-2 inline-block font-mono text-xs font-bold ${
                    isTraineeOpen ? 'text-[#5CD69C]' : 'text-rose-300'
                  }`}
                >
                  {isTraineeOpen ? '● OPEN (DIBUKA)' : '○ CLOSED (DITUTUP)'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playClick();
                  setIsStaffOpen((v) => !v);
                }}
                className={`rounded-xl border p-4 text-left transition-colors ${
                  isStaffOpen
                    ? 'border-[#5CD69C]/70 bg-[#14251E] text-[#F1F5F3]'
                    : 'border-rose-400/50 bg-rose-950/25 text-rose-100'
                }`}
              >
                <span className="block font-mono text-[10px] tracking-[0.14em] opacity-80">
                  JALUR 02 · THE COVENANT
                </span>
                <span className="mt-1 block font-serif text-xl font-medium">Audisi Staff</span>
                <span
                  className={`mt-2 inline-block font-mono text-xs font-bold ${
                    isStaffOpen ? 'text-[#5CD69C]' : 'text-rose-300'
                  }`}
                >
                  {isStaffOpen ? '● OPEN (DIBUKA)' : '○ CLOSED (DITUTUP)'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playClick();
                  setIsEditorOpen((v) => !v);
                }}
                className={`rounded-xl border p-4 text-left transition-colors ${
                  isEditorOpen
                    ? 'border-[#5CD69C]/70 bg-[#14251E] text-[#F1F5F3]'
                    : 'border-rose-400/50 bg-rose-950/25 text-rose-100'
                }`}
              >
                <span className="block font-mono text-[10px] tracking-[0.14em] opacity-80">
                  JALUR 03 · KREATIF &amp; MVL
                </span>
                <span className="mt-1 block font-serif text-xl font-medium">Audisi Editor</span>
                <span
                  className={`mt-2 inline-block font-mono text-xs font-bold ${
                    isEditorOpen ? 'text-[#5CD69C]' : 'text-rose-300'
                  }`}
                >
                  {isEditorOpen ? '● OPEN (DIBUKA)' : '○ CLOSED (DITUTUP)'}
                </span>
              </button>
            </div>

            <label className="block space-y-1.5">
              <span className="block text-xs font-mono text-[#C0CCC6]">
                PESAN PENJELASAN SAAT JALUR AUDISI DITUTUP
              </span>
              <input
                type="text"
                maxLength={320}
                value={closedMessage}
                onChange={(e) => setClosedMessage(e.target.value)}
                placeholder="Pendaftaran sedang ditutup sementara..."
                className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-3.5 py-2.5 text-xs text-[#F1F5F3]"
              />
            </label>
          </form>

          {/* 2. Blacklist Management */}
          <div className="rounded-2xl border border-rose-400/35 bg-[#141C19] p-5 sm:p-7 space-y-5">
            <div className="border-b border-[#C0CCC6]/12 pb-4">
              <p className="inline-flex items-center gap-2 text-xs font-mono tracking-[0.16em] text-rose-300">
                <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                <span>SISTEM BLACKLIST &amp; PEMBLOKIRAN AKUN ({blacklistedUsers.length})</span>
              </p>
              <h3 className="mt-1 font-serif text-2xl text-[#F1F5F3]">
                Daftar Akun Diblokir dari Audisi
              </h3>
              <p className="mt-1 text-xs text-[#C0CCC6]/80">
                Akun yang masuk Blacklist tidak dapat mengirim formulir baru ataupun mengunggah
                sample di Gerbang Pendaftaran.
              </p>
            </div>

            <form
              onSubmit={(e) => void handleManualBlacklist(e)}
              className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs"
            >
              <input
                type="text"
                required
                value={manualBlacklistInput}
                onChange={(e) => setManualBlacklistInput(e.target.value)}
                placeholder="Email Google atau UID akun target..."
                className="md:col-span-4 rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-3.5 py-2.5 text-xs text-[#F1F5F3]"
              />
              <input
                type="text"
                maxLength={64}
                value={manualBlacklistName}
                onChange={(e) => setManualBlacklistName(e.target.value)}
                placeholder="Nama panggilan (opsional)"
                className="md:col-span-3 rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-3.5 py-2.5 text-xs text-[#F1F5F3]"
              />
              <input
                type="text"
                maxLength={240}
                value={manualBlacklistReason}
                onChange={(e) => setManualBlacklistReason(e.target.value)}
                placeholder="Alasan blacklist..."
                className="md:col-span-3 rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-3.5 py-2.5 text-xs text-[#F1F5F3]"
              />
              <button
                type="submit"
                disabled={savingBlacklist}
                className="md:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-400/60 bg-rose-900/50 px-4 py-2.5 text-xs font-semibold text-rose-100 hover:bg-rose-800/60"
              >
                <Ban className="h-3.5 w-3.5" />
                <span>Blacklist</span>
              </button>
            </form>

            {blacklistedUsers.length === 0 ? (
              <p className="text-xs text-[#8A9991]">Belum ada akun yang diblacklist.</p>
            ) : (
              <div className="space-y-2">
                {blacklistedUsers.map((blk) => (
                  <div
                    key={blk.targetId}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-rose-400/25 bg-[#0F1613] p-3.5 text-xs"
                  >
                    <div className="space-y-0.5">
                      <p className="font-medium text-[#F1F5F3]">
                        {blk.realName || blk.targetId}{' '}
                        <span className="font-mono text-[11px] text-[#8A9991]">
                          ({blk.email || blk.ownerId || blk.targetId})
                        </span>
                      </p>
                      <p className="text-rose-200/85">Alasan: {blk.reason}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleUnblacklist(blk.targetId, blk.realName || blk.targetId)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#5CD69C]/45 bg-[#14251E] px-3 py-1.5 font-mono text-[11px] text-[#5CD69C] hover:bg-[#1D6B48] shrink-0"
                    >
                      <Unlock className="h-3.5 w-3.5" />
                      <span>Buka Blacklist</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 3. Dynamic Base Group Invite Settings */}
          <form
            onSubmit={(e) => void handleSaveGroupSettings(e)}
            className="rounded-2xl border border-[#248057]/50 bg-[#101714] p-5 sm:p-7 space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#C0CCC6]/12 pb-4">
              <div>
                <p className="inline-flex items-center gap-2 text-xs font-mono tracking-[0.16em] text-[#5CD69C]">
                  <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>LINK GRUP BASE DRAEVEN’S (OTOMATIS SETELAH DAFTAR)</span>
                </p>
                <h3 className="mt-1 font-serif text-2xl text-[#F1F5F3]">
                  Tautan Grup Calon Trainee &amp; Staff
                </h3>
              </div>
              <button
                type="submit"
                disabled={savingGroupSettings}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#5CD69C]/65 bg-[#1D6B48] px-5 py-2 text-xs font-medium text-[#F1F5F3] hover:bg-[#248057] disabled:opacity-50"
              >
                {savingGroupSettings ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5 text-[#5CD69C]" />
                )}
                <span>Simpan Link Grup</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="block text-xs font-mono text-[#C0CCC6]">NAMA GRUP BASE *</span>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={editGroupLabel}
                  onChange={(e) => setEditGroupLabel(e.target.value)}
                  className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-3.5 py-2.5 text-xs text-[#F1F5F3]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="block text-xs font-mono text-[#C0CCC6]">LINK GRUP BASE UTAMA</span>
                <input
                  type="url"
                  maxLength={300}
                  value={editBaseGroupUrl}
                  onChange={(e) => setEditBaseGroupUrl(e.target.value)}
                  placeholder="https://chat.whatsapp.com/..."
                  className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-3.5 py-2.5 text-xs text-[#F1F5F3]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="block text-xs font-mono text-[#C0CCC6]">
                  LINK GRUP KHUSUS STAFF (OPSIONAL)
                </span>
                <input
                  type="url"
                  maxLength={300}
                  value={editStaffGroupUrl}
                  onChange={(e) => setEditStaffGroupUrl(e.target.value)}
                  placeholder="https://chat.whatsapp.com/..."
                  className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-3.5 py-2.5 text-xs text-[#F1F5F3]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="block text-xs font-mono text-[#C0CCC6]">
                  PESAN SAMBUTAN SETELAH DAFTAR
                </span>
                <input
                  type="text"
                  maxLength={320}
                  value={editGroupNote}
                  onChange={(e) => setEditGroupNote(e.target.value)}
                  className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-3.5 py-2.5 text-xs text-[#F1F5F3]"
                />
              </label>
            </div>
          </form>

          {/* 4. Mode Judges Code Management */}
          <form
            onSubmit={(e) => void handleSaveJudgeSettings(e)}
            className="rounded-2xl border border-[#248057]/50 bg-[#101714] p-5 sm:p-7 space-y-5"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#C0CCC6]/12 pb-4">
              <div>
                <p className="inline-flex items-center gap-2 text-xs font-mono tracking-[0.16em] text-[#5CD69C]">
                  <KeyRound className="h-3.5 w-3.5" />
                  <span>MODE JUDGES (COACH / JURI KHUSUS TRAINEE)</span>
                </p>
                <h3 className="mt-1 font-serif text-2xl text-[#F1F5F3]">
                  Kode Akses &amp; Sesi Juri
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleCopyJudgeInvite()}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-4 py-2 text-xs font-mono text-[#F1F5F3]"
                >
                  {copiedJudgeInvite ? (
                    <Check className="h-3.5 w-3.5 text-[#5CD69C]" />
                  ) : (
                    <ClipboardCopy className="h-3.5 w-3.5 text-[#5CD69C]" />
                  )}
                  <span>{copiedJudgeInvite ? 'Disalin!' : 'Salin Link & Kode'}</span>
                </button>
                <button
                  type="submit"
                  disabled={savingJudgeSettings}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#5CD69C]/65 bg-[#1D6B48] px-5 py-2 text-xs font-medium text-[#F1F5F3] hover:bg-[#248057]"
                >
                  {savingJudgeSettings ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5 text-[#5CD69C]" />
                  )}
                  <span>Simpan Kode Judges</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
              <div className="md:col-span-3 space-y-1.5">
                <span className="block text-xs font-mono text-[#C0CCC6]">STATUS MODE JUDGES</span>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setJudgeAccessEnabled((v) => !v);
                  }}
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-xs font-mono font-semibold ${
                    judgeAccessEnabled
                      ? 'border-[#5CD69C]/65 bg-[#14251E] text-[#5CD69C]'
                      : 'border-rose-400/45 bg-rose-950/30 text-rose-200'
                  }`}
                >
                  {judgeAccessEnabled ? '● AKTIF' : '○ NONAKTIF'}
                </button>
              </div>

              <label className="md:col-span-4 block space-y-1.5">
                <span className="block text-xs font-mono text-[#C0CCC6]">KODE AKSES JUDGES *</span>
                <div className="relative">
                  <input
                    type={showAdminJudgeCode ? 'text' : 'password'}
                    required
                    minLength={4}
                    maxLength={48}
                    value={judgeCodeDraft}
                    onChange={(e) => setJudgeCodeDraft(e.target.value)}
                    placeholder="DRAEVEN-COACH-2026"
                    className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] pl-3.5 pr-10 py-2.5 text-xs font-mono text-[#F1F5F3]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminJudgeCode((v) => !v)}
                    aria-label="Toggle kode"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8A9991] hover:text-[#F1F5F3]"
                  >
                    {showAdminJudgeCode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </label>

              <label className="md:col-span-5 block space-y-1.5">
                <span className="block text-xs font-mono text-[#C0CCC6]">CATATAN GELOMBANG</span>
                <input
                  type="text"
                  maxLength={200}
                  value={judgeNoteDraft}
                  onChange={(e) => setJudgeNoteDraft(e.target.value)}
                  className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-3.5 py-2.5 text-xs text-[#F1F5F3]"
                />
              </label>
            </div>

            {judgeSessions.length > 0 && (
              <div className="border-t border-[#C0CCC6]/10 pt-4 space-y-2">
                <p className="text-[11px] font-mono text-[#C0CCC6]">
                  SESI COACH / JURI ({judgeSessions.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {judgeSessions.map((js) => (
                    <div
                      key={js.ownerId}
                      className="inline-flex items-center gap-2 rounded-xl border border-[#C0CCC6]/20 bg-[#0F1613] px-3 py-1.5 text-xs"
                    >
                      <span className="text-[#F1F5F3]">{js.judgeName}</span>
                      <span className="font-mono text-[11px] text-[#8A9991]">({js.judgeEmail})</span>
                      {js.isActive ? (
                        <button
                          type="button"
                          onClick={() =>
                            void revokeJudgeSession(js.ownerId).then(() =>
                              setJudgeSessions((prev) =>
                                prev.map((s) =>
                                  s.ownerId === js.ownerId ? { ...s, isActive: false } : s
                                )
                              )
                            )
                          }
                          className="rounded border border-rose-400/35 px-2 py-0.5 text-[10px] font-mono text-rose-200 hover:bg-rose-950/40"
                        >
                          Cabut
                        </button>
                      ) : (
                        <span className="text-[10px] font-mono text-[#8A9991]">Nonaktif</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </form>

          {/* 4B. Member Access Gate Management (Editing App & Kartu Anggota / IDC) */}
          <form
            onSubmit={(e) => void handleSaveMemberSettings(e)}
            className="rounded-2xl border border-[#5CD69C]/40 bg-[#101714] p-5 sm:p-7 space-y-5"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#C0CCC6]/12 pb-4">
              <div>
                <p className="inline-flex items-center gap-2 text-xs font-mono tracking-[0.16em] text-[#5CD69C]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>
                    KODE AKSES MEMBER (EDITING APP &amp; KARTU ANGGOTA) · VERSI v{memberCodeVersion}
                  </span>
                </p>
                <h3 className="mt-1 font-serif text-2xl text-[#F1F5F3]">
                  Kunci Akses Fitur Khusus Member DRAEVEN’S
                </h3>
                <p className="mt-1 text-xs text-[#C0CCC6]/80">
                  Hanya pemilik kode ini (dan Admin) yang dapat membuka Editing App dan Kartu
                  Anggota (IDC). Jika kode diganti, seluruh sesi lama otomatis tercabut dan wajib
                  memasukkan kode baru.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleCopyMemberInvite()}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-4 py-2 text-xs font-mono text-[#F1F5F3]"
                >
                  {copiedMemberInvite ? (
                    <Check className="h-3.5 w-3.5 text-[#5CD69C]" />
                  ) : (
                    <ClipboardCopy className="h-3.5 w-3.5 text-[#5CD69C]" />
                  )}
                  <span>{copiedMemberInvite ? 'Disalin!' : 'Salin Link & Kode'}</span>
                </button>
                <button
                  type="submit"
                  disabled={savingMemberSettings}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#5CD69C]/65 bg-[#1D6B48] px-5 py-2 text-xs font-medium text-[#F1F5F3] hover:bg-[#248057]"
                >
                  {savingMemberSettings ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5 text-[#5CD69C]" />
                  )}
                  <span>Simpan Kode Member</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
              <div className="md:col-span-3 space-y-1.5">
                <span className="block text-xs font-mono text-[#C0CCC6]">GERBANG MEMBER</span>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setMemberAccessEnabled((v) => !v);
                  }}
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-xs font-mono font-semibold ${
                    memberAccessEnabled
                      ? 'border-[#5CD69C]/65 bg-[#14251E] text-[#5CD69C]'
                      : 'border-rose-400/45 bg-rose-950/30 text-rose-200'
                  }`}
                >
                  {memberAccessEnabled ? '● AKTIF (TERBUKA)' : '○ NONAKTIF (TERKUNCI)'}
                </button>
              </div>

              <label className="md:col-span-4 block space-y-1.5">
                <span className="block text-xs font-mono text-[#C0CCC6]">KODE AKSES MEMBER *</span>
                <div className="relative">
                  <input
                    type={showAdminMemberCode ? 'text' : 'password'}
                    required
                    minLength={4}
                    maxLength={48}
                    value={memberCodeDraft}
                    onChange={(e) => setMemberCodeDraft(e.target.value)}
                    placeholder="DRAEVEN-MEMBER-2026"
                    className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] pl-3.5 pr-10 py-2.5 text-xs font-mono text-[#F1F5F3]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminMemberCode((v) => !v)}
                    aria-label="Toggle kode member"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8A9991] hover:text-[#F1F5F3]"
                  >
                    {showAdminMemberCode ? (
                      <EyeOff className="h-3.5 w-3.5" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </label>

              <label className="md:col-span-5 block space-y-1.5">
                <span className="block text-xs font-mono text-[#C0CCC6]">
                  CATATAN / ANGKATAN MEMBER
                </span>
                <input
                  type="text"
                  maxLength={200}
                  value={memberNoteDraft}
                  onChange={(e) => setMemberNoteDraft(e.target.value)}
                  placeholder="Mis. Kode khusus Idol & Staff Aktif Gen 1"
                  className="w-full rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-3.5 py-2.5 text-xs text-[#F1F5F3]"
                />
              </label>
            </div>

            {memberSessions.length > 0 && (
              <div className="border-t border-[#C0CCC6]/10 pt-4 space-y-2">
                <p className="text-[11px] font-mono text-[#C0CCC6]">
                  SESI MEMBER TERVERIFIKASI ({memberSessions.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {memberSessions.map((ms) => {
                    const isCurrentVersion = ms.isActive && ms.codeVersion === memberCodeVersion;
                    return (
                      <div
                        key={ms.ownerId}
                        className="inline-flex items-center gap-2 rounded-xl border border-[#C0CCC6]/20 bg-[#0F1613] px-3 py-1.5 text-xs"
                      >
                        <span className="text-[#F1F5F3]">{ms.memberName}</span>
                        <span className="font-mono text-[11px] text-[#8A9991]">
                          ({ms.memberEmail}) · v{ms.codeVersion}
                        </span>
                        {isCurrentVersion ? (
                          <button
                            type="button"
                            onClick={() =>
                              void revokeMemberSession(ms.ownerId).then(() =>
                                setMemberSessions((prev) =>
                                  prev.map((s) =>
                                    s.ownerId === ms.ownerId ? { ...s, isActive: false } : s
                                  )
                                )
                              )
                            }
                            className="rounded border border-rose-400/35 px-2 py-0.5 text-[10px] font-mono text-rose-200 hover:bg-rose-950/40"
                          >
                            Cabut
                          </button>
                        ) : (
                          <span className="text-[10px] font-mono text-[#8A9991]">Nonaktif</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </form>

          {/* 5. Quick Shortcuts */}
          <div className="rounded-2xl border border-[#C0CCC6]/15 bg-[#141C19] p-5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-[#C0CCC6]">
              Kelola Pengumuman Resmi &amp; Buku Chronicle Anggota dari halaman khusus:
            </span>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/pengumuman"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#248057] bg-[#1D6B48] px-4 py-2 font-medium text-[#F1F5F3] hover:bg-[#248057]"
              >
                <Award className="h-3.5 w-3.5 text-[#5CD69C]" />
                <span>Kelola Pengumuman</span>
              </Link>
              <Link
                to="/magical-app?tab=chronicle"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#C0CCC6]/25 bg-[#0F1613] px-4 py-2 font-medium text-[#F1F5F3] hover:border-[#248057]"
              >
                <Users className="h-3.5 w-3.5 text-[#5CD69C]" />
                <span>Buka Buku Chronicle</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
