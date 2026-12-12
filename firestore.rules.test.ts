/**
 * Security test specification verifying that all Dirty Dozen adversarial
 * payloads are blocked by firestore.rules constraints.
 * Note: Intended for Firebase Emulator Suite (@firebase/rules-unit-testing).
 */

export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Unauthenticated create on fantasyRegistry', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Unverified admin email spoof on delete', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Identity spoofing ownerId mismatch', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Ghost field injection isVerified=true', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Path nameKey vs payload nameKey mismatch', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Oversized or malformed document ID poisoning', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Cross-owner overwrite of existing fantasyRegistry entry', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'String length overflow on nameMeaning (> 180 chars)', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Client-forged createdAt timestamp not equal to request.time', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Cross-user read on private traineeProfiles or rvnAuditionTakes', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Orphan activeNameKey reference not in fantasyRegistry', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Unscoped list query attempting to read private Chronicle entries', expected: 'PERMISSION_DENIED' },
  { id: 13, name: 'Blacklisted user or closed-track registration submission on auditionApplications', expected: 'PERMISSION_DENIED' },
  { id: 14, name: 'Non-admin read or write on officialDataBook or unitProfiles/publicMediaBlobs write', expected: 'PERMISSION_DENIED' },
  { id: 15, name: 'Non-admin read of siteSettings/memberAccess or memberSession activation with wrong codeVersion', expected: 'PERMISSION_DENIED' },
] as const;
