# Offline and sync contract

Public app assets are precached by exact URL. Navigation is network-first with route-specific cached fallback; unknown routes are not rewritten to the home page. Auth and administrative responses are not cached. The existing product explicitly promises device-only progress, so no progress, preferences or answers may be sent to the server without a product/privacy decision. Outbox and background sync must not invent a remote write endpoint or replay privileged editorial operations. Validate asset completeness, service worker update races, offline reload and legal routes before release.

## Product decision — authorized by Paulo

Replace the device-only progress promise with transparent disclosure of actual local and remote persistence. Implement authenticated, owner-scoped synchronization of progress (completed story IDs and last opened story); do not transmit individual answers, credentials or private editorial content through the progress queue. Device preferences remain local unless separately authorized. Server must derive owner from verified session, enforce isolation on every read/write, and support deletion and documented retention. Update profile disclosure and privacy policy before enabling remote writes; do not claim protection or synchronization until implemented and verified. Review legal basis and child-user requirements before production rollout.

## Synchronization protocol draft

Client sends operation ID, type and progress payload through authenticated transport. Server derives owner from session, validates story IDs, atomically deduplicates operation ID per owner and merges completed IDs by union. Last opened story follows server acceptance order (not necessarily chronological user action across offline devices). Receipt must contain matching ID and accepted=true; client retains unacknowledged operations. Account changes stop the drain. Deletion requires a separate tombstone/version protocol before replay is enabled. Transport and server implementation remain pending.

Deployment gate: REMOTE_PROGRESS_ENABLED remains false until backend deployment, privacy disclosure, authenticated integration and cross-account tests. The composed controller is not mounted yet. Remote reads must reconcile with unsent local writes; session changes must invalidate pending reads.

Owner isolation implementation: verified JWT subject and existing verified account required on both progress methods; no client-supplied owner is used in SQL; owner-keyed records and receipts cascade on account deletion. Local outbox queries use owner index and transactional acknowledgement; in-memory records cleared on account change. This is application-layer authorization, not RLS or encryption. Account deletion workflow, retention period, stale replay after selective erasure and real database isolation tests remain release blockers. Remote activation stays disabled.
