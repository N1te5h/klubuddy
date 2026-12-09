/**
 * Security Rules Verification Spec for KLU Buddy (Dirty Dozen Adversarial Suite)
 * Verifies all 12 adversarial payloads fail against firestore.rules invariants.
 */
export const dirtyDozenCases = [
  { name: 'Unauthenticated read /users/u1', path: '/users/u1', op: 'get', auth: null, expected: 'PERMISSION_DENIED' },
  { name: 'Cross-user PII read /users/u1 by u2', path: '/users/u1', op: 'get', auth: { uid: 'u2', email_verified: true }, expected: 'PERMISSION_DENIED' },
  { name: 'Shadow update adding isAdmin', path: '/users/u1', op: 'update', auth: { uid: 'u1', email_verified: true }, payload: { isAdmin: true }, expected: 'PERMISSION_DENIED' },
  { name: 'Unverified email user create', path: '/users/u1', op: 'create', auth: { uid: 'u1', email_verified: false }, expected: 'PERMISSION_DENIED' },
  { name: 'Identity spoofing uid mismatch', path: '/users/u1', op: 'create', auth: { uid: 'u1', email_verified: true }, payload: { uid: 'u2' }, expected: 'PERMISSION_DENIED' },
  { name: 'Oversized path ID poisoning', path: `/users/${'a'.repeat(200)}/subjects/s1`, op: 'create', auth: { uid: 'u1', email_verified: true }, expected: 'PERMISSION_DENIED' },
  { name: 'Spoofed ownerId in subject', path: '/users/u1/subjects/s1', op: 'create', auth: { uid: 'u1', email_verified: true }, payload: { ownerId: 'u2' }, expected: 'PERMISSION_DENIED' },
  { name: 'Forged createdAt timestamp', path: '/users/u1', op: 'create', auth: { uid: 'u1', email_verified: true }, payload: { createdAt: '1999-01-01T00:00:00Z' }, expected: 'PERMISSION_DENIED' },
  { name: 'Mutating immutable createdAt on update', path: '/users/u1', op: 'update', auth: { uid: 'u1', email_verified: true }, payload: { createdAt: 'request.time' }, expected: 'PERMISSION_DENIED' },
  { name: 'Invalid slotType enum in timetable', path: '/users/u1/timetable/t1', op: 'create', auth: { uid: 'u1', email_verified: true }, payload: { slotType: 'party' }, expected: 'PERMISSION_DENIED' },
  { name: 'Wrong-type presentCount string', path: '/users/u1/subjects/s1', op: 'create', auth: { uid: 'u1', email_verified: true }, payload: { presentCount: '100' }, expected: 'PERMISSION_DENIED' },
  { name: 'Cross-user list query /users/u2/friends', path: '/users/u2/friends', op: 'list', auth: { uid: 'u1', email_verified: true }, expected: 'PERMISSION_DENIED' }
];
