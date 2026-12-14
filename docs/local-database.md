# Local database v1

Database: fonomundi-local. Stores: preferences (device-scoped keys), progress (future owner-scoped keys), outbox (future operation IDs). No tokens, credentials, invite proofs or private editorial content. Existing localStorage remains authoritative until migration and hydration are implemented. Transactions resolve on commit, not request success. Schema upgrade closes old connections on versionchange. No sync endpoint or outbox producer is implied by the empty store.
