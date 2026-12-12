import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { toFantasyNameKey } from '../data/fantasyOnomastics';
import {
  DOMINION_MAP_REGIONS,
  findNearestLandmark,
  generateTraineeIdentity,
  loadLocalClaimedNameKeys,
  projectToGeoCoords,
  rememberClaimedNameKey,
  resolveDominionFromAnswers,
  saveTraineeIdentity,
  type DominionSlug,
  type TraineeIdentity,
} from '../data/magicalAppData';
import type { DragonState, SpiritId } from '../data/magicalGamesData';
import { db, handleFirestoreError, OperationType } from './firebaseClient';

export const ADMIN_EMAIL = 'ekagantengarya@gmail.com';

export function isPrimaryAdminUser(user: User | null): boolean {
  return Boolean(
    user &&
      user.emailVerified &&
      user.email &&
      user.email.trim().toLowerCase() === ADMIN_EMAIL
  );
}

export function isAdminUser(user: User | null): boolean {
  return isPrimaryAdminUser(user);
}

export type MemberRole = 'audition' | 'trainee' | 'idol' | 'staff' | 'petinggi';
export type MemberStatus = 'audition' | 'active' | 'inactive';
export type AuditionStatus = 'pending' | 'reviewing' | 'accepted' | 'rejected' | 'inactive';
export type AuditionPathway = 'trainee' | 'staff';
export type ApplicantTrack = 'trainee' | 'staff' | 'editor';

export interface PublicChronicleEntry {
  nameKey: string;
  callName: string;
  givenName: string;
  houseName: string;
  nameMeaning: string;
  citizenCode: string;
  dominionSlug: DominionSlug;
  dominionName: string;
  identityTitle: string;
  resonanceElement: string;
  sectorCode: string;
  memberRole: MemberRole;
  memberStatus: MemberStatus;
  ownerId: string;
  isPublicChronicle: boolean;
  createdAtMs: number;
}

export interface RvnVocalTakeRecord {
  id: string;
  ownerId: string;
  takeLabel: string;
  vocalArchetype: string;
  recommendedRole: string;
  dominionAffinity: DominionSlug;
  medianPitchHz: number;
  stabilityScore: number;
  durationSec: number;
  createdAtMs: number;
}

