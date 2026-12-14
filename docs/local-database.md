# Local database v1

Database: fonomundi-local. Stores: preferences (device-scoped keys), progress (future owner-scoped keys), outbox (future operation IDs). No tokens, credentials, invite proofs or private editorial content. Existing localStorage remains authoritative until migration and hydration are implemented. Transactions resolve on commit, not request success. Schema upgrade closes old connections on versionchange. No sync endpoint or outbox producer is implied by the empty store.

Version 2: adds nonunique owner index to outbox without deleting existing records. Acknowledgement checks ownership and deletes within one readwrite transaction; missing receipt is a no-op for concurrent acknowledgement. Owner index is application isolation, not a security boundary against same-origin scripts. Upgrade and concurrent acknowledgement tests pending.
