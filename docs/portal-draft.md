# Builder → Projects draft

**Draft for review.** The deployment and proof use stable StudioNet.

## Project fields

- **Project name:** Cut Sheet
- **Short description:** Consensus-checked release control for exact translations of public notices.
- **Description:** Cut Sheet lets a publisher freeze a source notice and criterion, resolve a meaning-changing translation through GenLayer, and release only an immutable edition whose exact text and source version received a `PRESERVED` ruling. Each language has an independent release manifest. Readers receive a fresh contract result only after the text digest verifies. The travel-grant example and translations are authored demo material.
- **Category:** Developer tools / publishing infrastructure (select the closest available Portal category).
- **Network** — GenLayer StudioNet, chain ID 61999.
- **Live demo** — [Cut Sheet on Vercel](https://cut-sheet.vercel.app/). Opens without signing in or connecting a wallet.
- **Source repository** — [JWattjr/cut-sheet](https://github.com/JWattjr/cut-sheet), public.
- **Contract address** — `0x09a80d10076D508b8612bd965c5cd947229954A7`.

## Evidence entries

| Evidence type | Entry | Status |
| --- | --- | --- |
| GenLayer Explorer Contract | [Cut Sheet contract on StudioNet](https://explorer-studio.genlayer.com/address/0x09a80d10076D508b8612bd965c5cd947229954A7) | Opened and verified against the deployment receipt and chain ID 61999. |
| Transaction | [Finalized deployment](https://explorer-studio.genlayer.com/tx/0x80bcb2cb7653f7c3762bcf0291b8a8912e57a8dbe0d321fa373ec38f74cb9b19) | Successful execution. |
| Transaction | [Spanish v1 adjudication](https://explorer-studio.genlayer.com/tx/0x73c29aa1d24198687da0d2d9229b50d38eff01751ec5b138ce1c7b9f487230c6) | Finalized as `CHANGED`. |
| Transaction | [Spanish paraphrase adjudication](https://explorer-studio.genlayer.com/tx/0x247c909609a0dd4c294f7123b0b4a349199f036d94b3123fac073d57d433b90e) | Finalized as `PRESERVED`. |
| Transaction | [French control adjudication](https://explorer-studio.genlayer.com/tx/0x33843d8d5aae02fa2798e4c705f5d35bab536884f32c0135304ea3f704168f0f) | Finalized as `PRESERVED`. |
| Transaction | [French control release](https://explorer-studio.genlayer.com/tx/0xe450a2c773b1561f8116a5487ea6b0599479ddbe6c4797f8cf9be4c53ceca72c) | The reader returned French while Spanish was held. |
| Transaction | [Corrected Spanish adjudication](https://explorer-studio.genlayer.com/tx/0x020005ab44ebd96c42690ddf53f1d2ce772c85a4c72ee4c76a6370bdce1826ad) | Finalized as `PRESERVED`. |
| Transaction | [Corrected Spanish release](https://explorer-studio.genlayer.com/tx/0xeba4de61df671e69df2c2852c05c7c356227eec16026586489d811c3c24a9a17) | The browser reader returned Spanish v2 and verified its digest. French remained available. |
| Source revision | [Contract source at the proof revision](https://github.com/JWattjr/cut-sheet/blob/51ff1714d44fbf2711089f536858375c863265d7/contracts/cut_sheet.py) | The proof manifest records the SHA-256 digest of the deployed source at this revision. |
| Live demo | [Cut Sheet on Vercel](https://cut-sheet.vercel.app/) | The public reader returned the exact cleared `es-v2` and `fr-v1` editions and verified both digests. |

Add the verified contract address link as its own **GenLayer Explorer Contract** entry. The live proof journal also records the Spanish v1 release denial from StudioNet simulation. That simulation had no broadcast transaction. [Live proof journal](../proof/studionet-live.json) · [Reviewer walkthrough](reviewer-walkthrough.md)