export interface AuditionApplicationRecord {
  ownerId: string;
  applicantEmail: string;
  pathway: AuditionPathway;
  applicantTrack: ApplicantTrack;
  divisionChoice: string;
  bandlabRoomUrl: string;
  realName: string;
  birthLine: string;
  contactHandle: string;
  faceClaim: string;
  experienceNote: string;
  vocalSampleNote: string;
  socialFollowVerified: boolean;
  followerAccounts: string;
  attachedNameKey: string;
  attachedCallName: string;
  attachedDominion: string;
  vocalRoleSnapshot: string;
  hasSubmittedSample: boolean;
  status: AuditionStatus;
  assignedRole: MemberRole;
  adminNote: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export type AnnouncementCategory = 'audition' | 'schedule' | 'lore' | 'urgent';

export interface AnnouncementRecord {
  id: string;
  ownerId: string;
  title: string;
  body: string;
  category: AnnouncementCategory;
  authorLabel: string;
  imageUrl: string;
  actionLabel: string;
  actionUrl: string;
  isPinned: boolean;
  isPublished: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface AdminUserRecord {
  email: string;
  label: string;
  addedBy: string;
  createdAtMs: number;
}

export interface RecruitmentSettingsRecord {
  baseGroupUrl: string;
  staffGroupUrl: string;
  groupLabel: string;
  groupNote: string;
  updatedBy: string;
  updatedAtMs: number;
}

export interface CloudProfileData {
  ownerId: string;
  activeNameKey?: string;
  callName?: string;
  givenName?: string;
  houseName?: string;
  nameMeaning?: string;
  citizenCode?: string;
  dominionSlug?: DominionSlug;
  dominionName?: string;
  dominionEpithet?: string;
  identityTitle?: string;
  resonanceElement?: string;
  sectorCode?: string;
  latString?: string;
  lonString?: string;
  coordX?: number;
  coordY?: number;
  nearestLandmark?: string;
  landmarkDistance?: string;
  spiritId?: SpiritId;
  spiritBondLevel?: number;
  powerId?: string;
  dragonName?: string;
  dragonVariant?: DragonState['variant'];
  dragonLevel?: number;
  vocalArchetype?: string;
  recommendedRole?: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export type CloudProfilePatch = Partial<
  Omit<CloudProfileData, 'ownerId' | 'createdAtMs' | 'updatedAtMs'>
>;

const VALID_DOMINIONS = new Set<DominionSlug>([
  'vareth',
  'eldraeth',
  'nythera',
  'the-hollow',
  'abyssara',
]);

const VALID_SPIRITS = new Set<SpiritId>([
  'fenrir',
  'phoenix',
  'qilin',
  'kitsune',
  'griffin',
  'leviathan',
]);

const VALID_POWERS = new Set<string>([
  'fire',
  'shadow',
  'frost',
  'storm',
  'chrono',
  'obsidian',
]);

const VALID_DRAGON_VARIANTS = new Set<DragonState['variant']>([
  'emerald',
  'silver',
  'crimson',
]);

const VALID_MEMBER_ROLES = new Set<MemberRole>([
  'audition',
  'trainee',
  'idol',
  'staff',
  'petinggi',
]);

const VALID_MEMBER_STATUSES = new Set<MemberStatus>([
  'audition',
  'active',
  'inactive',
]);

const VALID_APP_STATUSES = new Set<AuditionStatus>([
  'pending',
  'reviewing',
  'accepted',
  'rejected',
  'inactive',
]);

function timestampToMs(ts: unknown): number {
  if (ts && typeof (ts as Timestamp).toMillis === 'function') {
    return (ts as Timestamp).toMillis();
  }
  return Date.now();
}

function clampStr(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

function parseChronicleDoc(id: string, data: Record<string, unknown>): PublicChronicleEntry {
  const rawRole = String(data.memberRole || 'audition') as MemberRole;
  const rawStatus = String(data.memberStatus || 'audition') as MemberStatus;
  return {
    nameKey: String(data.nameKey || id),
    callName: String(data.callName || ''),
    givenName: String(data.givenName || ''),
    houseName: String(data.houseName || ''),
    nameMeaning: String(data.nameMeaning || ''),
    citizenCode: String(data.citizenCode || ''),
    dominionSlug: VALID_DOMINIONS.has(data.dominionSlug as DominionSlug)
      ? (data.dominionSlug as DominionSlug)
      : 'vareth',
    dominionName: String(data.dominionName || ''),
    identityTitle: String(data.identityTitle || ''),
    resonanceElement: String(data.resonanceElement || ''),
    sectorCode: String(data.sectorCode || ''),
    memberRole: VALID_MEMBER_ROLES.has(rawRole) ? rawRole : 'audition',
    memberStatus: VALID_MEMBER_STATUSES.has(rawStatus) ? rawStatus : 'audition',
    ownerId: String(data.ownerId || ''),
    isPublicChronicle: Boolean(data.isPublicChronicle),
    createdAtMs: timestampToMs(data.createdAt),
  };
}

function parseApplicationDoc(id: string, data: Record<string, unknown>): AuditionApplicationRecord {
  const rawStatus = String(data.status || 'pending') as AuditionStatus;
  const rawRole = String(data.assignedRole || 'audition') as MemberRole;
  const rawPathway: AuditionPathway = data.pathway === 'staff' ? 'staff' : 'trainee';
  const rawTrackStr = String(data.applicantTrack || '');
  const rawTrack: ApplicantTrack =
    rawTrackStr === 'trainee' || rawTrackStr === 'staff' || rawTrackStr === 'editor'
      ? rawTrackStr
      : rawPathway === 'staff'
      ? 'staff'
      : 'trainee';
  return {
    ownerId: String(data.ownerId || id),
    applicantEmail: String(data.applicantEmail || ''),
    pathway: rawPathway,
    applicantTrack: rawTrack,
    divisionChoice: String(data.divisionChoice || ''),
    bandlabRoomUrl: String(data.bandlabRoomUrl || ''),
    realName: String(data.realName || ''),
    birthLine: String(data.birthLine || ''),
    contactHandle: String(data.contactHandle || ''),
    faceClaim: String(data.faceClaim || ''),
    experienceNote: String(data.experienceNote || ''),
    vocalSampleNote: String(data.vocalSampleNote || ''),
    socialFollowVerified: Boolean(data.socialFollowVerified),
    followerAccounts: String(data.followerAccounts || ''),
    attachedNameKey: String(data.attachedNameKey || ''),
    attachedCallName: String(data.attachedCallName || ''),
    attachedDominion: String(data.attachedDominion || ''),
    vocalRoleSnapshot: String(data.vocalRoleSnapshot || ''),
    hasSubmittedSample:
      typeof data.hasSubmittedSample === 'boolean'
        ? data.hasSubmittedSample
        : Boolean(
            (data.vocalSampleNote && String(data.vocalSampleNote).trim().length >= 3) ||
              (data.bandlabRoomUrl && String(data.bandlabRoomUrl).trim().length >= 8)
          ),
    status: VALID_APP_STATUSES.has(rawStatus) ? rawStatus : 'pending',
    assignedRole: VALID_MEMBER_ROLES.has(rawRole) ? rawRole : 'audition',
    adminNote: String(data.adminNote || ''),
    createdAtMs: timestampToMs(data.createdAt),
    updatedAtMs: timestampToMs(data.updatedAt),
  };
}

function sanitizeProfilePatch(patch: CloudProfilePatch): Record<string, unknown> {
  const out: Record<string, unknown> = {};

  if (patch.activeNameKey !== undefined) {
    const clean = patch.activeNameKey.trim().toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 64);
    out.activeNameKey = clean;
  }
  if (patch.callName !== undefined) out.callName = clampStr(patch.callName, 64);
  if (patch.givenName !== undefined) out.givenName = clampStr(patch.givenName, 32);
  if (patch.houseName !== undefined) out.houseName = clampStr(patch.houseName, 32);
  if (patch.nameMeaning !== undefined) out.nameMeaning = clampStr(patch.nameMeaning, 180);
  if (patch.citizenCode !== undefined) out.citizenCode = clampStr(patch.citizenCode, 24);
  if (patch.dominionSlug !== undefined && VALID_DOMINIONS.has(patch.dominionSlug)) {
    out.dominionSlug = patch.dominionSlug;
  }
  if (patch.dominionName !== undefined) out.dominionName = clampStr(patch.dominionName, 32);
  if (patch.dominionEpithet !== undefined) out.dominionEpithet = clampStr(patch.dominionEpithet, 48);
  if (patch.identityTitle !== undefined) out.identityTitle = clampStr(patch.identityTitle, 64);
  if (patch.resonanceElement !== undefined) out.resonanceElement = clampStr(patch.resonanceElement, 64);
  if (patch.sectorCode !== undefined) out.sectorCode = clampStr(patch.sectorCode, 24);
  if (patch.latString !== undefined) out.latString = clampStr(patch.latString, 24);
  if (patch.lonString !== undefined) out.lonString = clampStr(patch.lonString, 24);
  if (typeof patch.coordX === 'number' && Number.isFinite(patch.coordX)) {
    out.coordX = Math.max(0, Math.min(1000, Math.round(patch.coordX)));
  }
  if (typeof patch.coordY === 'number' && Number.isFinite(patch.coordY)) {
    out.coordY = Math.max(0, Math.min(640, Math.round(patch.coordY)));
  }
  if (patch.nearestLandmark !== undefined) out.nearestLandmark = clampStr(patch.nearestLandmark, 64);
  if (patch.landmarkDistance !== undefined) out.landmarkDistance = clampStr(patch.landmarkDistance, 24);

  if (patch.spiritId !== undefined && VALID_SPIRITS.has(patch.spiritId)) {
    out.spiritId = patch.spiritId;
  }
  if (typeof patch.spiritBondLevel === 'number' && Number.isFinite(patch.spiritBondLevel)) {
    out.spiritBondLevel = Math.max(1, Math.min(999, Math.round(patch.spiritBondLevel)));
  }
  if (patch.powerId !== undefined && VALID_POWERS.has(patch.powerId)) {
    out.powerId = patch.powerId;
  }
  if (patch.dragonName !== undefined) {
    const cleanDragon = clampStr(patch.dragonName, 24);
    if (cleanDragon) out.dragonName = cleanDragon;
  }
  if (patch.dragonVariant !== undefined && VALID_DRAGON_VARIANTS.has(patch.dragonVariant)) {
    out.dragonVariant = patch.dragonVariant;
  }
  if (typeof patch.dragonLevel === 'number' && Number.isFinite(patch.dragonLevel)) {
    out.dragonLevel = Math.max(1, Math.min(999, Math.round(patch.dragonLevel)));
  }
  if (patch.vocalArchetype !== undefined) out.vocalArchetype = clampStr(patch.vocalArchetype, 64);
  if (patch.recommendedRole !== undefined) out.recommendedRole = clampStr(patch.recommendedRole, 48);

  return out;
}

export function cloudProfileToIdentity(cloud: CloudProfileData): TraineeIdentity | null {
  if (!cloud.activeNameKey || !cloud.callName || !cloud.dominionSlug) return null;
  if (!VALID_DOMINIONS.has(cloud.dominionSlug)) return null;

  const region = DOMINION_MAP_REGIONS[cloud.dominionSlug];
  const coordX =
    typeof cloud.coordX === 'number' ? cloud.coordX : region.center.x;
  const coordY =
    typeof cloud.coordY === 'number' ? cloud.coordY : region.center.y;
  const projected = projectToGeoCoords(coordX, coordY);
  const nearest = findNearestLandmark(cloud.dominionSlug, coordX, coordY);
  const parts = cloud.callName.trim().split(/\s+/);

  return {
    id: cloud.activeNameKey,
    citizenCode: cloud.citizenCode || `DRV-${region.code}-1001`,
    nameKey: cloud.activeNameKey,
    callName: cloud.callName,
    givenName: cloud.givenName || parts[0] || cloud.callName,
    houseName: cloud.houseName || parts.slice(1).join(' ') || 'Draeven',
    nameMeaning:
      cloud.nameMeaning ||
      `Pewaris identitas unik di wilayah ${region.name}, dimensi DRAEVEN.`,
    identityTitle: cloud.identityTitle || 'Warga Terdaftar DRAEVEN',
    resonanceElement: cloud.resonanceElement || 'Emerald Resonance',
    dominionSlug: cloud.dominionSlug,
    dominionName: cloud.dominionName || region.name,
    dominionEpithet: cloud.dominionEpithet || region.epithet,
    coordX,
    coordY,
    latString: cloud.latString || projected.latString,
    lonString: cloud.lonString || projected.lonString,
    sectorCode: cloud.sectorCode || projected.sectorCode,
    nearestLandmark: cloud.nearestLandmark || nearest.name,
    landmarkDistance: cloud.landmarkDistance || nearest.distance,
    createdAt: cloud.createdAtMs
      ? new Date(cloud.createdAtMs).toISOString()
      : new Date().toISOString(),
  };
}

export async function fetchFullCloudProfile(uid: string): Promise<CloudProfileData | null> {
  const path = `traineeProfiles/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'traineeProfiles', uid));
    if (!snap.exists()) return null;
    const data = snap.data();

    return {
      ownerId: String(data.ownerId || uid),
      activeNameKey: typeof data.activeNameKey === 'string' && data.activeNameKey ? data.activeNameKey : undefined,
      callName: typeof data.callName === 'string' && data.callName ? data.callName : undefined,
      givenName: typeof data.givenName === 'string' && data.givenName ? data.givenName : undefined,
      houseName: typeof data.houseName === 'string' && data.houseName ? data.houseName : undefined,
      nameMeaning: typeof data.nameMeaning === 'string' && data.nameMeaning ? data.nameMeaning : undefined,
      citizenCode: typeof data.citizenCode === 'string' && data.citizenCode ? data.citizenCode : undefined,
      dominionSlug: VALID_DOMINIONS.has(data.dominionSlug) ? (data.dominionSlug as DominionSlug) : undefined,
      dominionName: typeof data.dominionName === 'string' && data.dominionName ? data.dominionName : undefined,
      dominionEpithet: typeof data.dominionEpithet === 'string' && data.dominionEpithet ? data.dominionEpithet : undefined,
      identityTitle: typeof data.identityTitle === 'string' && data.identityTitle ? data.identityTitle : undefined,
      resonanceElement: typeof data.resonanceElement === 'string' && data.resonanceElement ? data.resonanceElement : undefined,
      sectorCode: typeof data.sectorCode === 'string' && data.sectorCode ? data.sectorCode : undefined,
      latString: typeof data.latString === 'string' && data.latString ? data.latString : undefined,
      lonString: typeof data.lonString === 'string' && data.lonString ? data.lonString : undefined,
      coordX: typeof data.coordX === 'number' ? data.coordX : undefined,
      coordY: typeof data.coordY === 'number' ? data.coordY : undefined,
      nearestLandmark: typeof data.nearestLandmark === 'string' && data.nearestLandmark ? data.nearestLandmark : undefined,
      landmarkDistance: typeof data.landmarkDistance === 'string' && data.landmarkDistance ? data.landmarkDistance : undefined,
      spiritId: VALID_SPIRITS.has(data.spiritId) ? (data.spiritId as SpiritId) : undefined,
      spiritBondLevel: typeof data.spiritBondLevel === 'number' ? data.spiritBondLevel : undefined,
      powerId: typeof data.powerId === 'string' && VALID_POWERS.has(data.powerId) ? data.powerId : undefined,
      dragonName: typeof data.dragonName === 'string' && data.dragonName ? data.dragonName : undefined,
      dragonVariant: VALID_DRAGON_VARIANTS.has(data.dragonVariant) ? (data.dragonVariant as DragonState['variant']) : undefined,
      dragonLevel: typeof data.dragonLevel === 'number' ? data.dragonLevel : undefined,
      vocalArchetype: typeof data.vocalArchetype === 'string' && data.vocalArchetype ? data.vocalArchetype : undefined,
      recommendedRole: typeof data.recommendedRole === 'string' && data.recommendedRole ? data.recommendedRole : undefined,
      createdAtMs: data.createdAt ? timestampToMs(data.createdAt) : undefined,
      updatedAtMs: data.updatedAt ? timestampToMs(data.updatedAt) : undefined,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function syncCloudProfilePatch(
  user: User,
  patch: CloudProfilePatch
): Promise<void> {
  const sanitized = sanitizeProfilePatch(patch);
  if (Object.keys(sanitized).length === 0) return;

  const path = `traineeProfiles/${user.uid}`;
  const profileRef = doc(db, 'traineeProfiles', user.uid);

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(profileRef);
      if (snap.exists()) {
        tx.update(profileRef, {
          ...sanitized,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(profileRef, {
          ownerId: user.uid,
          ...sanitized,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function generateGloballyUniqueIdentity(
  answers: Record<string, DominionSlug>,
  preferredDominion?: DominionSlug
): Promise<TraineeIdentity> {
  const targetDominion = preferredDominion ?? resolveDominionFromAnswers(answers);
  const taken = new Set<string>(loadLocalClaimedNameKeys());

  for (let attempt = 0; attempt < 18; attempt++) {
    const candidate = generateTraineeIdentity(answers, taken, targetDominion);
    const ref = doc(db, 'fantasyRegistry', candidate.nameKey);
    try {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        saveTraineeIdentity(candidate);
        return candidate;
      }
      taken.add(candidate.nameKey);
      rememberClaimedNameKey(candidate.nameKey);
    } catch {
      saveTraineeIdentity(candidate);
      return candidate;
    }
  }

  const finalFallback = generateTraineeIdentity(answers, taken, targetDominion);
  saveTraineeIdentity(finalFallback);
  return finalFallback;
}

export async function fetchPublicChronicle(maxItems = 60): Promise<PublicChronicleEntry[]> {
  const path = 'fantasyRegistry';
  try {
    const q = query(
      collection(db, path),
      where('isPublicChronicle', '==', true),
      limit(Math.min(80, Math.max(1, maxItems)))
    );
    const snap = await getDocs(q);
    const rows: PublicChronicleEntry[] = snap.docs
      .map((d) => parseChronicleDoc(d.id, d.data() as Record<string, unknown>))
      .filter((row) => row.memberStatus !== 'inactive');

    rows.forEach((r) => rememberClaimedNameKey(r.nameKey));
    rows.sort((a, b) => b.createdAtMs - a.createdAtMs);
    return rows;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllChronicleForAdmin(maxItems = 80): Promise<PublicChronicleEntry[]> {
  const path = 'fantasyRegistry';
  try {
    const q = query(collection(db, path), limit(Math.min(80, Math.max(1, maxItems))));
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) =>
      parseChronicleDoc(d.id, d.data() as Record<string, unknown>)
    );
    rows.forEach((r) => rememberClaimedNameKey(r.nameKey));
    rows.sort((a, b) => b.createdAtMs - a.createdAtMs);
    return rows;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateChronicleMemberRoleAndStatus(
  nameKey: string,
  memberRole: MemberRole,
  memberStatus: MemberStatus,
  isPublicChronicle: boolean
): Promise<void> {
  const path = `fantasyRegistry/${nameKey}`;
  try {
    await updateDoc(doc(db, 'fantasyRegistry', nameKey), {
      memberRole,
      memberStatus,
      isPublicChronicle,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function checkFantasyNameAvailability(rawName: string): Promise<{
  nameKey: string;
  valid: boolean;
  available: boolean;
  claimedEntry: PublicChronicleEntry | null;
}> {
  const nameKey = toFantasyNameKey(rawName);
  if (!/^[a-z0-9-]{4,64}$/.test(nameKey)) {
    return { nameKey, valid: false, available: false, claimedEntry: null };
  }
  const path = `fantasyRegistry/${nameKey}`;
  try {
    const snap = await getDoc(doc(db, 'fantasyRegistry', nameKey));
    if (!snap.exists()) {
      return { nameKey, valid: true, available: true, claimedEntry: null };
    }
    const data = snap.data() as Record<string, unknown>;
    rememberClaimedNameKey(nameKey);
    return {
      nameKey,
      valid: true,
      available: false,
      claimedEntry: parseChronicleDoc(nameKey, data),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchUserClaimedNameKey(uid: string): Promise<string | null> {
  const path = `traineeProfiles/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'traineeProfiles', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return typeof data.activeNameKey === 'string' && data.activeNameKey
      ? data.activeNameKey
      : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function claimIdentityInGlobalChronicle(
  user: User,
  identity: TraineeIdentity,
  isPublicChronicle = true
): Promise<TraineeIdentity> {
  let workingIdentity = { ...identity };
  const taken = new Set<string>(loadLocalClaimedNameKeys());

  for (let retry = 0; retry < 8; retry++) {
    const cleanKey = toFantasyNameKey(workingIdentity.nameKey || workingIdentity.callName);
    workingIdentity.nameKey = cleanKey;

    const regRef = doc(db, 'fantasyRegistry', cleanKey);
    const profileRef = doc(db, 'traineeProfiles', user.uid);
    const path = `fantasyRegistry/${cleanKey}`;

    try {
      let collidedWithOther = false;
      await runTransaction(db, async (tx) => {
        const regSnap = await tx.get(regRef);
        const profileSnap = await tx.get(profileRef);

        if (regSnap.exists()) {
          const existingOwner = String(regSnap.data().ownerId || '');
          if (existingOwner !== user.uid) {
            collidedWithOther = true;
            return;
          }
        }

        if (profileSnap.exists()) {
          const prevKey = String(profileSnap.data().activeNameKey || '');
          if (prevKey && prevKey !== cleanKey) {
            const prevRegRef = doc(db, 'fantasyRegistry', prevKey);
            const prevSnap = await tx.get(prevRegRef);
            if (prevSnap.exists() && prevSnap.data().ownerId === user.uid) {
              tx.delete(prevRegRef);
            }
          }
        }

        const safeCitizenCode = /^DRV-[A-Z]{2}-[0-9]{4}$/.test(workingIdentity.citizenCode)
          ? workingIdentity.citizenCode
          : `DRV-VR-${Math.floor(1000 + Math.random() * 9000)}`;
        const safeSectorCode = /^DR-[0-9]{3}\.[0-9]{3}$/.test(workingIdentity.sectorCode)
          ? workingIdentity.sectorCode
          : 'DR-500.320';

        const registryPayload = {
          nameKey: cleanKey,
          callName: clampStr(workingIdentity.callName, 64),
          givenName: clampStr(workingIdentity.givenName, 32),
          houseName: clampStr(workingIdentity.houseName, 32),
          nameMeaning: clampStr(workingIdentity.nameMeaning, 180),
          citizenCode: safeCitizenCode,
          dominionSlug: workingIdentity.dominionSlug,
          dominionName: clampStr(workingIdentity.dominionName, 32),
          identityTitle: clampStr(workingIdentity.identityTitle, 64),
          resonanceElement: clampStr(workingIdentity.resonanceElement, 64),
          sectorCode: safeSectorCode,
          memberRole: 'audition',
          memberStatus: 'audition',
          ownerId: user.uid,
          isPublicChronicle,
          createdAt: regSnap.exists() ? regSnap.data().createdAt : serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        if (regSnap.exists()) {
          tx.update(regRef, {
            isPublicChronicle,
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.set(regRef, registryPayload);
        }

        const profileIdentityFields = sanitizeProfilePatch({
          activeNameKey: cleanKey,
          callName: workingIdentity.callName,
          givenName: workingIdentity.givenName,
          houseName: workingIdentity.houseName,
          nameMeaning: workingIdentity.nameMeaning,
          citizenCode: safeCitizenCode,
          dominionSlug: workingIdentity.dominionSlug,
          dominionName: workingIdentity.dominionName,
          dominionEpithet: workingIdentity.dominionEpithet,
          identityTitle: workingIdentity.identityTitle,
          resonanceElement: workingIdentity.resonanceElement,
          sectorCode: safeSectorCode,
          latString: workingIdentity.latString,
          lonString: workingIdentity.lonString,
          coordX: workingIdentity.coordX,
          coordY: workingIdentity.coordY,
          nearestLandmark: workingIdentity.nearestLandmark,
          landmarkDistance: workingIdentity.landmarkDistance,
        });

        if (profileSnap.exists()) {
          tx.update(profileRef, {
            ...profileIdentityFields,
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.set(profileRef, {
            ownerId: user.uid,
            ...profileIdentityFields,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      });

      if (!collidedWithOther) {
        saveTraineeIdentity(workingIdentity);
        return workingIdentity;
      }

      taken.add(cleanKey);
      rememberClaimedNameKey(cleanKey);
      workingIdentity = generateTraineeIdentity({}, taken, workingIdentity.dominionSlug);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  return workingIdentity;
}

export async function toggleChronicleVisibility(
  nameKey: string,
  isPublicChronicle: boolean
): Promise<void> {
  const path = `fantasyRegistry/${nameKey}`;
  try {
    await updateDoc(doc(db, 'fantasyRegistry', nameKey), {
      isPublicChronicle,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function releaseChronicleClaim(user: User, nameKey: string): Promise<void> {
  const path = `fantasyRegistry/${nameKey}`;
  try {
    const profileRef = doc(db, 'traineeProfiles', user.uid);
    const snap = await getDoc(profileRef);
    if (snap.exists()) {
      await updateDoc(profileRef, {
        activeNameKey: '',
        callName: '',
        givenName: '',
        houseName: '',
        nameMeaning: '',
        citizenCode: '',
        updatedAt: serverTimestamp(),
      });
    }
    await deleteDoc(doc(db, 'fantasyRegistry', nameKey));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchMyRvnTakes(user: User): Promise<RvnVocalTakeRecord[]> {
  const path = 'rvnAuditionTakes';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', user.uid),
      limit(25)
    );
    const snap = await getDocs(q);
    const rows: RvnVocalTakeRecord[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId || ''),
        takeLabel: String(data.takeLabel || ''),
        vocalArchetype: String(data.vocalArchetype || ''),
        recommendedRole: String(data.recommendedRole || ''),
        dominionAffinity: VALID_DOMINIONS.has(data.dominionAffinity)
          ? (data.dominionAffinity as DominionSlug)
          : 'vareth',
        medianPitchHz: Number(data.medianPitchHz || 0),
        stabilityScore: Number(data.stabilityScore || 0),
        durationSec: Number(data.durationSec || 0),
        createdAtMs: timestampToMs(data.createdAt),
      };
    });
    rows.sort((a, b) => b.createdAtMs - a.createdAtMs);
    return rows;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveRvnVocalTake(
  user: User,
  payload: {
    takeLabel: string;
    vocalArchetype: string;
    recommendedRole: string;
    dominionAffinity: DominionSlug;
    medianPitchHz: number;
    stabilityScore: number;
    durationSec: number;
  }
): Promise<string> {
  const takeId = `take_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
  const path = `rvnAuditionTakes/${takeId}`;
  try {
    await setDoc(doc(db, 'rvnAuditionTakes', takeId), {
      ownerId: user.uid,
      takeLabel: clampStr(payload.takeLabel || 'RVN Take', 64),
      vocalArchetype: clampStr(payload.vocalArchetype, 64),
      recommendedRole: clampStr(payload.recommendedRole, 48),
      dominionAffinity: payload.dominionAffinity,
      medianPitchHz: Math.max(50, Math.min(1200, Math.round(payload.medianPitchHz))),
      stabilityScore: Math.max(0, Math.min(100, Math.round(payload.stabilityScore))),
      durationSec: Math.max(0.5, Math.min(600, Number(payload.durationSec.toFixed(1)))),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return takeId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteRvnVocalTake(takeId: string): Promise<void> {
  const path = `rvnAuditionTakes/${takeId}`;
  try {
    await deleteDoc(doc(db, 'rvnAuditionTakes', takeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// =====================================================================
// IN-WEB AUDITION REGISTRATION, LIVE STATUS & ADMIN SELECTION REVIEW
// =====================================================================

export async function fetchMyAuditionApplication(
  uid: string
): Promise<AuditionApplicationRecord | null> {
  const path = `auditionApplications/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'auditionApplications', uid));
    if (!snap.exists()) return null;
    return parseApplicationDoc(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function submitAuditionApplication(
  user: User,
  payload: {
    pathway: AuditionPathway;
    applicantTrack: ApplicantTrack;
    divisionChoice: string;
    bandlabRoomUrl?: string;
    realName: string;
    birthLine: string;
    contactHandle: string;
    faceClaim?: string;
    experienceNote: string;
    vocalSampleNote?: string;
    hasSubmittedSample?: boolean;
    socialFollowVerified: boolean;
    followerAccounts: string;
    attachedNameKey?: string;
    attachedCallName?: string;
    attachedDominion?: string;
    vocalRoleSnapshot?: string;
  }
): Promise<AuditionApplicationRecord> {
  const path = `auditionApplications/${user.uid}`;
  const appRef = doc(db, 'auditionApplications', user.uid);

  const track: ApplicantTrack =
    payload.applicantTrack === 'staff' || payload.applicantTrack === 'editor'
      ? payload.applicantTrack
      : 'trainee';
  const resolvedPathway: AuditionPathway = track === 'trainee' ? 'trainee' : 'staff';
  const cleanBandlabUrl = sanitizeOptionalHttpsUrl(payload.bandlabRoomUrl);
  const cleanSampleNote = clampStr(payload.vocalSampleNote || '', 240);
  const resolvedHasSample =
    typeof payload.hasSubmittedSample === 'boolean'
      ? payload.hasSubmittedSample
      : cleanSampleNote.length >= 3;

  const sanitizedFields = {
    applicantEmail: clampStr(user.email || 'user@draeven.app', 120),
    pathway: resolvedPathway,
    applicantTrack: track,
    divisionChoice: clampStr(payload.divisionChoice, 80),
    bandlabRoomUrl: track === 'trainee' ? cleanBandlabUrl : '',
    realName: clampStr(payload.realName, 64),
    birthLine: clampStr(payload.birthLine, 16),
    contactHandle: clampStr(payload.contactHandle, 64),
    faceClaim: clampStr(payload.faceClaim || '', 64),
    experienceNote: clampStr(payload.experienceNote, 500),
    vocalSampleNote: cleanSampleNote,
    hasSubmittedSample: resolvedHasSample,
    socialFollowVerified: Boolean(payload.socialFollowVerified),
    followerAccounts: clampStr(payload.followerAccounts, 160),
    attachedNameKey: (payload.attachedNameKey || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '')
      .slice(0, 64),
    attachedCallName: clampStr(payload.attachedCallName || '', 64),
    attachedDominion: clampStr(payload.attachedDominion || '', 32),
    vocalRoleSnapshot: clampStr(payload.vocalRoleSnapshot || '', 96),
  };

  if (!sanitizedFields.socialFollowVerified || sanitizedFields.followerAccounts.length < 2) {
    throw new Error(
      'Wajib follow seluruh akun media sosial DRAEVEN’S dan isi username/akun yang digunakan.'
    );
  }
  if (sanitizedFields.divisionChoice.length < 2) {
    throw new Error('Wajib memilih atau mengisi divisi / posisi yang dilamar.');
  }

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(appRef);
      if (snap.exists()) {
        tx.update(appRef, {
          ...sanitizedFields,
          status: 'pending',
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(appRef, {
          ownerId: user.uid,
          ...sanitizedFields,
          status: 'pending',
          assignedRole: 'audition',
          adminNote: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });

    const fresh = await getDoc(appRef);
    if (fresh.exists()) {
      return parseApplicationDoc(fresh.id, fresh.data() as Record<string, unknown>);
    }
    return {
      ownerId: user.uid,
      ...sanitizedFields,
      status: 'pending',
      assignedRole: 'audition',
      adminNote: '',
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncApplicationSampleStatus(
  uid: string,
  hasSample: boolean,
  optionalSampleNote?: string,
  optionalBandlabUrl?: string
): Promise<void> {
  const path = `auditionApplications/${uid}`;
  const appRef = doc(db, 'auditionApplications', uid);
  try {
    const snap = await getDoc(appRef);
    if (!snap.exists()) return;
    const data = snap.data();
    const st = String(data.status || 'pending');
    if (st !== 'pending' && st !== 'reviewing') return;

    const patch: Record<string, unknown> = {
      hasSubmittedSample: hasSample,
      updatedAt: serverTimestamp(),
    };
    if (optionalSampleNote !== undefined) {
      patch.vocalSampleNote = clampStr(optionalSampleNote, 240);
    }
    if (optionalBandlabUrl !== undefined) {
      patch.bandlabRoomUrl = sanitizeOptionalHttpsUrl(optionalBandlabUrl);
    }
    await updateDoc(appRef, patch);
  } catch {
    // Non-fatal if application doc isn't editable right now
  }
}

export async function fetchAllAuditionApplications(
  maxItems = 120
): Promise<AuditionApplicationRecord[]> {
  const path = 'auditionApplications';
  try {
    const q = query(collection(db, path), limit(Math.min(150, Math.max(1, maxItems))));
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) =>
      parseApplicationDoc(d.id, d.data() as Record<string, unknown>)
    );
    rows.sort((a, b) => b.createdAtMs - a.createdAtMs);
    return rows;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

async function cleanupApplicantRelatedDocs(ownerId: string): Promise<void> {
  try {
    const smpQuery = query(
      collection(db, 'auditionSamples'),
      where('ownerId', '==', ownerId),
      limit(40)
    );
    const smpSnap = await getDocs(smpQuery);
    for (const d of smpSnap.docs) {
      const smpData = d.data() as Record<string, unknown>;
      const mediaUrl = String(smpData.mediaUrl || '');
      if (mediaUrl.startsWith('firestore://')) {
        const blobId = mediaUrl.replace('firestore://', '').trim();
        if (/^[a-zA-Z0-9_-]+$/.test(blobId)) {
          const chunksSnap = await getDocs(
            collection(db, 'auditionSampleBlobs', blobId, 'chunks')
          ).catch(() => null);
          if (chunksSnap) {
            await Promise.allSettled(chunksSnap.docs.map((c) => deleteDoc(c.ref)));
          }
          await deleteDoc(doc(db, 'auditionSampleBlobs', blobId)).catch(() => undefined);
        }
      }
      await deleteDoc(d.ref).catch(() => undefined);
    }
  } catch {
    // Continue cleanup best-effort
  }

  try {
    const evalQuery = query(
      collection(db, 'judgeEvaluations'),
      where('applicantOwnerId', '==', ownerId),
      limit(30)
    );
    const evalSnap = await getDocs(evalQuery);
    await Promise.allSettled(evalSnap.docs.map((d) => deleteDoc(d.ref)));
  } catch {
    // Ignore non-fatal eval cleanup error
  }
}

export async function deleteAuditionApplicationFull(
  application: AuditionApplicationRecord
): Promise<void> {
  const appPath = `auditionApplications/${application.ownerId}`;
  try {
    if (application.attachedNameKey) {
      const regRef = doc(db, 'fantasyRegistry', application.attachedNameKey);
      const regSnap = await getDoc(regRef).catch(() => null);
      if (regSnap?.exists()) {
        await updateDoc(regRef, {
          memberRole: 'audition',
          memberStatus: 'inactive',
          isPublicChronicle: false,
          updatedAt: serverTimestamp(),
        }).catch(() => undefined);
      }
    }
    await cleanupApplicantRelatedDocs(application.ownerId);
    await deleteDoc(doc(db, 'auditionApplications', application.ownerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, appPath);
  }
}

export async function reviewAuditionApplication(
  application: AuditionApplicationRecord,
  decision: {
    status: AuditionStatus;
    assignedRole: MemberRole;
    adminNote: string;
    unitName?: string;
    genText?: string;
  }
): Promise<{ outcome: 'deleted' | 'moved' | 'updated' }> {
  const appPath = `auditionApplications/${application.ownerId}`;
  const appRef = doc(db, 'auditionApplications', application.ownerId);

  try {
    // Jika TIDAK LOLOS (rejected): otomatis hapus dari data calon audisi
    if (decision.status === 'rejected') {
      await deleteAuditionApplicationFull(application);
      return { outcome: 'deleted' };
    }

    await updateDoc(appRef, {
      status: decision.status,
      assignedRole: decision.assignedRole,
      adminNote: clampStr(decision.adminNote, 320),
      updatedAt: serverTimestamp(),
    });

    // Jika LOLOS (accepted): otomatis pindahkan/simpan ke Buku Data Anggota Tetap
    if (decision.status === 'accepted') {
      const mappedRoleGroup: OfficialRoleGroup =
        decision.assignedRole === 'idol' ||
        decision.assignedRole === 'petinggi' ||
        decision.assignedRole === 'staff' ||
        decision.assignedRole === 'trainee'
          ? decision.assignedRole
          : application.pathway === 'staff'
          ? 'staff'
          : 'trainee';

      const todayLabel = new Date().toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });

      await upsertOfficialMemberEntry({
        id: application.ownerId,
        ownerId: application.ownerId,
        realName: application.realName,
        callName: application.attachedCallName,
        faceClaim: application.faceClaim,
        birthLine: application.birthLine,
        contactHandle: application.contactHandle,
        applicantEmail: application.applicantEmail,
        roleGroup: mappedRoleGroup,
        divisionOrPosition:
          application.divisionChoice ||
          (application.applicantTrack === 'editor'
            ? 'Editor Visual'
            : application.pathway === 'staff'
            ? 'Staff Operasional'
            : 'Vocal / Rap'),
        unitName: clampStr(decision.unitName || '', 80),
        genText: clampStr(decision.genText || '', 24),
        attachedNameKey: application.attachedNameKey,
        notes: clampStr(
          decision.adminNote || `Lolos audisi jalur ${application.applicantTrack.toUpperCase()}.`,
          320
        ),
        joinedAtLabel: todayLabel,
      });
    }

    // Sync Chronicle registry if attached
    if (application.attachedNameKey) {
      const regRef = doc(db, 'fantasyRegistry', application.attachedNameKey);
      const regSnap = await getDoc(regRef);
      if (regSnap.exists()) {
        const nextMemberStatus: MemberStatus =
          decision.status === 'accepted'
            ? 'active'
            : decision.status === 'inactive'
            ? 'inactive'
            : 'audition';
        const showPublic = nextMemberStatus !== 'inactive';

        await updateDoc(regRef, {
          memberRole: decision.assignedRole,
          memberStatus: nextMemberStatus,
          isPublicChronicle: showPublic,
          updatedAt: serverTimestamp(),
        });
      }
    }

    return { outcome: decision.status === 'accepted' ? 'moved' : 'updated' };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, appPath);
  }
}

// =====================================================================
// OFFICIAL AGENCY ANNOUNCEMENTS (PUBLIC READ / ADMIN-ONLY WRITE)
// =====================================================================

const VALID_ANNOUNCEMENT_CATEGORIES = new Set<AnnouncementCategory>([
  'audition',
  'schedule',
  'lore',
  'urgent',
]);

function sanitizeActionUrl(raw: string | undefined): string {
  const trimmed = clampStr(raw || '', 200);
  if (!trimmed) return '';
  if (/^(\/[a-zA-Z0-9\-_/?=&]+|https:\/\/.+)$/.test(trimmed)) {
    return trimmed;
  }
  return '';
}

function sanitizePublicImageUrl(raw: string | undefined): string {
  const trimmed = clampStr(raw || '', 400);
  if (!trimmed) return '';
  if (/^(https:\/\/.+|publicblob:\/\/[a-zA-Z0-9_-]{4,128})$/.test(trimmed)) {
    return trimmed;
  }
  throw new Error('Link gambar harus diawali "https://" atau hasil unggah langsung.');
}

function parseAnnouncementDoc(
  id: string,
  data: Record<string, unknown>
): AnnouncementRecord {
  const rawCat = String(data.category || 'audition') as AnnouncementCategory;
  return {
    id: String(data.id || id),
    ownerId: String(data.ownerId || ''),
    title: String(data.title || ''),
    body: String(data.body || ''),
    category: VALID_ANNOUNCEMENT_CATEGORIES.has(rawCat) ? rawCat : 'audition',
    authorLabel: String(data.authorLabel || "Manajemen DRAEVEN'S"),
    imageUrl: String(data.imageUrl || ''),
    actionLabel: String(data.actionLabel || ''),
    actionUrl: String(data.actionUrl || ''),
    isPinned: Boolean(data.isPinned),
    isPublished: Boolean(data.isPublished),
    createdAtMs: timestampToMs(data.createdAt),
    updatedAtMs: timestampToMs(data.updatedAt),
  };
}

function sortAnnouncements(rows: AnnouncementRecord[]): AnnouncementRecord[] {
  return [...rows].sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    return b.updatedAtMs - a.updatedAtMs;
  });
}

export async function fetchPublicAnnouncements(
  maxItems = 25
): Promise<AnnouncementRecord[]> {
  const path = 'announcements';
  try {
    const q = query(
      collection(db, path),
      where('isPublished', '==', true),
      limit(Math.min(50, Math.max(1, maxItems)))
    );
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) =>
      parseAnnouncementDoc(d.id, d.data() as Record<string, unknown>)
    );
    return sortAnnouncements(rows);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllAnnouncementsForAdmin(
  maxItems = 50
): Promise<AnnouncementRecord[]> {
  const path = 'announcements';
  try {
    const q = query(collection(db, path), limit(Math.min(50, Math.max(1, maxItems))));
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) =>
      parseAnnouncementDoc(d.id, d.data() as Record<string, unknown>)
    );
    return sortAnnouncements(rows);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createAnnouncement(
  user: User,
  payload: {
    title: string;
    body: string;
    category: AnnouncementCategory;
    authorLabel?: string;
    imageUrl?: string;
    actionLabel?: string;
    actionUrl?: string;
    isPinned: boolean;
    isPublished: boolean;
  }
): Promise<AnnouncementRecord> {
  const id = `ann_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
  const path = `announcements/${id}`;

  const cleanDoc = {
    id,
    ownerId: user.uid,
    title: clampStr(payload.title, 100),
    body: clampStr(payload.body, 1200),
    category: VALID_ANNOUNCEMENT_CATEGORIES.has(payload.category)
      ? payload.category
      : ('audition' as const),
    authorLabel: clampStr(payload.authorLabel || "Manajemen DRAEVEN'S", 48),
    imageUrl: sanitizePublicImageUrl(payload.imageUrl),
    actionLabel: clampStr(payload.actionLabel || '', 40),
    actionUrl: sanitizeActionUrl(payload.actionUrl),
    isPinned: Boolean(payload.isPinned),
    isPublished: Boolean(payload.isPublished),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'announcements', id), cleanDoc);
    const now = Date.now();
    return {
      ...cleanDoc,
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAnnouncement(
  id: string,
  payload: {
    title: string;
    body: string;
    category: AnnouncementCategory;
    authorLabel?: string;
    imageUrl?: string;
    actionLabel?: string;
    actionUrl?: string;
    isPinned: boolean;
    isPublished: boolean;
  }
): Promise<void> {
  const path = `announcements/${id}`;
  try {
    await updateDoc(doc(db, 'announcements', id), {
      title: clampStr(payload.title, 100),
      body: clampStr(payload.body, 1200),
      category: VALID_ANNOUNCEMENT_CATEGORIES.has(payload.category)
        ? payload.category
        : 'audition',
      authorLabel: clampStr(payload.authorLabel || "Manajemen DRAEVEN'S", 48),
      imageUrl: sanitizePublicImageUrl(payload.imageUrl),
      actionLabel: clampStr(payload.actionLabel || '', 40),
      actionUrl: sanitizeActionUrl(payload.actionUrl),
      isPinned: Boolean(payload.isPinned),
      isPublished: Boolean(payload.isPublished),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAnnouncement(id: string): Promise<void> {
  const path = `announcements/${id}`;
  try {
    await deleteDoc(doc(db, 'announcements', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// =====================================================================
// SECONDARY ADMIN ALLOWLIST (/adminUsers/{email})
// =====================================================================

const EMAIL_REGEX = /^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/;

export async function checkIsSecondaryAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified || !user.email) return false;
  const emailKey = user.email.trim().toLowerCase();
  if (emailKey === ADMIN_EMAIL) return true;
  if (!EMAIL_REGEX.test(emailKey)) return false;

  try {
    const snap = await getDoc(doc(db, 'adminUsers', emailKey));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function fetchSecondaryAdmins(): Promise<AdminUserRecord[]> {
  const path = 'adminUsers';
  try {
    const q = query(collection(db, path), limit(30));
    const snap = await getDocs(q);
    const rows: AdminUserRecord[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        email: String(data.email || d.id),
        label: String(data.label || 'Admin Tambahan'),
        addedBy: String(data.addedBy || ADMIN_EMAIL),
        createdAtMs: timestampToMs(data.createdAt),
      };
    });
    rows.sort((a, b) => b.createdAtMs - a.createdAtMs);
    return rows;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addSecondaryAdmin(
  primaryUser: User,
  rawEmail: string,
  rawLabel: string
): Promise<AdminUserRecord> {
  const cleanEmail = rawEmail.trim().toLowerCase().slice(0, 120);
  if (!EMAIL_REGEX.test(cleanEmail)) {
    throw new Error('Format email Google tidak valid.');
  }
  if (cleanEmail === ADMIN_EMAIL) {
    throw new Error('Email utama sudah otomatis menjadi Admin Utama.');
  }
  const cleanLabel = clampStr(rawLabel || 'Admin Tambahan', 48);
  const path = `adminUsers/${cleanEmail}`;

  try {
    await setDoc(doc(db, 'adminUsers', cleanEmail), {
      email: cleanEmail,
      label: cleanLabel.length >= 2 ? cleanLabel : 'Admin Tambahan',
      addedBy: clampStr(primaryUser.email || ADMIN_EMAIL, 120),
      createdAt: serverTimestamp(),
    });
    return {
      email: cleanEmail,
      label: cleanLabel.length >= 2 ? cleanLabel : 'Admin Tambahan',
      addedBy: primaryUser.email || ADMIN_EMAIL,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeSecondaryAdmin(email: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  const path = `adminUsers/${cleanEmail}`;
  try {
    await deleteDoc(doc(db, 'adminUsers', cleanEmail));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// =====================================================================
// DYNAMIC BASE GROUP INVITE SETTINGS (/siteSettings/recruitment)
// =====================================================================

function sanitizeHttpsUrl(raw: string | undefined): string {
  const trimmed = clampStr(raw || '', 300);
  if (!trimmed) return '';
  if (/^https:\/\/.+$/.test(trimmed)) return trimmed;
  throw new Error('Link grup harus diawali dengan "https://".');
}

export async function fetchRecruitmentSettings(): Promise<RecruitmentSettingsRecord | null> {
  const path = 'siteSettings/recruitment';
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'recruitment'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      baseGroupUrl: String(data.baseGroupUrl || ''),
      staffGroupUrl: String(data.staffGroupUrl || ''),
      groupLabel: String(data.groupLabel || "Grup Base DRAEVEN'S"),
      groupNote: String(data.groupNote || ''),
      updatedBy: String(data.updatedBy || ADMIN_EMAIL),
      updatedAtMs: timestampToMs(data.updatedAt),
    };
  } catch {
    return null;
  }
}

export async function saveRecruitmentSettings(
  adminUser: User,
  payload: {
    baseGroupUrl: string;
    staffGroupUrl?: string;
    groupLabel: string;
    groupNote: string;
  }
): Promise<RecruitmentSettingsRecord> {
  const cleanBaseUrl = sanitizeHttpsUrl(payload.baseGroupUrl);
  const cleanStaffUrl = sanitizeHttpsUrl(payload.staffGroupUrl);
  const cleanLabel = clampStr(payload.groupLabel || "Grup Base DRAEVEN'S", 80);
  const cleanNote = clampStr(payload.groupNote || '', 320);

  if (cleanLabel.length < 2) {
    throw new Error('Nama grup minimal 2 karakter.');
  }

  const ref = doc(db, 'siteSettings', 'recruitment');
  const path = 'siteSettings/recruitment';

  const docPayload = {
    baseGroupUrl: cleanBaseUrl,
    staffGroupUrl: cleanStaffUrl,
    groupLabel: cleanLabel,
    groupNote: cleanNote,
    updatedBy: clampStr(adminUser.email || ADMIN_EMAIL, 120),
    updatedAt: serverTimestamp(),
  };

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (snap.exists()) {
        tx.update(ref, docPayload);
      } else {
        tx.set(ref, docPayload);
      }
    });

    return {
      baseGroupUrl: cleanBaseUrl,
      staffGroupUrl: cleanStaffUrl,
      groupLabel: cleanLabel,
      groupNote: cleanNote,
      updatedBy: clampStr(adminUser.email || ADMIN_EMAIL, 120),
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// =====================================================================
// TRAINEE & STAFF/EDITOR SAMPLE SUBMISSIONS (/auditionSamples/{sampleId})
// =====================================================================

export type SampleCategory =
  | 'trainee-vocal'
  | 'trainee-rap'
  | 'staff-editor-poster'
  | 'staff-editor-cover'
  | 'staff-editor-video'
  | 'staff-editor-event'
  | 'staff-editor-ccl'
  | 'staff-editor-mvl'
  | 'staff-editor-all'
  | 'staff-other';

export type SampleMediaKind = 'audio' | 'image' | 'video' | 'link';
export type SampleVisibility = 'admin-only' | 'public-showcase';
export type SampleReviewStatus = 'pending' | 'featured' | 'reviewed' | 'archived';

export interface AuditionSampleRecord {
  id: string;
  ownerId: string;
  pathway: AuditionPathway;
  category: SampleCategory;
  uploaderName: string;
  attachedCallName: string;
  title: string;
  specialtyTag: string;
  toolsUsed: string;
  description: string;
  mediaKind: SampleMediaKind;
  mediaUrl: string;
  mimeType: string;
  externalUrl: string;
  visibility: SampleVisibility;
  reviewStatus: SampleReviewStatus;
  adminNote: string;
  createdAtMs: number;
  updatedAtMs: number;
}

const VALID_SAMPLE_CATEGORIES = new Set<SampleCategory>([
  'trainee-vocal',
  'trainee-rap',
  'staff-editor-poster',
  'staff-editor-cover',
  'staff-editor-video',
  'staff-editor-event',
  'staff-editor-ccl',
  'staff-editor-mvl',
  'staff-editor-all',
  'staff-other',
]);

const VALID_SAMPLE_MEDIA_KINDS = new Set<SampleMediaKind>([
  'audio',
  'image',
  'video',
  'link',
]);

const VALID_SAMPLE_VISIBILITY = new Set<SampleVisibility>([
  'admin-only',
  'public-showcase',
]);

const VALID_SAMPLE_REVIEW_STATUS = new Set<SampleReviewStatus>([
  'pending',
  'featured',
  'reviewed',
  'archived',
]);

function parseSampleDoc(id: string, data: Record<string, unknown>): AuditionSampleRecord {
  const rawCategory = String(data.category || 'trainee-vocal') as SampleCategory;
  const rawMediaKind = String(data.mediaKind || 'link') as SampleMediaKind;
  const rawVisibility = String(data.visibility || 'admin-only') as SampleVisibility;
  const rawReview = String(data.reviewStatus || 'pending') as SampleReviewStatus;

  return {
    id: String(data.id || id),
    ownerId: String(data.ownerId || ''),
    pathway: data.pathway === 'staff' ? 'staff' : 'trainee',
    category: VALID_SAMPLE_CATEGORIES.has(rawCategory) ? rawCategory : 'trainee-vocal',
    uploaderName: String(data.uploaderName || 'Kandidat DRAEVEN'),
    attachedCallName: String(data.attachedCallName || ''),
    title: String(data.title || 'Sample Karya'),
    specialtyTag: String(data.specialtyTag || ''),
    toolsUsed: String(data.toolsUsed || ''),
    description: String(data.description || ''),
    mediaKind: VALID_SAMPLE_MEDIA_KINDS.has(rawMediaKind) ? rawMediaKind : 'link',
    mediaUrl: String(data.mediaUrl || ''),
    mimeType: String(data.mimeType || ''),
    externalUrl: String(data.externalUrl || ''),
    visibility: VALID_SAMPLE_VISIBILITY.has(rawVisibility) ? rawVisibility : 'admin-only',
    reviewStatus: VALID_SAMPLE_REVIEW_STATUS.has(rawReview) ? rawReview : 'pending',
    adminNote: String(data.adminNote || ''),
    createdAtMs: timestampToMs(data.createdAt),
    updatedAtMs: timestampToMs(data.updatedAt),
  };
}

function sortSamples(rows: AuditionSampleRecord[]): AuditionSampleRecord[] {
  return [...rows].sort((a, b) => {
    const aFeat = a.reviewStatus === 'featured' ? 1 : 0;
    const bFeat = b.reviewStatus === 'featured' ? 1 : 0;
    if (aFeat !== bFeat) return bFeat - aFeat;
    return b.updatedAtMs - a.updatedAtMs;
  });
}

function sanitizeOptionalSampleMediaUrl(raw: string | undefined): string {
  const trimmed = clampStr(raw || '', 320);
  if (!trimmed) return '';
  if (
    /^(\/api\/samples\/media\/[a-zA-Z0-9._-]+|firestore:\/\/[a-zA-Z0-9._-]+|https:\/\/.+)$/.test(
      trimmed
    )
  ) {
    return trimmed;
  }
  return '';
}

function sanitizeOptionalHttpsUrl(raw: string | undefined): string {
  const trimmed = clampStr(raw || '', 320);
  if (!trimmed) return '';
  if (/^https:\/\/.+$/.test(trimmed)) {
    return trimmed;
  }
  throw new Error('Link eksternal harus diawali dengan "https://".');
}

function inferMimeFromBlobOrName(
  fileOrBlob: Blob,
  fallbackMime = ''
): { mime: string; kind: 'audio' | 'image' | 'video' } | null {
  const candidate = (
    fallbackMime ||
    fileOrBlob.type ||
    ''
  )
    .split(';')[0]
    .trim()
    .toLowerCase();

  if (candidate && candidate !== 'application/octet-stream') {
    if (candidate.startsWith('audio/')) return { mime: candidate, kind: 'audio' };
    if (candidate.startsWith('image/')) return { mime: candidate, kind: 'image' };
    if (candidate.startsWith('video/')) return { mime: candidate, kind: 'video' };
  }

  const fileName =
    'name' in fileOrBlob && typeof (fileOrBlob as File).name === 'string'
      ? (fileOrBlob as File).name.toLowerCase()
      : '';
  const ext = fileName.includes('.') ? fileName.split('.').pop() || '' : '';
  const extMap: Record<string, { mime: string; kind: 'audio' | 'image' | 'video' }> = {
    mp3: { mime: 'audio/mpeg', kind: 'audio' },
    wav: { mime: 'audio/wav', kind: 'audio' },
    m4a: { mime: 'audio/mp4', kind: 'audio' },
    aac: { mime: 'audio/aac', kind: 'audio' },
    ogg: { mime: 'audio/ogg', kind: 'audio' },
    opus: { mime: 'audio/ogg', kind: 'audio' },
    flac: { mime: 'audio/flac', kind: 'audio' },
    weba: { mime: 'audio/webm', kind: 'audio' },
    amr: { mime: 'audio/amr', kind: 'audio' },
    png: { mime: 'image/png', kind: 'image' },
    jpg: { mime: 'image/jpeg', kind: 'image' },
    jpeg: { mime: 'image/jpeg', kind: 'image' },
    webp: { mime: 'image/webp', kind: 'image' },
    gif: { mime: 'image/gif', kind: 'image' },
    heic: { mime: 'image/heic', kind: 'image' },
    mp4: { mime: 'video/mp4', kind: 'video' },
    webm: { mime: 'video/webm', kind: 'video' },
    mov: { mime: 'video/quicktime', kind: 'video' },
    mkv: { mime: 'video/x-matroska', kind: 'video' },
    '3gp': { mime: 'video/3gpp', kind: 'video' },
  };
  return extMap[ext] || null;
}

async function compressImageIfNeeded(blob: Blob, mime: string): Promise<{ blob: Blob; mime: string }> {
  if (!mime.startsWith('image/') || blob.size <= 450 * 1024 || mime === 'image/gif') {
    return { blob, mime };
  }
  if (typeof document === 'undefined' || typeof createImageBitmap === 'undefined') {
    return { blob, mime };
  }
  try {
    const bitmap = await createImageBitmap(blob);
    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close();
      return { blob, mime };
    }
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const compressed = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((res) => resolve(res), 'image/jpeg', 0.85)
    );
    if (compressed && compressed.size > 0 && compressed.size < blob.size) {
      return { blob: compressed, mime: 'image/jpeg' };
    }
    return { blob, mime };
  } catch {
    return { blob, mime };
  }
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

const FIRESTORE_BLOB_MAX_BYTES = 6 * 1024 * 1024; // 6 MB chunked limit
const BASE64_CHUNK_CHARS = 450_000;

async function uploadSampleToFirestoreBlobs(
  user: User,
  rawBlob: Blob,
  mime: string,
  kind: 'audio' | 'image' | 'video'
): Promise<{
  mediaUrl: string;
  mimeType: string;
  mediaKind: 'audio' | 'image' | 'video';
  bytes: number;
}> {
  const prepared = await compressImageIfNeeded(rawBlob, mime);
  const workingBlob = prepared.blob;
  const workingMime = prepared.mime;

  if (workingBlob.size > FIRESTORE_BLOB_MAX_BYTES) {
    throw new Error(
      'Ukuran file melebihi batas 6 MB untuk penyimpanan cloud langsung. Kompres file atau tempelkan tautan Google Drive / TikTok / YouTube.'
    );
  }

  const buffer = await workingBlob.arrayBuffer();
  const base64 = arrayBufferToBase64(buffer);
  const chunks: string[] = [];
  for (let offset = 0; offset < base64.length; offset += BASE64_CHUNK_CHARS) {
    chunks.push(base64.slice(offset, offset + BASE64_CHUNK_CHARS));
  }
  if (chunks.length === 0 || chunks.length > 20) {
    throw new Error(
      'File terlalu besar untuk disimpan langsung. Gunakan tautan Google Drive / TikTok / YouTube.'
    );
  }

  const blobId = `smpblob_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
  const manifestPath = `auditionSampleBlobs/${blobId}`;

  try {
    await setDoc(doc(db, 'auditionSampleBlobs', blobId), {
      id: blobId,
      ownerId: user.uid,
      mimeType: clampStr(workingMime, 64),
      mediaKind: kind,
      totalBytes: workingBlob.size,
      chunkCount: chunks.length,
      createdAt: serverTimestamp(),
    });

    await Promise.all(
      chunks.map((dataBase64, index) =>
        setDoc(doc(db, 'auditionSampleBlobs', blobId, 'chunks', `chunk_${index}`), {
          index,
          ownerId: user.uid,
          dataBase64,
        })
      )
    );

    return {
      mediaUrl: `firestore://${blobId}`,
      mimeType: workingMime,
      mediaKind: kind,
      bytes: workingBlob.size,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, manifestPath);
  }
}

export async function fetchSampleBlobObjectUrl(mediaUrl: string): Promise<string> {
  if (!mediaUrl.startsWith('firestore://')) return mediaUrl;
  const blobId = mediaUrl.replace('firestore://', '').trim();
  if (!/^[a-zA-Z0-9_-]+$/.test(blobId)) {
    throw new Error('ID media sample tidak valid.');
  }

  const manifestSnap = await getDoc(doc(db, 'auditionSampleBlobs', blobId));
  if (!manifestSnap.exists()) {
    throw new Error('File media sample tidak ditemukan.');
  }
  const manifest = manifestSnap.data() as { mimeType?: string };
  const chunksSnap = await getDocs(collection(db, 'auditionSampleBlobs', blobId, 'chunks'));
  const ordered = chunksSnap.docs
    .map((d) => d.data() as { index?: number; dataBase64?: string })
    .sort((a, b) => Number(a.index || 0) - Number(b.index || 0));

  const joined = ordered.map((c) => c.dataBase64 || '').join('');
  if (!joined) {
    throw new Error('Data media sample kosong.');
  }
  const bytes = base64ToUint8Array(joined);
  const blob = new Blob([bytes.buffer as ArrayBuffer], {
    type: manifest.mimeType || 'application/octet-stream',
  });
  return URL.createObjectURL(blob);
}

export async function uploadSampleMediaFile(
  user: User,
  fileOrBlob: Blob,
  fallbackMime = ''
): Promise<{
  mediaUrl: string;
  mimeType: string;
  mediaKind: 'audio' | 'image' | 'video';
  bytes: number;
}> {
  if (fileOrBlob.size <= 0) {
    throw new Error('File sample kosong atau tidak valid.');
  }
  if (fileOrBlob.size > 20 * 1024 * 1024) {
    throw new Error(
      'Ukuran file melebihi batas 20 MB. Gunakan file lebih ringan atau tempel tautan Drive/TikTok.'
    );
  }

  const inferred = inferMimeFromBlobOrName(fileOrBlob, fallbackMime);
  if (!inferred) {
    throw new Error(
      'Jenis file tidak dikenali. Gunakan audio (MP3/WAV/M4A/OGG), gambar (PNG/JPG/WEBP), atau video (MP4/MOV/WEBM).'
    );
  }
  const rawMime = inferred.mime;

  // 1. Try Express server upload endpoint when running on AI Studio / Cloud Run
  try {
    let idToken = await user.getIdToken();
    const attemptUpload = (token: string) =>
      fetch('/api/samples/upload', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': rawMime,
          'X-Sample-Mime': rawMime,
        },
        body: fileOrBlob,
      });

    let res = await attemptUpload(idToken);
    if (res.status === 401) {
      idToken = await user.getIdToken(true);
      res = await attemptUpload(idToken);
    }

    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (contentType.includes('application/json')) {
      const json = (await res.json().catch(() => ({}))) as {
        mediaUrl?: string;
        mimeType?: string;
        mediaKind?: 'audio' | 'image' | 'video';
        bytes?: number;
        error?: string;
      };

      if (res.ok && json.mediaUrl && json.mediaKind) {
        return {
          mediaUrl: json.mediaUrl,
          mimeType: json.mimeType || rawMime,
          mediaKind: json.mediaKind,
          bytes: Number(json.bytes || fileOrBlob.size),
        };
      }
      // If server explicitly rejected size > 20MB, surface that exact message
      if (res.status === 413 && json.error) {
        throw new Error(json.error);
      }
    }
  } catch (err) {
    // Re-throw explicit 413 size error; otherwise fall through to Firestore cloud fallback
    if (err instanceof Error && err.message.includes('20 MB')) {
      throw err;
    }
  }

  // 2. Seamless Cloud Firestore fallback (works on Netlify static hosting & serverless deployments)
  return uploadSampleToFirestoreBlobs(user, fileOrBlob, rawMime, inferred.kind);
}

export async function createAuditionSample(
  user: User,
  payload: {
    pathway: AuditionPathway;
    category: SampleCategory;
    uploaderName: string;
    attachedCallName?: string;
    title: string;
    specialtyTag?: string;
    toolsUsed?: string;
    description?: string;
    mediaKind: SampleMediaKind;
    mediaUrl?: string;
    mimeType?: string;
    externalUrl?: string;
    visibility: SampleVisibility;
  }
): Promise<AuditionSampleRecord> {
  const id = `smp_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
  const path = `auditionSamples/${id}`;

  const cleanUploader = clampStr(payload.uploaderName, 64);
  const cleanTitle = clampStr(payload.title, 100);
  const cleanMediaUrl = sanitizeOptionalSampleMediaUrl(payload.mediaUrl);
  const cleanExternalUrl = sanitizeOptionalHttpsUrl(payload.externalUrl);

  if (cleanUploader.length < 2) {
    throw new Error('Nama panggung / pengunggah minimal 2 karakter.');
  }
  if (cleanTitle.length < 3) {
    throw new Error('Judul sample karya minimal 3 karakter.');
  }
  if (!cleanMediaUrl && !cleanExternalUrl) {
    throw new Error('Unggah file sample atau masukkan tautan Google Drive / TikTok / YouTube.');
  }

  const safeCategory: SampleCategory = VALID_SAMPLE_CATEGORIES.has(payload.category)
    ? payload.category
    : payload.pathway === 'staff'
    ? 'staff-editor-cover'
    : 'trainee-vocal';

  const safeKind: SampleMediaKind = VALID_SAMPLE_MEDIA_KINDS.has(payload.mediaKind)
    ? payload.mediaKind
    : cleanMediaUrl
    ? 'audio'
    : 'link';

  const safeVisibility: SampleVisibility =
    payload.visibility === 'public-showcase' ? 'public-showcase' : 'admin-only';

  const docPayload = {
    id,
    ownerId: user.uid,
    pathway: payload.pathway === 'staff' ? ('staff' as const) : ('trainee' as const),
    category: safeCategory,
    uploaderName: cleanUploader,
    attachedCallName: clampStr(payload.attachedCallName || '', 64),
    title: cleanTitle,
    specialtyTag: clampStr(payload.specialtyTag || '', 64),
    toolsUsed: clampStr(payload.toolsUsed || '', 120),
    description: clampStr(payload.description || '', 400),
    mediaKind: safeKind,
    mediaUrl: cleanMediaUrl,
    mimeType: clampStr(payload.mimeType || '', 64),
    externalUrl: cleanExternalUrl,
    visibility: safeVisibility,
    reviewStatus: 'pending' as const,
    adminNote: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'auditionSamples', id), docPayload);
    await syncApplicationSampleStatus(user.uid, true, cleanTitle);
    const now = Date.now();
    return {
      ...docPayload,
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchPublicShowcaseSamples(
  maxItems = 40
): Promise<AuditionSampleRecord[]> {
  const path = 'auditionSamples';
  try {
    const q = query(
      collection(db, path),
      where('visibility', '==', 'public-showcase'),
      where('reviewStatus', 'in', ['pending', 'featured', 'reviewed']),
      limit(Math.min(60, Math.max(1, maxItems)))
    );
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) =>
      parseSampleDoc(d.id, d.data() as Record<string, unknown>)
    );
    return sortSamples(rows);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMyAuditionSamples(user: User): Promise<AuditionSampleRecord[]> {
  const path = 'auditionSamples';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', user.uid),
      limit(30)
    );
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) =>
      parseSampleDoc(d.id, d.data() as Record<string, unknown>)
    );
    return sortSamples(rows);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllSamplesForAdmin(
  maxItems = 80
): Promise<AuditionSampleRecord[]> {
  const path = 'auditionSamples';
  try {
    const q = query(collection(db, path), limit(Math.min(80, Math.max(1, maxItems))));
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) =>
      parseSampleDoc(d.id, d.data() as Record<string, unknown>)
    );
    return sortSamples(rows);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function reviewAuditionSample(
  sampleId: string,
  decision: {
    reviewStatus: SampleReviewStatus;
    adminNote: string;
    visibility: SampleVisibility;
  }
): Promise<void> {
  const path = `auditionSamples/${sampleId}`;
  const safeStatus: SampleReviewStatus = VALID_SAMPLE_REVIEW_STATUS.has(decision.reviewStatus)
    ? decision.reviewStatus
    : 'reviewed';
  const safeVisibility: SampleVisibility =
    safeStatus === 'archived'
      ? 'admin-only'
      : decision.visibility === 'public-showcase'
      ? 'public-showcase'
      : 'admin-only';

  try {
    await updateDoc(doc(db, 'auditionSamples', sampleId), {
      reviewStatus: safeStatus,
      adminNote: clampStr(decision.adminNote || '', 320),
      visibility: safeVisibility,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAuditionSample(
  user: User,
  sample: AuditionSampleRecord
): Promise<void> {
  const path = `auditionSamples/${sample.id}`;
  try {
    await deleteDoc(doc(db, 'auditionSamples', sample.id));
    if (sample.mediaUrl && sample.mediaUrl.startsWith('/api/samples/media/')) {
      const filename = sample.mediaUrl.replace('/api/samples/media/', '');
      const token = await user.getIdToken().catch(() => '');
      if (token && filename) {
        await fetch(`/api/samples/media/${encodeURIComponent(filename)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        }).catch(() => undefined);
      }
    } else if (sample.mediaUrl && sample.mediaUrl.startsWith('firestore://')) {
      const blobId = sample.mediaUrl.replace('firestore://', '').trim();
      if (/^[a-zA-Z0-9_-]+$/.test(blobId)) {
        const chunksSnap = await getDocs(
          collection(db, 'auditionSampleBlobs', blobId, 'chunks')
        ).catch(() => null);
        if (chunksSnap) {
          await Promise.allSettled(chunksSnap.docs.map((d) => deleteDoc(d.ref)));
        }
        await deleteDoc(doc(db, 'auditionSampleBlobs', blobId)).catch(() => undefined);
      }
    }
    if (sample.ownerId === user.uid) {
      const remQuery = query(
        collection(db, 'auditionSamples'),
        where('ownerId', '==', user.uid),
        limit(1)
      );
      const remSnap = await getDocs(remQuery).catch(() => null);
      if (remSnap && remSnap.empty) {
        await syncApplicationSampleStatus(user.uid, false, '');
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// =====================================================================
// MODE JUDGES (COACH / JURI PENILAI KHUSUS TRAINEE)
// =====================================================================

export interface JudgeAccessSettingsRecord {
  isEnabled: boolean;
  judgeCode: string;
  note: string;
  updatedBy: string;
  updatedAtMs: number;
}

export interface JudgeSessionRecord {
  ownerId: string;
  judgeEmail: string;
  judgeName: string;
  isActive: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export type JudgeRecommendation = 'lolos' | 'pertimbangkan' | 'belum';

export interface JudgeEvaluationRecord {
  id: string;
  applicantOwnerId: string;
  applicantName: string;
  applicantDivision: string;
  judgeUid: string;
  judgeName: string;
  techniqueScore: number;
  rhythmPitchScore: number;
  expressionScore: number;
  averageScore: number;
  recommendation: JudgeRecommendation;
  feedbackNote: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface TraineeJudgeViewRecord {
  ownerId: string;
  divisionChoice: string;
  bandlabRoomUrl: string;
  realName: string;
  faceClaim: string;
  experienceNote: string;
  vocalSampleNote: string;
  attachedNameKey: string;
  attachedCallName: string;
  attachedDominion: string;
  vocalRoleSnapshot: string;
  hasSubmittedSample: boolean;
  status: AuditionStatus;
  updatedAtMs: number;
}

const VALID_JUDGE_RECOMMENDATIONS = new Set<JudgeRecommendation>([
  'lolos',
  'pertimbangkan',
  'belum',
]);

function parseJudgeEvaluationDoc(
  id: string,
  data: Record<string, unknown>
): JudgeEvaluationRecord {
  const rawRec = String(data.recommendation || 'pertimbangkan') as JudgeRecommendation;
  return {
    id: String(data.id || id),
    applicantOwnerId: String(data.applicantOwnerId || ''),
    applicantName: String(data.applicantName || 'Trainee'),
    applicantDivision: String(data.applicantDivision || ''),
    judgeUid: String(data.judgeUid || ''),
    judgeName: String(data.judgeName || 'Coach / Judge'),
    techniqueScore: Number(data.techniqueScore || 0),
    rhythmPitchScore: Number(data.rhythmPitchScore || 0),
    expressionScore: Number(data.expressionScore || 0),
    averageScore: Number(data.averageScore || 0),
    recommendation: VALID_JUDGE_RECOMMENDATIONS.has(rawRec) ? rawRec : 'pertimbangkan',
    feedbackNote: String(data.feedbackNote || ''),
    createdAtMs: timestampToMs(data.createdAt),
    updatedAtMs: timestampToMs(data.updatedAt),
  };
}

export async function fetchJudgeAccessSettings(): Promise<JudgeAccessSettingsRecord | null> {
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'judgeAccess'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      isEnabled: Boolean(data.isEnabled),
      judgeCode: String(data.judgeCode || ''),
      note: String(data.note || ''),
      updatedBy: String(data.updatedBy || ADMIN_EMAIL),
      updatedAtMs: timestampToMs(data.updatedAt),
    };
  } catch {
    return null;
  }
}

export async function saveJudgeAccessSettings(
  adminUser: User,
  payload: {
    isEnabled: boolean;
    judgeCode: string;
    note?: string;
  }
): Promise<JudgeAccessSettingsRecord> {
  const cleanCode = clampStr(payload.judgeCode, 48);
  const cleanNote = clampStr(payload.note || '', 200);

  if (cleanCode.length < 4) {
    throw new Error('Kode Akses Judges minimal 4 karakter.');
  }

  const ref = doc(db, 'siteSettings', 'judgeAccess');
  const path = 'siteSettings/judgeAccess';
  const docPayload = {
    isEnabled: Boolean(payload.isEnabled),
    judgeCode: cleanCode,
    note: cleanNote,
    updatedBy: clampStr(adminUser.email || ADMIN_EMAIL, 120),
    updatedAt: serverTimestamp(),
  };

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (snap.exists()) {
        tx.update(ref, docPayload);
      } else {
        tx.set(ref, docPayload);
      }
    });

    return {
      isEnabled: docPayload.isEnabled,
      judgeCode: cleanCode,
      note: cleanNote,
      updatedBy: docPayload.updatedBy,
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchAllJudgeSessions(): Promise<JudgeSessionRecord[]> {
  const path = 'judgeSessions';
  try {
    const q = query(collection(db, path), limit(60));
    const snap = await getDocs(q);
    const rows: JudgeSessionRecord[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        ownerId: String(data.ownerId || d.id),
        judgeEmail: String(data.judgeEmail || ''),
        judgeName: String(data.judgeName || 'Judge'),
        isActive: Boolean(data.isActive),
        createdAtMs: timestampToMs(data.createdAt),
        updatedAtMs: timestampToMs(data.updatedAt),
      };
    });
    rows.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
    return rows;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function revokeJudgeSession(userId: string): Promise<void> {
  const path = `judgeSessions/${userId}`;
  try {
    await updateDoc(doc(db, 'judgeSessions', userId), {
      isActive: false,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchMyJudgeSession(uid: string): Promise<JudgeSessionRecord | null> {
  try {
    const snap = await getDoc(doc(db, 'judgeSessions', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    if (!data.isActive) return null;

    // Verify that the session's submittedCode still matches Admin's active judgeCode
    // by testing an authorized read on judgeEvaluations (which enforces isActiveJudge() in rules).
    await getDocs(query(collection(db, 'judgeEvaluations'), limit(1)));

    return {
      ownerId: String(data.ownerId || uid),
      judgeEmail: String(data.judgeEmail || ''),
      judgeName: String(data.judgeName || 'Coach / Judge'),
      isActive: true,
      createdAtMs: timestampToMs(data.createdAt),
      updatedAtMs: timestampToMs(data.updatedAt),
    };
  } catch {
    return null;
  }
}

export async function activateJudgeSession(
  user: User,
  payload: {
    judgeName: string;
    code: string;
  }
): Promise<JudgeSessionRecord> {
  const cleanName = clampStr(payload.judgeName, 48);
  const cleanCode = clampStr(payload.code, 48);

  if (cleanName.length < 2) {
    throw new Error('Nama Coach / Juri minimal 2 karakter.');
  }
  if (cleanCode.length < 4) {
    throw new Error('Masukkan Kode Akses Judges minimal 4 karakter.');
  }

  const ref = doc(db, 'judgeSessions', user.uid);
  const judgeEmail = clampStr(user.email || 'judge@draeven.app', 120);

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (snap.exists()) {
        tx.update(ref, {
          judgeName: cleanName,
          submittedCode: cleanCode,
          isActive: true,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(ref, {
          ownerId: user.uid,
          judgeEmail,
          judgeName: cleanName,
          submittedCode: cleanCode,
          isActive: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });

    return {
      ownerId: user.uid,
      judgeEmail,
      judgeName: cleanName,
      isActive: true,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    const codeMsg =
      error instanceof Error &&
      (error.message.toLowerCase().includes('permission') ||
        error.message.toLowerCase().includes('insufficient'))
        ? 'Kode Akses Judges salah, atau Mode Judges sedang dinonaktifkan oleh Admin.'
        : error instanceof Error
        ? error.message
        : 'Gagal memverifikasi Kode Akses Judges.';
    throw new Error(codeMsg);
  }
}

export async function deactivateJudgeSession(user: User): Promise<void> {
  try {
    const ref = doc(db, 'judgeSessions', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        isActive: false,
        updatedAt: serverTimestamp(),
      });
    }
  } catch {
    // Ignore transient sign-out error
  }
}

export async function fetchTraineeApplicationsForJudge(
  maxItems = 80
): Promise<TraineeJudgeViewRecord[]> {
  const path = 'auditionApplications';
  try {
    const q = query(
      collection(db, path),
      where('pathway', '==', 'trainee'),
      limit(Math.min(80, Math.max(1, maxItems)))
    );
    const snap = await getDocs(q);
    // Strip applicant PII (email, phone/contact, birthLine, follower accounts, admin notes) from Judge payload
    const rows: TraineeJudgeViewRecord[] = snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      const rawStatus = String(data.status || 'pending') as AuditionStatus;
      return {
        ownerId: String(data.ownerId || d.id),
        divisionChoice: String(data.divisionChoice || 'Vocal'),
        bandlabRoomUrl: String(data.bandlabRoomUrl || ''),
        realName: String(data.realName || 'Kandidat Trainee'),
        faceClaim: String(data.faceClaim || ''),
        experienceNote: String(data.experienceNote || ''),
        vocalSampleNote: String(data.vocalSampleNote || ''),
        attachedNameKey: String(data.attachedNameKey || ''),
        attachedCallName: String(data.attachedCallName || ''),
        attachedDominion: String(data.attachedDominion || ''),
        vocalRoleSnapshot: String(data.vocalRoleSnapshot || ''),
        hasSubmittedSample:
          typeof data.hasSubmittedSample === 'boolean'
            ? data.hasSubmittedSample
            : Boolean(
                (data.vocalSampleNote && String(data.vocalSampleNote).trim().length >= 3) ||
                  (data.bandlabRoomUrl && String(data.bandlabRoomUrl).trim().length >= 8)
              ),
        status: VALID_APP_STATUSES.has(rawStatus) ? rawStatus : 'pending',
        updatedAtMs: timestampToMs(data.updatedAt),
      };
    });
    rows.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
    return rows;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchTraineeSamplesForJudge(
  maxItems = 80
): Promise<AuditionSampleRecord[]> {
  const path = 'auditionSamples';
  try {
    const q = query(
      collection(db, path),
      where('pathway', '==', 'trainee'),
      limit(Math.min(80, Math.max(1, maxItems)))
    );
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) =>
      parseSampleDoc(d.id, d.data() as Record<string, unknown>)
    );
    return sortSamples(rows);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllJudgeEvaluations(
  maxItems = 150
): Promise<JudgeEvaluationRecord[]> {
  const path = 'judgeEvaluations';
  try {
    const q = query(
      collection(db, path),
      limit(Math.min(150, Math.max(1, maxItems)))
    );
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) =>
      parseJudgeEvaluationDoc(d.id, d.data() as Record<string, unknown>)
    );
    rows.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
    return rows;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitJudgeEvaluation(
  user: User,
  judgeName: string,
  payload: {
    applicantOwnerId: string;
    applicantName: string;
    applicantDivision: string;
    techniqueScore: number;
    rhythmPitchScore: number;
    expressionScore: number;
    recommendation: JudgeRecommendation;
    feedbackNote: string;
  }
): Promise<JudgeEvaluationRecord> {
  const clampScore = (val: number) =>
    Math.max(1, Math.min(100, Math.round(Number.isFinite(val) ? val : 75)));

  const techniqueScore = clampScore(payload.techniqueScore);
  const rhythmPitchScore = clampScore(payload.rhythmPitchScore);
  const expressionScore = clampScore(payload.expressionScore);
  const averageScore =
    Math.round(((techniqueScore + rhythmPitchScore + expressionScore) / 3) * 10) / 10;

  const evalId = `${payload.applicantOwnerId}__${user.uid}`;
  const path = `judgeEvaluations/${evalId}`;
  const ref = doc(db, 'judgeEvaluations', evalId);

  const cleanJudgeName = clampStr(judgeName || user.displayName || 'Coach DRAEVEN', 48);
  const cleanApplicantName = clampStr(payload.applicantName || 'Trainee', 64);
  const cleanDivision = clampStr(payload.applicantDivision || 'Vocal', 40);
  const cleanNote = clampStr(payload.feedbackNote || '', 500);
  const cleanRec: JudgeRecommendation = VALID_JUDGE_RECOMMENDATIONS.has(payload.recommendation)
    ? payload.recommendation
    : 'pertimbangkan';

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      const baseFields = {
        id: evalId,
        applicantOwnerId: payload.applicantOwnerId,
        applicantName: cleanApplicantName,
        applicantDivision: cleanDivision,
        judgeUid: user.uid,
        judgeName: cleanJudgeName,
        techniqueScore,
        rhythmPitchScore,
        expressionScore,
        averageScore,
        recommendation: cleanRec,
        feedbackNote: cleanNote,
        updatedAt: serverTimestamp(),
      };
      if (snap.exists()) {
        tx.update(ref, baseFields);
      } else {
        tx.set(ref, {
          ...baseFields,
          createdAt: serverTimestamp(),
        });
      }
    });

    return {
      id: evalId,
      applicantOwnerId: payload.applicantOwnerId,
      applicantName: cleanApplicantName,
      applicantDivision: cleanDivision,
      judgeUid: user.uid,
      judgeName: cleanJudgeName,
      techniqueScore,
      rhythmPitchScore,
      expressionScore,
      averageScore,
      recommendation: cleanRec,
      feedbackNote: cleanNote,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// =====================================================================
// PUBLIC REGISTRATION STATUS TOGGLE (/siteSettings/publicConfig)
// =====================================================================

export interface PublicSiteConfigRecord {
  isRegistrationOpen: boolean;
  isTraineeOpen: boolean;
  isStaffOpen: boolean;
  isEditorOpen: boolean;
  closedMessage: string;
  updatedBy: string;
  updatedAtMs: number;
}

export const DEFAULT_CLOSED_MESSAGE =
  "Pendaftaran audisi pada jalur ini sedang ditutup sementara. Pantau pengumuman resmi untuk jadwal gelombang berikutnya.";

export async function fetchPublicSiteConfig(): Promise<PublicSiteConfigRecord> {
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'publicConfig'));
    if (!snap.exists()) {
      return {
        isRegistrationOpen: true,
        isTraineeOpen: true,
        isStaffOpen: true,
        isEditorOpen: true,
        closedMessage: DEFAULT_CLOSED_MESSAGE,
        updatedBy: ADMIN_EMAIL,
        updatedAtMs: 0,
      };
    }
    const data = snap.data();
    const legacyOpen =
      typeof data.isRegistrationOpen === 'boolean' ? data.isRegistrationOpen : true;
    const isTraineeOpen =
      typeof data.isTraineeOpen === 'boolean' ? data.isTraineeOpen : legacyOpen;
    const isStaffOpen =
      typeof data.isStaffOpen === 'boolean' ? data.isStaffOpen : legacyOpen;
    const isEditorOpen =
      typeof data.isEditorOpen === 'boolean' ? data.isEditorOpen : legacyOpen;

    return {
      isRegistrationOpen: isTraineeOpen || isStaffOpen || isEditorOpen,
      isTraineeOpen,
      isStaffOpen,
      isEditorOpen,
      closedMessage: String(data.closedMessage || DEFAULT_CLOSED_MESSAGE),
      updatedBy: String(data.updatedBy || ADMIN_EMAIL),
      updatedAtMs: timestampToMs(data.updatedAt),
    };
  } catch {
    return {
      isRegistrationOpen: true,
      isTraineeOpen: true,
      isStaffOpen: true,
      isEditorOpen: true,
      closedMessage: DEFAULT_CLOSED_MESSAGE,
      updatedBy: ADMIN_EMAIL,
      updatedAtMs: 0,
    };
  }
}

export async function savePublicSiteConfig(
  adminUser: User,
  payload: {
    isTraineeOpen: boolean;
    isStaffOpen: boolean;
    isEditorOpen: boolean;
    closedMessage: string;
  }
): Promise<PublicSiteConfigRecord> {
  const ref = doc(db, 'siteSettings', 'publicConfig');
  const path = 'siteSettings/publicConfig';
  const cleanMessage = clampStr(payload.closedMessage || DEFAULT_CLOSED_MESSAGE, 320);
  const updatedBy = clampStr(adminUser.email || ADMIN_EMAIL, 120);
  const isTraineeOpen = Boolean(payload.isTraineeOpen);
  const isStaffOpen = Boolean(payload.isStaffOpen);
  const isEditorOpen = Boolean(payload.isEditorOpen);
  const isRegistrationOpen = isTraineeOpen || isStaffOpen || isEditorOpen;

  const docPayload = {
    isRegistrationOpen,
    isTraineeOpen,
    isStaffOpen,
    isEditorOpen,
    closedMessage: cleanMessage,
    updatedBy,
    updatedAt: serverTimestamp(),
  };

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (snap.exists()) {
        tx.update(ref, docPayload);
      } else {
        tx.set(ref, docPayload);
      }
    });
    return {
      isRegistrationOpen,
      isTraineeOpen,
      isStaffOpen,
      isEditorOpen,
      closedMessage: cleanMessage,
      updatedBy,
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// =====================================================================
// MEMBER ACCESS CODE GATE (/siteSettings/memberAccess + /memberSessions)
// =====================================================================

export interface MemberAccessSettingsRecord {
  isEnabled: boolean;
  memberCode: string;
  codeVersion: number;
  note: string;
  updatedBy: string;
  updatedAtMs: number;
}

export interface MemberGateMetaRecord {
  isEnabled: boolean;
  codeVersion: number;
  configured: boolean;
  updatedAtMs: number;
}

export interface MemberSessionRecord {
  ownerId: string;
  memberEmail: string;
  memberName: string;
  codeVersion: number;
  isActive: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export async function fetchPublicMemberGateMeta(): Promise<MemberGateMetaRecord> {
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'memberGateMeta'));
    if (!snap.exists()) {
      return {
        isEnabled: false,
        codeVersion: 1,
        configured: false,
        updatedAtMs: 0,
      };
    }
    const data = snap.data();
    return {
      isEnabled: Boolean(data.isEnabled),
      codeVersion: Math.max(1, Number(data.codeVersion || 1)),
      configured: true,
      updatedAtMs: timestampToMs(data.updatedAt),
    };
  } catch {
    return {
      isEnabled: false,
      codeVersion: 1,
      configured: false,
      updatedAtMs: 0,
    };
  }
}

export async function fetchMemberAccessSettings(): Promise<MemberAccessSettingsRecord | null> {
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'memberAccess'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      isEnabled: Boolean(data.isEnabled),
      memberCode: String(data.memberCode || ''),
      codeVersion: Math.max(1, Number(data.codeVersion || 1)),
      note: String(data.note || ''),
      updatedBy: String(data.updatedBy || ADMIN_EMAIL),
      updatedAtMs: timestampToMs(data.updatedAt),
    };
  } catch {
    return null;
  }
}

export async function saveMemberAccessSettings(
  adminUser: User,
  payload: {
    isEnabled: boolean;
    memberCode: string;
    note?: string;
  }
): Promise<MemberAccessSettingsRecord> {
  const cleanCode = clampStr(payload.memberCode, 48);
  const cleanNote = clampStr(payload.note || '', 200);

  if (cleanCode.length < 4) {
    throw new Error('Kode Akses Member minimal 4 karakter.');
  }

  const accessRef = doc(db, 'siteSettings', 'memberAccess');
  const metaRef = doc(db, 'siteSettings', 'memberGateMeta');
  const path = 'siteSettings/memberAccess';
  const updatedBy = clampStr(adminUser.email || ADMIN_EMAIL, 120);
  const isEnabled = Boolean(payload.isEnabled);

  let nextVersion = 1;

  try {
    await runTransaction(db, async (tx) => {
      const accessSnap = await tx.get(accessRef);
      const metaSnap = await tx.get(metaRef);

      if (accessSnap.exists()) {
        const existingData = accessSnap.data();
        const currentVer = Math.max(1, Number(existingData.codeVersion || 1));
        nextVersion =
          String(existingData.memberCode || '') !== cleanCode
            ? currentVer + 1
            : currentVer;
        tx.update(accessRef, {
          isEnabled,
          memberCode: cleanCode,
          codeVersion: nextVersion,
          note: cleanNote,
          updatedBy,
          updatedAt: serverTimestamp(),
        });
      } else {
        nextVersion = 1;
        tx.set(accessRef, {
          isEnabled,
          memberCode: cleanCode,
          codeVersion: nextVersion,
          note: cleanNote,
          updatedBy,
          updatedAt: serverTimestamp(),
        });
      }

      if (metaSnap.exists()) {
        tx.update(metaRef, {
          isEnabled,
          codeVersion: nextVersion,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(metaRef, {
          isEnabled,
          codeVersion: nextVersion,
          updatedAt: serverTimestamp(),
        });
      }
    });

    return {
      isEnabled,
      memberCode: cleanCode,
      codeVersion: nextVersion,
      note: cleanNote,
      updatedBy,
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchAllMemberSessions(): Promise<MemberSessionRecord[]> {
  const path = 'memberSessions';
  try {
    const q = query(collection(db, path), limit(80));
    const snap = await getDocs(q);
    const rows: MemberSessionRecord[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        ownerId: String(data.ownerId || d.id),
        memberEmail: String(data.memberEmail || ''),
        memberName: String(data.memberName || 'Member DRAEVEN'),
        codeVersion: Math.max(1, Number(data.codeVersion || 1)),
        isActive: Boolean(data.isActive),
        createdAtMs: timestampToMs(data.createdAt),
        updatedAtMs: timestampToMs(data.updatedAt),
      };
    });
    rows.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
    return rows;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function revokeMemberSession(userId: string): Promise<void> {
  const path = `memberSessions/${userId}`;
  try {
    await updateDoc(doc(db, 'memberSessions', userId), {
      isActive: false,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchMyMemberSession(
  uid: string,
  metaOverride?: MemberGateMetaRecord
): Promise<MemberSessionRecord | null> {
  try {
    const meta = metaOverride || (await fetchPublicMemberGateMeta());
    if (!meta.configured || !meta.isEnabled) return null;

    const snap = await getDoc(doc(db, 'memberSessions', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    const sessionVer = Math.max(1, Number(data.codeVersion || 1));
    if (!data.isActive || sessionVer !== meta.codeVersion) {
      return null;
    }

    return {
      ownerId: String(data.ownerId || uid),
      memberEmail: String(data.memberEmail || ''),
      memberName: String(data.memberName || 'Member DRAEVEN'),
      codeVersion: sessionVer,
      isActive: true,
      createdAtMs: timestampToMs(data.createdAt),
      updatedAtMs: timestampToMs(data.updatedAt),
    };
  } catch {
    return null;
  }
}

export async function activateMemberSession(
  user: User,
  payload: {
    memberName: string;
    code: string;
  }
): Promise<MemberSessionRecord> {
  const cleanName = clampStr(payload.memberName || user.displayName || 'Member DRAEVEN', 48);
  const cleanCode = clampStr(payload.code, 48);

  if (cleanName.length < 2) {
    throw new Error('Nama panggilan member minimal 2 karakter.');
  }
  if (cleanCode.length < 4) {
    throw new Error('Masukkan Kode Akses Member minimal 4 karakter.');
  }

  const meta = await fetchPublicMemberGateMeta();
  if (!meta.configured || !meta.isEnabled) {
    throw new Error(
      'Gerbang akses Member sedang dinonaktifkan atau kode belum diatur oleh Admin.'
    );
  }

  const ref = doc(db, 'memberSessions', user.uid);
  const memberEmail = clampStr(user.email || 'member@draeven.app', 120);

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (snap.exists()) {
        tx.update(ref, {
          memberName: cleanName,
          submittedCode: cleanCode,
          codeVersion: meta.codeVersion,
          isActive: true,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(ref, {
          ownerId: user.uid,
          memberEmail,
          memberName: cleanName,
          submittedCode: cleanCode,
          codeVersion: meta.codeVersion,
          isActive: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });

    return {
      ownerId: user.uid,
      memberEmail,
      memberName: cleanName,
      codeVersion: meta.codeVersion,
      isActive: true,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    const msg =
      error instanceof Error &&
      (error.message.toLowerCase().includes('permission') ||
        error.message.toLowerCase().includes('insufficient'))
        ? 'Kode Akses Member salah, sudah diubah oleh Admin, atau sedang dikunci.'
        : error instanceof Error
        ? error.message
        : 'Gagal memverifikasi Kode Akses Member.';
    throw new Error(msg);
  }
}

export async function deactivateMemberSession(user: User): Promise<void> {
  try {
    const ref = doc(db, 'memberSessions', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        isActive: false,
        updatedAt: serverTimestamp(),
      });
    }
  } catch {
    // Ignore transient sign-out error
  }
}

// =====================================================================
// PUBLIC IMAGE UPLOADER & RESOLVER (/publicMediaBlobs/{mediaId})
// =====================================================================

const publicMediaCache = new Map<string, string>();
const inFlightMediaFetches = new Map<string, Promise<string>>();

async function compressImageFileForFirestore(file: File): Promise<{
  mimeType: string;
  dataBase64: string;
}> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Pilih file gambar (JPG, PNG, atau WebP).');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Ukuran file gambar maksimal 15 MB sebelum kompresi.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      el.src = objectUrl;
    });

    const attempts: Array<{ maxDim: number; mime: string; quality: number }> = [
      { maxDim: 1280, mime: 'image/webp', quality: 0.84 },
      { maxDim: 1280, mime: 'image/jpeg', quality: 0.82 },
      { maxDim: 1024, mime: 'image/jpeg', quality: 0.72 },
      { maxDim: 820, mime: 'image/jpeg', quality: 0.62 },
    ];

    for (const attempt of attempts) {
      const scale = Math.min(1, attempt.maxDim / Math.max(img.width || 1, img.height || 1));
      const w = Math.max(1, Math.round((img.width || 1) * scale));
      const h = Math.max(1, Math.round((img.height || 1) * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas tidak tersedia di browser ini.');
      ctx.drawImage(img, 0, 0, w, h);

      const dataUrl = canvas.toDataURL(attempt.mime, attempt.quality);
      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx === -1) continue;
      const header = dataUrl.slice(0, commaIdx);
      const actualMime = header.match(/^data:([^;]+);base64$/)?.[1] || attempt.mime;
      const base64 = dataUrl.slice(commaIdx + 1);
      if (base64.length >= 10 && base64.length <= 680000) {
        return { mimeType: actualMime, dataBase64: base64 };
      }
    }

    throw new Error('Gambar masih terlalu besar setelah kompresi. Gunakan gambar beresolusi lebih kecil.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function uploadPublicImageFile(
  adminUser: User,
  file: File
): Promise<string> {
  const { mimeType, dataBase64 } = await compressImageFileForFirestore(file);
  const mediaId = `pubimg_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
  const path = `publicMediaBlobs/${mediaId}`;

  try {
    await setDoc(doc(db, 'publicMediaBlobs', mediaId), {
      id: mediaId,
      ownerId: adminUser.uid,
      mimeType,
      dataBase64,
      createdAt: serverTimestamp(),
    });
    const uri = `publicblob://${mediaId}`;
    publicMediaCache.set(uri, `data:${mimeType};base64,${dataBase64}`);
    return uri;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchPublicMediaDataUrl(mediaUrl: string): Promise<string> {
  const trimmed = (mediaUrl || '').trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('data:')
  ) {
    return trimmed;
  }
  if (!trimmed.startsWith('publicblob://')) {
    return '';
  }

  const cached = publicMediaCache.get(trimmed);
  if (cached) return cached;

  const existingPromise = inFlightMediaFetches.get(trimmed);
  if (existingPromise) return existingPromise;

  const mediaId = trimmed.replace('publicblob://', '').trim();
  if (!/^[a-zA-Z0-9_-]{4,128}$/.test(mediaId)) return '';

  const promise = (async () => {
    try {
      const snap = await getDoc(doc(db, 'publicMediaBlobs', mediaId));
      if (!snap.exists()) return '';
      const data = snap.data();
      const mimeType = String(data.mimeType || 'image/jpeg');
      const base64 = String(data.dataBase64 || '');
      if (!base64) return '';
      const dataUrl = `data:${mimeType};base64,${base64}`;
      publicMediaCache.set(trimmed, dataUrl);
      return dataUrl;
    } catch {
      return '';
    } finally {
      inFlightMediaFetches.delete(trimmed);
    }
  })();

  inFlightMediaFetches.set(trimmed, promise);
  return promise;
}

// =====================================================================
// BLACKLIST SYSTEM (/blacklistedUsers/{targetId})
// =====================================================================

export interface BlacklistedUserRecord {
  targetId: string;
  ownerId: string;
  email: string;
  realName: string;
  reason: string;
  blacklistedBy: string;
  createdAtMs: number;
}

export async function checkIsUserBlacklisted(
  uid: string,
  email?: string | null
): Promise<BlacklistedUserRecord | null> {
  const parseEntry = (id: string, data: Record<string, unknown>): BlacklistedUserRecord => ({
    targetId: String(data.targetId || id),
    ownerId: String(data.ownerId || ''),
    email: String(data.email || ''),
    realName: String(data.realName || ''),
    reason: String(data.reason || 'Akun diblokir oleh manajemen DRAEVEN.'),
    blacklistedBy: String(data.blacklistedBy || ADMIN_EMAIL),
    createdAtMs: timestampToMs(data.createdAt),
  });

  try {
    const uidSnap = await getDoc(doc(db, 'blacklistedUsers', uid));
    if (uidSnap.exists()) {
      return parseEntry(uidSnap.id, uidSnap.data() as Record<string, unknown>);
    }
    const cleanEmail = (email || '').trim().toLowerCase();
    if (cleanEmail && EMAIL_REGEX.test(cleanEmail)) {
      const emailSnap = await getDoc(doc(db, 'blacklistedUsers', cleanEmail));
      if (emailSnap.exists()) {
        return parseEntry(emailSnap.id, emailSnap.data() as Record<string, unknown>);
      }
    }
    return null;
  } catch {
    return null;
  }
}

export async function fetchBlacklistedUsers(
  maxItems = 80
): Promise<BlacklistedUserRecord[]> {
  const path = 'blacklistedUsers';
  try {
    const q = query(collection(db, path), limit(Math.min(120, Math.max(1, maxItems))));
    const snap = await getDocs(q);
    const rows: BlacklistedUserRecord[] = snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        targetId: String(data.targetId || d.id),
        ownerId: String(data.ownerId || ''),
        email: String(data.email || ''),
        realName: String(data.realName || ''),
        reason: String(data.reason || 'Diblokir oleh Admin'),
        blacklistedBy: String(data.blacklistedBy || ADMIN_EMAIL),
        createdAtMs: timestampToMs(data.createdAt),
      };
    });
    rows.sort((a, b) => b.createdAtMs - a.createdAtMs);
    return rows;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function blacklistUserAccount(
  adminUser: User,
  payload: {
    ownerId?: string;
    email?: string;
    realName?: string;
    reason: string;
    applicationToPurge?: AuditionApplicationRecord;
  }
): Promise<BlacklistedUserRecord> {
  const cleanOwnerId = clampStr(payload.ownerId || '', 128);
  const cleanEmail = (payload.email || '').trim().toLowerCase().slice(0, 120);
  const targetId = cleanOwnerId || cleanEmail;
  if (!targetId) {
    throw new Error('UID atau Email target wajib diisi untuk memblacklist akun.');
  }

  const cleanReason = clampStr(payload.reason || 'Melanggar ketentuan audisi DRAEVEN.', 240);
  const cleanName = clampStr(payload.realName || cleanEmail || targetId, 64);
  const blacklistedBy = clampStr(adminUser.email || ADMIN_EMAIL, 120);
  const path = `blacklistedUsers/${targetId}`;

  try {
    await setDoc(doc(db, 'blacklistedUsers', targetId), {
      targetId,
      ownerId: cleanOwnerId,
      email: cleanEmail,
      realName: cleanName,
      reason: cleanReason,
      blacklistedBy,
      createdAt: serverTimestamp(),
    });

    if (payload.applicationToPurge) {
      await deleteAuditionApplicationFull(payload.applicationToPurge);
    }

    return {
      targetId,
      ownerId: cleanOwnerId,
      email: cleanEmail,
      realName: cleanName,
      reason: cleanReason,
      blacklistedBy,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function unblacklistUserAccount(targetId: string): Promise<void> {
  const path = `blacklistedUsers/${targetId}`;
  try {
    await deleteDoc(doc(db, 'blacklistedUsers', targetId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// =====================================================================
// DRAEVEN GROUP / UNIT PROFILES (/unitProfiles/{unitId})
// =====================================================================

export interface UnitProfileRecord {
  id: string;
  name: string;
  musicConcept: string;
  activityStatus: string;
  dominionSlug: string;
  imageUrl: string;
  membersText: string;
  historyText: string;
  socialUrl: string;
  secondarySocialUrl: string;
  createdBy: string;
  createdAtMs: number;
  updatedAtMs: number;
}

function parseUnitProfileDoc(
  id: string,
  data: Record<string, unknown>
): UnitProfileRecord {
  return {
    id: String(data.id || id),
    name: String(data.name || ''),
    musicConcept: String(data.musicConcept || ''),
    activityStatus: String(data.activityStatus || 'Active'),
    dominionSlug: String(data.dominionSlug || ''),
    imageUrl: String(data.imageUrl || ''),
    membersText: String(data.membersText || ''),
    historyText: String(data.historyText || ''),
    socialUrl: String(data.socialUrl || ''),
    secondarySocialUrl: String(data.secondarySocialUrl || ''),
    createdBy: String(data.createdBy || ADMIN_EMAIL),
    createdAtMs: timestampToMs(data.createdAt),
    updatedAtMs: timestampToMs(data.updatedAt),
  };
}

export async function fetchUnitProfiles(maxItems = 40): Promise<UnitProfileRecord[]> {
  const path = 'unitProfiles';
  try {
    const q = query(collection(db, path), limit(Math.min(60, Math.max(1, maxItems))));
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) =>
      parseUnitProfileDoc(d.id, d.data() as Record<string, unknown>)
    );
    rows.sort((a, b) => b.createdAtMs - a.createdAtMs);
    return rows;
  } catch {
    return [];
  }
}

export async function saveUnitProfile(
  adminUser: User,
  payload: {
    id?: string;
    name: string;
    musicConcept: string;
    activityStatus: string;
    dominionSlug?: string;
    imageUrl?: string;
    membersText: string;
    historyText: string;
    socialUrl?: string;
    secondarySocialUrl?: string;
  }
): Promise<UnitProfileRecord> {
  const cleanName = clampStr(payload.name, 80);
  const cleanConcept = clampStr(payload.musicConcept, 240);
  const cleanStatus = clampStr(payload.activityStatus || 'Active', 64);

  if (cleanName.length < 2) {
    throw new Error('Nama grup/unit minimal 2 karakter.');
  }
  if (cleanConcept.length < 2) {
    throw new Error('Konsep musik / identitas unit minimal 2 karakter.');
  }

  const slugBase = cleanName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  const id =
    payload.id && /^[a-zA-Z0-9_-]{2,128}$/.test(payload.id)
      ? payload.id
      : `unit_${slugBase || 'group'}_${Date.now().toString().slice(-5)}`;

  const cleanImageUrl = sanitizePublicImageUrl(payload.imageUrl);
  const cleanSocialUrl = sanitizeOptionalHttpsUrl(payload.socialUrl);
  const cleanSecondaryUrl = sanitizeOptionalHttpsUrl(payload.secondarySocialUrl);
  const cleanDom =
    payload.dominionSlug && VALID_DOMINIONS.has(payload.dominionSlug as DominionSlug)
      ? payload.dominionSlug
      : '';

  const path = `unitProfiles/${id}`;
  const ref = doc(db, 'unitProfiles', id);
  const createdBy = clampStr(adminUser.email || ADMIN_EMAIL, 120);

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      const mutableFields = {
        name: cleanName,
        musicConcept: cleanConcept,
        activityStatus: cleanStatus,
        dominionSlug: cleanDom,
        imageUrl: cleanImageUrl,
        membersText: clampStr(payload.membersText || '', 800),
        historyText: clampStr(payload.historyText || '', 1000),
        socialUrl: cleanSocialUrl,
        secondarySocialUrl: cleanSecondaryUrl,
        updatedAt: serverTimestamp(),
      };
      if (snap.exists()) {
        tx.update(ref, mutableFields);
      } else {
        tx.set(ref, {
          id,
          ...mutableFields,
          createdBy,
          createdAt: serverTimestamp(),
        });
      }
    });

    const fresh = await getDoc(ref);
    if (fresh.exists()) {
      return parseUnitProfileDoc(fresh.id, fresh.data() as Record<string, unknown>);
    }
    return {
      id,
      name: cleanName,
      musicConcept: cleanConcept,
      activityStatus: cleanStatus,
      dominionSlug: cleanDom,
      imageUrl: cleanImageUrl,
      membersText: clampStr(payload.membersText || '', 800),
      historyText: clampStr(payload.historyText || '', 1000),
      socialUrl: cleanSocialUrl,
      secondarySocialUrl: cleanSecondaryUrl,
      createdBy,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteUnitProfile(unitId: string): Promise<void> {
  const path = `unitProfiles/${unitId}`;
  try {
    await deleteDoc(doc(db, 'unitProfiles', unitId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// =====================================================================
// BUKU DATA ANGGOTA TETAP (/officialDataBook/{memberId})
// =====================================================================

export type OfficialRoleGroup = 'idol' | 'petinggi' | 'staff' | 'trainee';

const VALID_OFFICIAL_ROLE_GROUPS = new Set<OfficialRoleGroup>([
  'idol',
  'petinggi',
  'staff',
  'trainee',
]);

export interface OfficialMemberEntryRecord {
  id: string;
  ownerId: string;
  realName: string;
  callName: string;
  faceClaim: string;
  birthLine: string;
  contactHandle: string;
  applicantEmail: string;
  roleGroup: OfficialRoleGroup;
  divisionOrPosition: string;
  unitName: string;
  genText: string;
  attachedNameKey: string;
  notes: string;
  joinedAtLabel: string;
  createdAtMs: number;
  updatedAtMs: number;
}

function parseOfficialMemberDoc(
  id: string,
  data: Record<string, unknown>
): OfficialMemberEntryRecord {
  const rawRole = String(data.roleGroup || 'trainee') as OfficialRoleGroup;
  return {
    id: String(data.id || id),
    ownerId: String(data.ownerId || ''),
    realName: String(data.realName || ''),
    callName: String(data.callName || ''),
    faceClaim: String(data.faceClaim || ''),
    birthLine: String(data.birthLine || ''),
    contactHandle: String(data.contactHandle || ''),
    applicantEmail: String(data.applicantEmail || ''),
    roleGroup: VALID_OFFICIAL_ROLE_GROUPS.has(rawRole) ? rawRole : 'trainee',
    divisionOrPosition: String(data.divisionOrPosition || ''),
    unitName: String(data.unitName || ''),
    genText: String(data.genText || ''),
    attachedNameKey: String(data.attachedNameKey || ''),
    notes: String(data.notes || ''),
    joinedAtLabel: String(data.joinedAtLabel || ''),
    createdAtMs: timestampToMs(data.createdAt),
    updatedAtMs: timestampToMs(data.updatedAt),
  };
}

export async function fetchOfficialDataBook(
  maxItems = 150
): Promise<OfficialMemberEntryRecord[]> {
  const path = 'officialDataBook';
  try {
    const q = query(collection(db, path), limit(Math.min(200, Math.max(1, maxItems))));
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) =>
      parseOfficialMemberDoc(d.id, d.data() as Record<string, unknown>)
    );
    rows.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
    return rows;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertOfficialMemberEntry(payload: {
  id?: string;
  ownerId?: string;
  realName: string;
  callName?: string;
  faceClaim?: string;
  birthLine?: string;
  contactHandle?: string;
  applicantEmail?: string;
  roleGroup: OfficialRoleGroup;
  divisionOrPosition?: string;
  unitName?: string;
  genText?: string;
  attachedNameKey?: string;
  notes?: string;
  joinedAtLabel?: string;
}): Promise<OfficialMemberEntryRecord> {
  const cleanRealName = clampStr(payload.realName, 64);
  if (cleanRealName.length < 2) {
    throw new Error('Nama anggota minimal 2 karakter.');
  }

  const id =
    payload.id && /^[a-zA-Z0-9_-]{2,128}$/.test(payload.id)
      ? payload.id
      : `member_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;

  const cleanOwnerId = (payload.ownerId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const safeRole: OfficialRoleGroup = VALID_OFFICIAL_ROLE_GROUPS.has(payload.roleGroup)
    ? payload.roleGroup
    : 'trainee';
  const cleanKey = (payload.attachedNameKey || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '')
    .slice(0, 64);

  const joinedLabel =
    clampStr(payload.joinedAtLabel || '', 40) ||
    new Date().toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

  const path = `officialDataBook/${id}`;
  const ref = doc(db, 'officialDataBook', id);

  const mutableFields = {
    ownerId: cleanOwnerId,
    realName: cleanRealName,
    callName: clampStr(payload.callName || '', 64),
    faceClaim: clampStr(payload.faceClaim || '', 64),
    birthLine: clampStr(payload.birthLine || '', 16),
    contactHandle: clampStr(payload.contactHandle || '', 64),
    applicantEmail: clampStr(payload.applicantEmail || '', 120),
    roleGroup: safeRole,
    divisionOrPosition: clampStr(payload.divisionOrPosition || '', 80),
    unitName: clampStr(payload.unitName || '', 80),
    genText: clampStr(payload.genText || '', 24),
    attachedNameKey: cleanKey,
    notes: clampStr(payload.notes || '', 320),
    joinedAtLabel: joinedLabel,
    updatedAt: serverTimestamp(),
  };

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (snap.exists()) {
        tx.update(ref, mutableFields);
      } else {
        tx.set(ref, {
          id,
          ...mutableFields,
          createdAt: serverTimestamp(),
        });
      }
    });

    return {
      id,
      ...mutableFields,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteOfficialMemberEntry(memberId: string): Promise<void> {
  const path = `officialDataBook/${memberId}`;
  try {
    await deleteDoc(doc(db, 'officialDataBook', memberId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}


