/**
 * Security Rules Verification Spec for KLEF Buddy & Study Hub (Dirty Dozen Adversarial Suite)
 * Verifies all 12 adversarial payloads fail against firestore.rules invariants.
 */
export const dirtyDozenCases = [
  { name: 'Unauthenticated read /users/u1', path: '/users/u1', op: 'get', auth: null, expected: 'PERMISSION_DENIED' },
  { name: 'Cross-user PII read /users/u1 by u2', path: '/users/u1', op: 'get', auth: { uid: 'u2', email_verified: true }, expected: 'PERMISSION_DENIED' },
  { name: 'Shadow update adding isAdmin', path: '/users/u1', op: 'update', auth: { uid: 'u1', email_verified: true }, payload: { isAdmin: true }, expected: 'PERMISSION_DENIED' },
  { name: 'Unverified email user create', path: '/users/u1', op: 'create', auth: { uid: 'u1', email_verified: false }, expected: 'PERMISSION_DENIED' },
  { name: 'Identity spoofing uid mismatch', path: '/users/u1', op: 'create', auth: { uid: 'u1', email_verified: true }, payload: { uid: 'u2' }, expected: 'PERMISSION_DENIED' },
  { name: 'Oversized path ID poisoning', path: `/users/${'a'.repeat(200)}/subjects/s1`, op: 'create', auth: { uid: 'u1', email_verified: true }, expected: 'PERMISSION_DENIED' },
  { name: 'Spoofed ownerId in bookmark', path: '/users/u1/bookmarks/p1', op: 'create', auth: { uid: 'u1', email_verified: true }, payload: { ownerId: 'u2' }, expected: 'PERMISSION_DENIED' },
  { name: 'Non-admin read of draft PYQ paper', path: '/pyqPapers/draft1', op: 'get', auth: { uid: 'u1', email: 'student@kluniversity.in', email_verified: true }, expected: 'PERMISSION_DENIED' },
  { name: 'Non-admin write/publish on /pyqPapers/p1', path: '/pyqPapers/p1', op: 'create', auth: { uid: 'u1', email: 'student@kluniversity.in', email_verified: true }, payload: { approvalStatus: 'approved', publicationStatus: 'published' }, expected: 'PERMISSION_DENIED' },
  { name: 'Privilege escalation creating /admins/u2', path: '/admins/u2', op: 'create', auth: { uid: 'u2', email: 'attacker@gmail.com', email_verified: true }, payload: { role: 'super_admin' }, expected: 'PERMISSION_DENIED' },
  { name: 'Non-admin read /auditLogs/log1', path: '/auditLogs/log1', op: 'get', auth: { uid: 'u1', email: 'student@kluniversity.in', email_verified: true }, expected: 'PERMISSION_DENIED' },
  { name: 'Report created pre-resolved or spoofed reporterUid', path: '/pyqReports/r1', op: 'create', auth: { uid: 'u1', email_verified: true }, payload: { reporterUid: 'u2', status: 'resolved' }, expected: 'PERMISSION_DENIED' }
];
