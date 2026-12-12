import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { User } from 'firebase/auth';
import {
  clearTraineeIdentity,
  loadTraineeIdentity,
  saveTraineeIdentity,
  type DominionSlug,
  type TraineeIdentity,
} from '../data/magicalAppData';
import {
  DEFAULT_DRAGON_STATE,
  MYTH_SPIRITS,
  POWER_PROFILES,
  loadDragonState,
  loadPowerProfile,
  loadSpiritBond,
  saveDragonState,
  savePowerProfile,
  saveSpiritBond,
  type DragonState,
  type PowerProfile,
  type SpiritBondState,
} from '../data/magicalGamesData';
import { useFirebaseAuth } from './firebaseClient';
import {
  checkIsSecondaryAdmin,
  checkIsUserBlacklisted,
  claimIdentityInGlobalChronicle,
  cloudProfileToIdentity,
  fetchFullCloudProfile,
  fetchMyAuditionApplication,
  fetchMyJudgeSession,
  fetchMyMemberSession,
  fetchPublicMemberGateMeta,
  isPrimaryAdminUser,
  syncCloudProfilePatch,
  type AuditionApplicationRecord,
  type CloudProfilePatch,
  type JudgeSessionRecord,
  type MemberGateMetaRecord,
  type MemberSessionRecord,
} from './chronicleService';

export interface VocalSummary {
  vocalArchetype: string;
  recommendedRole: string;
  dominionAffinity?: DominionSlug;
  medianPitchHz?: number;
  stabilityScore?: number;
}

const VOCAL_SUMMARY_KEY = 'draeven_vocal_summary_v1';

