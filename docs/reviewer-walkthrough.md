# Reviewer walkthrough

Open the live app to compare the English source, the disputed Spanish edition, and the exact correction. The proof desk and reader open without a wallet. [Live demo](https://cut-sheet.vercel.app/)

## Three-minute evidence review

1. The English notice says residents may apply for limited funding and that an application does not guarantee an award. Spanish v1 says residents will receive funding if they apply. GenLayer recorded `CHANGED` for that edition and `PRESERVED` for a faithful paraphrase using different words. [Spanish v1 ruling](https://explorer-studio.genlayer.com/tx/0x73c29aa1d24198687da0d2d9229b50d38eff01751ec5b138ce1c7b9f487230c6) · [Paraphrase ruling](https://explorer-studio.genlayer.com/tx/0x247c909609a0dd4c294f7123b0b4a349199f036d94b3123fac073d57d433b90e)
2. While Spanish v1 was held, the reader returned the French edition. A StudioNet simulation denied release of Spanish v1. The journal records the denial and the before-release reader results, including the absence of a broadcast transaction. [French release](https://explorer-studio.genlayer.com/tx/0xe450a2c773b1561f8116a5487ea6b0599479ddbe6c4797f8cf9be4c53ceca72c) · [Live proof journal](../proof/studionet-live.json)
3. Spanish v2 restores permission to apply and the no-guarantee clause. It received `PRESERVED` and the publisher released it. The current Spanish and French editions both return `CLEARED` with digests matching their exact text. Spanish v1 remains in the edition history. [Spanish v2 ruling](https://explorer-studio.genlayer.com/tx/0x020005ab44ebd96c42690ddf53f1d2ce772c85a4c72ee4c76a6370bdce1826ad) · [Spanish v2 release](https://explorer-studio.genlayer.com/tx/0xeba4de61df671e69df2c2852c05c7c356227eec16026586489d811c3c24a9a17)

## Walk through the app

1. Compare the source, Spanish v1 and Spanish v2 in the featured notice. Choose **Inspect this correction** to open the immutable v2 record in the desk.
2. Open the Spanish reader and check `es-v2`, then choose **Open French reader** and check `fr-v1`. Each fresh cleared read shows the text, SHA-256 digest, and review reference.
3. Open Spanish v1 from the edition history and compare the original ruling with the current reader result.

The public app was checked at desktop and mobile widths, including 1440×900 and 390×844 without horizontal overflow. Desktop places the source, disputed Spanish, exact correction, and French control in the first view. Mobile stacks the passages in reading order.

## Evidence status

- The public StudioNet contract uses the same source bytes checked locally. The Vercel app reads that deployment and showed fresh SHA-256 verification for `es-v2` and `fr-v1` while signed out. [Live demo](https://cut-sheet.vercel.app/)
- The [proof manifest](../proof/proof-manifest.json) links the finalized StudioNet transactions and records release simulation evidence separately.
- The Direct Mode tests exercise permissions and contract state with mocked LLM judgments.
- The contract page was verified against stable StudioNet, chain ID 61999. [GenLayer Explorer Contract](https://explorer-studio.genlayer.com/address/0x09a80d10076D508b8612bd965c5cd947229954A7)

## Higher-model review handoff

First question: **“Can the reader ever receive an edition as cleared when its exact content and source version did not receive the required ruling?”**

**Review result:** the contract's own reader view requires the latest finalized `PRESERVED` ruling for the same edition, source version, and digest, followed by publisher release. The first review also found interface risks: a French badge could describe a different edition, older asynchronous reads could overwrite newer results, a self-consistent response could come from the wrong notice, and a delayed release could restore an older edition. The implementation now binds the French badge to its displayed edition, ignores out-of-order reads, checks overview and reader metadata against the fixed notice/source/criterion and canonical edition ID, and requires the release write to name the current manifest entry. The former current edition is marked superseded.

The higher-model review found that the reader view requires the matching favorable ruling and release. The integrity checks assume a genuine GenLayer RPC and the correct Cut Sheet deployment. The live walkthrough records the separate StudioNet results.
