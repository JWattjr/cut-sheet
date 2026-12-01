# Reviewer walkthrough

## Three-minute product review

1. Copy `.env.example` to `.env.local` and open the local Cut Sheet app. Read “Residents may apply” and “does not guarantee an award” in the authored travel grant notice.
2. Compare Spanish v1. The highlighted phrase, “recibirán una ayuda de viaje si presentan una solicitud,” promises receipt after applying. Its meaning differs from the source.
3. Read Spanish v2. It allows an application, says funding is limited, and keeps the no-guarantee clause. Open **Inspect this correction** to inspect the immutable record in the desk.
4. Select **Open French reader** to check the separate French manifest. A fresh cleared result includes the returned text, its SHA-256 digest, and the review reference.
5. Read **Different words. Same permission.** The paraphrase uses different vocabulary. Its panel shows a finalized ruling when StudioNet returns a matching edition and review.
6. Switch between Spanish and French and confirm the text and digest in the reader agree with the manifest. Check the [live proof journal](../proof/studionet-live.json) for the reads taken before and after Spanish release.

The preview has been inspected at 1440×900 and 390×844. Desktop places the source, disputed Spanish, exact correction, and French control in the first view. Mobile stacks the passages in reading order.

## Evidence status

- The public StudioNet contract uses the same source bytes checked locally. The app runs locally and reads the deployed contract.
- The [proof manifest](../proof/proof-manifest.json) links the finalized StudioNet transactions and records release simulation evidence separately.
- The Direct Mode tests exercise permissions and contract state with mocked LLM judgments.
- The contract page was verified against stable StudioNet, chain ID 61999. [GenLayer Explorer Contract](https://explorer-studio.genlayer.com/address/0x09a80d10076D508b8612bd965c5cd947229954A7)

## Higher-model review handoff

First question: **“Can the reader ever receive an edition as cleared when its exact content and source version did not receive the required ruling?”**

**Review result:** the contract's own reader view requires the latest finalized `PRESERVED` ruling for the same edition, source version, and digest, followed by publisher release. The first review also found interface risks: a French badge could describe a different edition, older asynchronous reads could overwrite newer results, a self-consistent response could come from the wrong notice, and a delayed release could restore an older edition. The implementation now binds the French badge to its displayed edition, ignores out-of-order reads, checks overview and reader metadata against the fixed notice/source/criterion and canonical edition ID, and requires the release write to name the current manifest entry. The former current edition is marked superseded.

The higher-model review found that the reader view requires the matching favorable ruling and release. The integrity checks assume a genuine GenLayer RPC and the correct Cut Sheet deployment. The live walkthrough records the separate StudioNet results.
