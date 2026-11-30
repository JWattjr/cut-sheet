# Cut Sheet architecture boundary

## Flow

Publisher freezes the authored notice and criterion → contributor or publisher raises a review against one exact edition → GenLayer validators independently compare the source and translation meaning → the contract records a consensus ruling bound to that edition ID and digest → the publisher releases a preserved edition → the reader fetches the matching manifest entry and verifies the digest.

## Ownership

- **Frontend:** proofing-desk display, optional wallet connection, non-authoritative form previews, transaction lifecycle labels, responsive reader, and digest verification after fresh reads.
- **GenLayer contract:** publisher permissions, fixed notice/source/criterion, immutable edition evidence, bounded text, review lifecycle, consensus decision, per-language release manifest, and exact reader retrieval.
- **Validators:** independently judge the fixed eligibility-versus-entitlement criterion and verify the leader's outcome and quoted spans against both passages.
- **External sources:** none. The first case is authored demo material and all judgment evidence is stored on the contract.

## Invariants

- Every edition ID commits to notice ID, source version, language, publisher version label, and the exact text digest.
- The source text and criterion are fixed in the contract. Every write must present the current source version; a stale version is rejected.
- Submission does not make an edition current. A pending review removes that exact edition from its language manifest if it was current.
- Only a finalized `PRESERVED` review for the exact edition ID, source digest, source version, and content digest can be released.
- Release updates one language key. Historical editions, review records, and event entries remain inspectable.
- A new edition is a successor; submitted bytes cannot be edited in place. Reusing a language/version label or edition ID is rejected.
- Publishers can cancel a pending review so an unrelated stall does not prevent a later review. A cancelled review remains in history.
- Reader reads return the current manifest edition plus its exact text and digest. Read errors are exposed as unavailable, never represented by a local fallback as freshly verified.
