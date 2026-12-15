# OTKru Firestore Security Specification

## 1. Data Invariants
1. A `UserProfile` at `/users/{userId}` may only be read, created, or updated by the authenticated, email-verified user whose `request.auth.uid == userId`. User listing (`list`) is strictly denied to prevent PII enumeration.
2. A `ShiftRecord` at `/users/{userId}/shifts/{shiftId}` cannot exist without a valid parent `UserProfile` document at `/users/{userId}` owned by the same user.
3. Every `ShiftRecord` must enforce `ownerId == request.auth.uid`, `id == shiftId`, and strict alphanumeric+dash/underscore ID validation (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
4. Timestamps (`createdAt`, `updatedAt`) are strictly validated against `request.time`. `createdAt`, `id`, `ownerId`, and `mode` are immutable once created.
5. Once a `ShiftRecord` reaches terminal status `completed`, no further updates are permitted (official claim slip immutability); users may only create new shifts or delete a record.

## 2. Dirty Dozen Adversarial Payloads
1. Unauthenticated read/write to `/users/user1/shifts/shift1`.
2. Unverified email (`email_verified: false`) attempting create on `/users/user1`.
3. Cross-user read/list/write (`auth.uid = attacker`, target `/users/victim/shifts/s1`).
4. ID poisoning with oversized/invalid path ID (`shiftId = "../../etc/passwd"` or 500 chars).
5. Shadow field injection on create (`{ ..., isAdmin: true }`).
6. Shadow field injection on update (`{ ..., role: "admin" }`).
7. Identity spoofing (`ownerId: "victim"` inside `/users/attacker/shifts/s1`).
8. Orphaned subcollection write before parent `/users/{uid}` exists.
9. Client-forged `createdAt` or `updatedAt` timestamp not equal to `request.time`.
10. Modifying immutable `createdAt`, `ownerId`, or `mode` on active shift update.
11. Updating a terminal `completed` shift record (`status == 'completed'`).
12. Value poisoning (`eventName` > 160 chars, negative `basePay`, or `endTimeMs <= startTimeMs` on `completed`).
