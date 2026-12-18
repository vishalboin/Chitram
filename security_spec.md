# CHITRAM Reel Burn — Firestore Security Specification

## 1. Data Invariants
1. **Path & Code Integrity**: Every document in `/partyRooms/{roomCode}` must use a strict 4-character room code matching `^[A-Z2-9]{4}$` and `data.code == roomCode`.
2. **Automatic Guest Identity (Anonymous Auth)**: Every client automatically acquires a signed Firebase Anonymous Auth session (`request.auth != null`) with no visible login prompt. No PII (email, phone, address) is stored in room documents.
3. **Immutable Ownership & Timestamps**: `creatorId`, `code`, and `createdAt` are immutable after creation. `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
4. **Bounded Collections**: `memberUids` (1..8), `players` (1..8), `usedAnswers` (0..60), and `usedPromptKeys` (0..60) are strictly bounded to prevent resource exhaustion.
5. **Action-Scoped Updates**: Every update must pass `isValidPartyRoom(incoming())` and match one explicit action (`JoinRoom`, `LeaveRoom`, `HostLobbyConfig`, `HostStartOrRematch`, `HolderPassTurn`, `HostGameTick`, `HostCloseRoom`) with an exact `affectedKeys().hasOnly(...)` allowlist.
6. **Terminal State Locking**: Once `status == 'closed'`, zero subsequent updates are allowed. When `phase == 'ended'`, non-hosts may only leave, and the host may only close the room or start an incremented rematch (`matchNumber == existing().matchNumber + 1`, `winnerId == null`, `phase == 'countdown'`).
7. **Rule-Side List Scoping**: `allow list` strictly enforces `resource.data.status == 'active' && resource.data.isPublic == true && resource.data.phase == 'waiting'`. Private, playing, ended, or closed rooms cannot be listed.
8. **Zero Deletions & Default Deny**: Root catch-all denies all unspecified paths; `allow delete: if false;` on `/partyRooms/{roomCode}`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Create**: Creating `/partyRooms/ABCD` with `auth == null` -> `PERMISSION_DENIED`.
2. **Mismatched Room Code**: Creating `/partyRooms/ABCD` with `data.code == "WXYZ"` -> `PERMISSION_DENIED`.
3. **Identity Spoofing on Create**: Setting `creatorId` or `hostId` to another user's UID (`"victim_uid"`) -> `PERMISSION_DENIED`.
4. **Ghost / Shadow Field Injection**: Including extra field `isAdmin: true` or `bonusTickets: 99` on create or update -> `PERMISSION_DENIED`.
5. **Path ID Poisoning**: Attempting create/get/update on `/partyRooms/AAAA_1KB_JUNK_ID` (invalid room code) -> `PERMISSION_DENIED`.
6. **Client Timestamp Forgery**: Providing a client-constructed timestamp for `createdAt` or `updatedAt` instead of `request.time` -> `PERMISSION_DENIED`.
7. **Immutable Field Tampering**: Updating `creatorId`, `code`, or `createdAt` after room creation -> `PERMISSION_DENIED`.
8. **Out-of-Turn Answer Hijack**: Non-holder member attempting `HolderPassTurn` when `existing().holderId != request.auth.uid` -> `PERMISSION_DENIED`.
9. **Non-Host Game Start / Settings Override**: Non-host member attempting `HostStartOrRematch` or `HostLobbyConfig` -> `PERMISSION_DENIED`.
10. **Terminal Closed Room Mutation**: Attempting any update on a room where `existing().status == 'closed'` -> `PERMISSION_DENIED`.
11. **Value Poisoning / Oversized Array**: Updating `usedAnswers` with > 60 items or `players` with > 8 items or `winnerId` with a boolean / > 128-char string -> `PERMISSION_DENIED`.
12. **Private Room Listing Scrape**: Running a `list` query without `isPublic == true && status == 'active' && phase == 'waiting'` (trying to scrape private or in-progress rooms) -> `PERMISSION_DENIED`.
