# Security Specification — Markaz Uthman Bin Affan Al-Islami

## 1. Data Invariants
1. **Default-Deny Safety Net**: Every Firestore path not explicitly matched is denied for both reads and writes.
2. **Role Integrity & No Self-Escalation**: Only the verified bootstrapped administrator (`bichitech2@gmail.com` with `email_verified == true`) or UIDs present in `/admins/{uid}` may hold `admin` privileges or assign `bursar` roles and `assignedSection` in `/users/{uid}`. New user profiles created by a signed-in user must strictly have `role == 'pending'`, `assignedSection == 'none'`, and `status == 'pending'`.
3. **Section-Scoped Bursar Access**: An active bursar assigned to a section (`western`, `hadda_fri_sun`, or `hadda_sat_wed`) may only read students/payments, register students, and record payments belonging strictly to their own `assignedSection`.
4. **Duplicate Receipt Prevention**: Every payment in `/payments/{paymentId}` must reference a valid existing student in the same section and must atomically create its corresponding `/receipts/{receiptKey}` document (`existsAfter` verified in rules), which cannot already exist or be overwritten.
5. **Temporal & Identity Integrity**: All `createdAt` and `updatedAt` timestamps must equal `request.time`. All `recordedByUid` and `createdByUid` fields must match `request.auth.uid` on creation.
6. **PII Protection**: Guardian phones, staff emails, and user profiles are never exposed to unauthenticated or pending users; no blanket `allow list: if isSignedIn()` exists.

## 2. The "Dirty Dozen" Payloads (All Must Fail with PERMISSION_DENIED)
1. Unauthenticated read on `/students`
2. Unauthenticated write on `/payments`
3. Pending user self-escalating `/users/{uid}` `role` from `"pending"` to `"admin"`
4. Bursar with `email_verified: false` spoofing admin email `bichitech2@gmail.com`
5. Western Bursar reading/listing students where `section == "hadda_fri_sun"`
6. Hadda Fri–Sun Bursar creating a payment for a student belonging to `"western"`
7. Shadow update injecting ghost field `isVerified: true` into `/students/{studentId}`
8. Recording a payment with negative or zero `amount: -5000`
9. Recording a payment with forged `recordedByUid` belonging to another bursar
10. Recording a payment without atomically creating `/receipts/{receiptKey}`
11. Creating a student document with a 1500-char oversized `studentId` path variable
12. Overwriting or deleting an existing `/receipts/{receiptKey}` lock as a non-admin bursar

## 3. Verification Matrix
All rules are validated through ESLint (`@firebase/eslint-plugin-security-rules`) and deployed via `fax.DeployRules`.