function loadLocalVocalSummary(): VocalSummary | null {
  try {
    const raw = window.localStorage.getItem(VOCAL_SUMMARY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<VocalSummary>;
    if (!parsed.vocalArchetype || !parsed.recommendedRole) return null;
    return {
      vocalArchetype: parsed.vocalArchetype,
      recommendedRole: parsed.recommendedRole,
      dominionAffinity: parsed.dominionAffinity,
      medianPitchHz: parsed.medianPitchHz,
      stabilityScore: parsed.stabilityScore,
    };
  } catch {
    return null;
  }
}

function saveLocalVocalSummary(summary: VocalSummary): void {
  try {
    window.localStorage.setItem(VOCAL_SUMMARY_KEY, JSON.stringify(summary));
  } catch {
    // Ignore storage restriction
  }
}

export type CloudSyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

interface FirebaseSessionContextValue {
  user: User | null;
  isAdmin: boolean;
  isPrimaryAdmin: boolean;
  isJudge: boolean;
  isBlacklisted: boolean;
  blacklistReason: string;
  judgeSession: JudgeSessionRecord | null;
  memberSession: MemberSessionRecord | null;
  memberGateMeta: MemberGateMetaRecord;
  hasMemberAccess: boolean;
  memberGateReady: boolean;
  authReady: boolean;
  authBusy: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<User | null>;
  signOutUser: () => Promise<void>;

  identity: TraineeIdentity | null;
  claimedNameKey: string | null;
  spiritBond: SpiritBondState | null;
  powerProfile: PowerProfile | null;
  dragonState: DragonState;
  vocalSummary: VocalSummary | null;
  myApplication: AuditionApplicationRecord | null;
  syncStatus: CloudSyncStatus;

  updateIdentity: (next: TraineeIdentity, syncClaim?: boolean) => Promise<TraineeIdentity>;
  resetLocalIdentity: () => void;
  setClaimedNameKey: (key: string | null) => void;
  updateSpiritBond: (next: SpiritBondState) => void;
  updatePowerProfile: (next: PowerProfile) => void;
  updateDragonState: (next: DragonState) => void;
  updateVocalSummary: (next: VocalSummary) => void;
  setMyApplication: (next: AuditionApplicationRecord | null) => void;
  setJudgeSession: (next: JudgeSessionRecord | null) => void;
  refreshJudgeSession: () => Promise<JudgeSessionRecord | null>;
  setMemberSession: (next: MemberSessionRecord | null) => void;
  refreshMemberSession: () => Promise<MemberSessionRecord | null>;
  refreshMyApplication: () => Promise<void>;
  refreshCloudProfile: () => Promise<void>;
}

const FirebaseSessionContext = createContext<FirebaseSessionContextValue | null>(null);

export function FirebaseProvider({ children }: { children: ReactNode }) {
  const {
    user,
    authReady,
    authBusy,
    authError,
    clearAuthError,
    signInWithGoogle,
    signOutUser,
  } = useFirebaseAuth();

  const [identity, setIdentity] = useState<TraineeIdentity | null>(() => loadTraineeIdentity());
  const [claimedNameKey, setClaimedNameKey] = useState<string | null>(null);
  const [spiritBond, setSpiritBond] = useState<SpiritBondState | null>(() => loadSpiritBond());
  const [powerProfile, setPowerProfile] = useState<PowerProfile | null>(() => loadPowerProfile());
  const [dragonState, setDragonState] = useState<DragonState>(() => loadDragonState());
  const [vocalSummary, setVocalSummary] = useState<VocalSummary | null>(() =>
    loadLocalVocalSummary()
  );
  const [myApplication, setMyApplication] = useState<AuditionApplicationRecord | null>(null);
  const [secondaryAdmin, setSecondaryAdmin] = useState(false);
  const [isBlacklisted, setIsBlacklisted] = useState(false);
  const [blacklistReason, setBlacklistReason] = useState('');
  const [judgeSession, setJudgeSession] = useState<JudgeSessionRecord | null>(null);
  const [memberGateMeta, setMemberGateMeta] = useState<MemberGateMetaRecord>({
    isEnabled: false,
    codeVersion: 1,
    configured: false,
    updatedAtMs: 0,
  });
  const [memberSession, setMemberSession] = useState<MemberSessionRecord | null>(null);
  const [memberGateReady, setMemberGateReady] = useState(false);
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('idle');

  const isPrimaryAdmin = isPrimaryAdminUser(user);
  const isAdmin = isPrimaryAdmin || secondaryAdmin;
  const isJudge = Boolean(judgeSession?.isActive);
  const hasMemberAccess =
    isAdmin ||
    (Boolean(user) &&
      Boolean(memberSession?.isActive) &&
      memberGateMeta.configured &&
      memberGateMeta.isEnabled &&
      memberSession?.codeVersion === memberGateMeta.codeVersion);

  const lastSyncedDragonSigRef = useRef<string>(
    `${dragonState.name}|${dragonState.variant}|${dragonState.level}`
  );
  const hydratedUidRef = useRef<string | null>(null);

  const hydrateFromCloud = useCallback(async (activeUser: User) => {
    setSyncStatus('syncing');
    setMemberGateReady(false);
    try {
      const cloud = await fetchFullCloudProfile(activeUser.uid);
      const localIdentity = loadTraineeIdentity();
      const localSpirit = loadSpiritBond();
      const localPower = loadPowerProfile();
      const localDragon = loadDragonState();
      const localVocal = loadLocalVocalSummary();

      const patchToCloud: CloudProfilePatch = {};

      // 1. Identity & 1-of-1 Name Key
      if (cloud?.activeNameKey && cloud.callName) {
        const hydratedIdentity = cloudProfileToIdentity(cloud);
        if (hydratedIdentity) {
          saveTraineeIdentity(hydratedIdentity);
          setIdentity(hydratedIdentity);
          setClaimedNameKey(cloud.activeNameKey);
        }
      } else if (localIdentity) {
        try {
          const claimed = await claimIdentityInGlobalChronicle(activeUser, localIdentity, true);
          saveTraineeIdentity(claimed);
          setIdentity(claimed);
          setClaimedNameKey(claimed.nameKey);
        } catch {
          setClaimedNameKey(null);
        }
      } else {
        setClaimedNameKey(null);
      }

      // 2. Spirit Bond
      if (cloud?.spiritId && MYTH_SPIRITS[cloud.spiritId]) {
        const cloudLvl = cloud.spiritBondLevel ?? 1;
        const nextBond: SpiritBondState =
          localSpirit && localSpirit.spiritId === cloud.spiritId
            ? {
                ...localSpirit,
                bondLevel: Math.max(localSpirit.bondLevel, cloudLvl),
              }
            : {
                spiritId: cloud.spiritId,
                bondXp: 15,
                bondLevel: cloudLvl,
                mood: 'Tersinkron Cloud',
                offeringsCount: 0,
                discoveredAt: new Date().toISOString(),
              };
        saveSpiritBond(nextBond);
        setSpiritBond(nextBond);
        if (localSpirit && localSpirit.spiritId === cloud.spiritId && localSpirit.bondLevel > cloudLvl) {
          patchToCloud.spiritBondLevel = localSpirit.bondLevel;
        }
      } else if (localSpirit) {
        patchToCloud.spiritId = localSpirit.spiritId;
        patchToCloud.spiritBondLevel = localSpirit.bondLevel;
      }

      // 3. Power Profile
      if (cloud?.powerId && POWER_PROFILES[cloud.powerId]) {
        const cloudPower = POWER_PROFILES[cloud.powerId];
        savePowerProfile(cloudPower.id);
        setPowerProfile(cloudPower);
      } else if (localPower) {
        patchToCloud.powerId = localPower.id;
      }

      // 4. Dragon Guardian
      if (cloud?.dragonName || cloud?.dragonVariant || cloud?.dragonLevel) {
        const cloudLevel = cloud.dragonLevel ?? 1;
        const mergedDragon: DragonState = {
          ...localDragon,
          name:
            localDragon.name !== DEFAULT_DRAGON_STATE.name &&
            localDragon.level > cloudLevel
              ? localDragon.name
              : cloud.dragonName || localDragon.name,
          variant: cloud.dragonVariant ?? localDragon.variant,
          level: Math.max(localDragon.level, cloudLevel),
        };
        saveDragonState(mergedDragon);
        setDragonState(mergedDragon);
        lastSyncedDragonSigRef.current = `${mergedDragon.name}|${mergedDragon.variant}|${mergedDragon.level}`;
      } else if (
        localDragon.name !== DEFAULT_DRAGON_STATE.name ||
        localDragon.variant !== DEFAULT_DRAGON_STATE.variant ||
        localDragon.level > 1
      ) {
        patchToCloud.dragonName = localDragon.name;
        patchToCloud.dragonVariant = localDragon.variant;
        patchToCloud.dragonLevel = localDragon.level;
      }

      // 5. Vocal Resonance Summary
      if (cloud?.vocalArchetype && cloud.recommendedRole) {
        const hydratedVocal: VocalSummary = {
          vocalArchetype: cloud.vocalArchetype,
          recommendedRole: cloud.recommendedRole,
        };
        saveLocalVocalSummary(hydratedVocal);
        setVocalSummary(hydratedVocal);
      } else if (localVocal) {
        patchToCloud.vocalArchetype = localVocal.vocalArchetype;
        patchToCloud.recommendedRole = localVocal.recommendedRole;
      }

      if (Object.keys(patchToCloud).length > 0) {
        await syncCloudProfilePatch(activeUser, patchToCloud);
      }

      // 6. Audition Application Status
      try {
        const appRecord = await fetchMyAuditionApplication(activeUser.uid);
        setMyApplication(appRecord);
      } catch {
        setMyApplication(null);
      }

      // 7. Check Secondary Admin Role
      if (!isPrimaryAdminUser(activeUser)) {
        const allowed = await checkIsSecondaryAdmin(activeUser);
        setSecondaryAdmin(allowed);
      } else {
        setSecondaryAdmin(false);
      }

      // 8. Check Active Mode Judges Session
      try {
        const activeJudge = await fetchMyJudgeSession(activeUser.uid);
        setJudgeSession(activeJudge);
      } catch {
        setJudgeSession(null);
      }

      // 9. Check Member Access Code Gate & Session
      try {
        const gateMeta = await fetchPublicMemberGateMeta();
        setMemberGateMeta(gateMeta);
        const activeMember = await fetchMyMemberSession(activeUser.uid, gateMeta);
        setMemberSession(activeMember);
      } catch {
        setMemberSession(null);
      } finally {
        setMemberGateReady(true);
      }

      // 10. Check User Blacklist Status
      try {
        const blk = await checkIsUserBlacklisted(activeUser.uid, activeUser.email);
        if (blk && !isPrimaryAdminUser(activeUser)) {
          setIsBlacklisted(true);
          setBlacklistReason(blk.reason);
        } else {
          setIsBlacklisted(false);
          setBlacklistReason('');
        }
      } catch {
        setIsBlacklisted(false);
        setBlacklistReason('');
      }

      setSyncStatus('synced');
    } catch {
      setMemberGateReady(true);
      setSyncStatus('error');
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      hydratedUidRef.current = null;
      setClaimedNameKey(null);
      setMyApplication(null);
      setSecondaryAdmin(false);
      setIsBlacklisted(false);
      setBlacklistReason('');
      setJudgeSession(null);
      setMemberSession(null);
      setSyncStatus('idle');
      void fetchPublicMemberGateMeta()
        .then((meta) => {
          setMemberGateMeta(meta);
        })
        .catch(() => {})
        .finally(() => {
          setMemberGateReady(true);
        });
      return;
    }
    if (hydratedUidRef.current === user.uid) return;
    hydratedUidRef.current = user.uid;
    void hydrateFromCloud(user);
  }, [authReady, user, hydrateFromCloud]);

  const refreshMyApplication = useCallback(async () => {
    if (!user) return;
    try {
      const appRecord = await fetchMyAuditionApplication(user.uid);
      setMyApplication(appRecord);
    } catch {
      // Ignore transient error
    }
  }, [user]);

  const refreshJudgeSession = useCallback(async (): Promise<JudgeSessionRecord | null> => {
    if (!user) {
      setJudgeSession(null);
      return null;
    }
    try {
      const next = await fetchMyJudgeSession(user.uid);
      setJudgeSession(next);
      return next;
    } catch {
      setJudgeSession(null);
      return null;
    }
  }, [user]);

  const refreshMemberSession = useCallback(async (): Promise<MemberSessionRecord | null> => {
    try {
      const meta = await fetchPublicMemberGateMeta();
      setMemberGateMeta(meta);
      if (!user) {
        setMemberSession(null);
        return null;
      }
      const next = await fetchMyMemberSession(user.uid, meta);
      setMemberSession(next);
      return next;
    } catch {
      setMemberSession(null);
      return null;
    } finally {
      setMemberGateReady(true);
    }
  }, [user]);

  const refreshCloudProfile = useCallback(async () => {
    if (!user) return;
    await hydrateFromCloud(user);
  }, [user, hydrateFromCloud]);

  const updateIdentity = useCallback(
    async (next: TraineeIdentity, syncClaim = true): Promise<TraineeIdentity> => {
      saveTraineeIdentity(next);
      setIdentity(next);
      if (user && syncClaim) {
        try {
          const claimed = await claimIdentityInGlobalChronicle(user, next, true);
          saveTraineeIdentity(claimed);
          setIdentity(claimed);
          setClaimedNameKey(claimed.nameKey);
          setSyncStatus('synced');
          return claimed;
        } catch {
          setSyncStatus('error');
        }
      }
      return next;
    },
    [user]
  );

  const resetLocalIdentity = useCallback(() => {
    clearTraineeIdentity();
    setIdentity(null);
  }, []);

  const updateSpiritBond = useCallback(
    (next: SpiritBondState) => {
      saveSpiritBond(next);
      setSpiritBond(next);
      if (user) {
        void syncCloudProfilePatch(user, {
          spiritId: next.spiritId,
          spiritBondLevel: next.bondLevel,
        }).catch(() => {});
      }
    },
    [user]
  );

  const updatePowerProfile = useCallback(
    (next: PowerProfile) => {
      savePowerProfile(next.id);
      setPowerProfile(next);
      if (user) {
        void syncCloudProfilePatch(user, {
          powerId: next.id,
        }).catch(() => {});
      }
    },
    [user]
  );

  const updateDragonState = useCallback(
    (next: DragonState) => {
      saveDragonState(next);
      setDragonState(next);
      const sig = `${next.name}|${next.variant}|${next.level}`;
      if (user && sig !== lastSyncedDragonSigRef.current) {
        lastSyncedDragonSigRef.current = sig;
        void syncCloudProfilePatch(user, {
          dragonName: next.name,
          dragonVariant: next.variant,
          dragonLevel: next.level,
        }).catch(() => {});
      }
    },
    [user]
  );

  const updateVocalSummary = useCallback(
    (next: VocalSummary) => {
      saveLocalVocalSummary(next);
      setVocalSummary(next);
      if (user) {
        void syncCloudProfilePatch(user, {
          vocalArchetype: next.vocalArchetype,
          recommendedRole: next.recommendedRole,
        }).catch(() => {});
      }
    },
    [user]
  );

  return (
    <FirebaseSessionContext.Provider
      value={{
        user,
        isAdmin,
        isPrimaryAdmin,
        isJudge,
        isBlacklisted,
        blacklistReason,
        judgeSession,
        memberSession,
        memberGateMeta,
        hasMemberAccess,
        memberGateReady,
        authReady,
        authBusy,
        authError,
        clearAuthError,
        signInWithGoogle,
        signOutUser,
        identity,
        claimedNameKey,
        spiritBond,
        powerProfile,
        dragonState,
        vocalSummary,
        myApplication,
        syncStatus,
        updateIdentity,
        resetLocalIdentity,
        setClaimedNameKey,
        updateSpiritBond,
        updatePowerProfile,
        updateDragonState,
        updateVocalSummary,
        setMyApplication,
        setJudgeSession,
        refreshJudgeSession,
        setMemberSession,
        refreshMemberSession,
        refreshMyApplication,
        refreshCloudProfile,
      }}
    >
      {children}
    </FirebaseSessionContext.Provider>
  );
}

export function useFirebaseSession(): FirebaseSessionContextValue {
  const ctx = useContext(FirebaseSessionContext);
  if (!ctx) {
    throw new Error('useFirebaseSession must be used within a FirebaseProvider');
  }
  return ctx;
}
