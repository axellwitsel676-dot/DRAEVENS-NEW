# Security Specification — DRAEVEN'S ENTERTAINMENT Global Chronicle & RVN Vocal Studio

## 1. Data Invariants
1. **Uniqueness & Identity Lock (`/fantasyRegistry/{nameKey}`)**:
   - Every claimed fantasy identity document ID `nameKey` MUST match `incoming().nameKey`, pass strict regex `^[a-z0-9\\-]+$` (4..64 chars), and never overwrite an existing document claimed by another user.
   - `ownerId` MUST strictly equal `request.auth.uid` on create and remain immutable on update.
   - Zero PII (`email`, `phone`, `address`, real legal name) is stored in `/fantasyRegistry`.
2. **Private Profile Ownership (`/traineeProfiles/{userId}`)**:
   - Document ID `userId` MUST equal `request.auth.uid`, and `ownerId` MUST equal `request.auth.uid`.
   - `activeNameKey` MUST reference an existing document in `/fantasyRegistry` owned by the same user (verified via `getAfter` or `exists`).
3. **RVN Vocal Take Telemetry (`/rvnAuditionTakes/{takeId}`)**:
   - Strictly readable, listable, creatable, updatable, and deletable only when `ownerId == request.auth.uid` (and `isAdmin()` override where permitted).
   - Numeric bounds strictly enforced (`medianPitchHz` 50..1200, `stabilityScore` 0..100, `durationSec` 0.5..600).
4. **Temporal & Verified Auth Integrity**:
   - All writes require `request.auth != null && request.auth.token.email_verified == true`.
   - `createdAt == request.time` on create; `createdAt == existing().createdAt` and `updatedAt == request.time` on update.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Create** on `/fantasyRegistry/kaelith-veyr` -> `request.auth == null`.
2. **Unverified Email Spoof** (`email: "ekagantengarya@gmail.com"`, `email_verified: false`) attempting admin delete or write.
3. **Identity Spoofing** (`ownerId: "victim-uid"` while signed in as `"attacker-uid"`).
4. **Ghost / Shadow Field Injection** adding `{ isAdmin: true, verifiedVip: true }` to `/fantasyRegistry/{nameKey}` create/update.
5. **Path-vs-Body Mismatch** writing doc ID `kaelith-veyr` with `nameKey: "other-name"`.
6. **ID Poisoning** using a 500-char or invalid-char document ID `/fantasyRegistry/../../admin$`.
7. **Overwrite Collision** trying to overwrite an existing `/fantasyRegistry/{nameKey}` owned by another UID via `create` or `update`.
8. **Type / Size Poisoning** setting `nameMeaning` to a 10KB string or boolean.
9. **Immutable Timestamp Tampering** forging `createdAt` to past date or changing `createdAt` during `update`.
10. **PII / Profile Cross-User Read** reading or listing `/traineeProfiles/{otherUid}` or `/rvnAuditionTakes` where `ownerId != request.auth.uid`.
11. **Orphan Profile Reference** creating `/traineeProfiles/{uid}` pointing `activeNameKey` to a non-existent `/fantasyRegistry` doc.
12. **Blanket Query Scraping** querying `/fantasyRegistry` without filtering `isPublicChronicle == true` when not the owner.
13. **Blacklisted & Closed-Gate Audition Bypass** attempting to create or edit `/auditionApplications/{uid}` while blacklisted in `/blacklistedUsers` or when the selected track in `/siteSettings/publicConfig` (`isTraineeOpen` / `isStaffOpen` / `isEditorOpen`) is `false`.
14. **Data Book PII Exposure** attempting non-admin read/write on `/officialDataBook` or non-admin write on `/unitProfiles` or `/publicMediaBlobs`.
15. **Member Code Gate Bypass** attempting to read `/siteSettings/memberAccess` as non-admin or activate `/memberSessions/{uid}` with a wrong `submittedCode` or stale `codeVersion`.

