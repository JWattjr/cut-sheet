# Builder → Projects draft

**Draft for review.** The deployment and proof use stable StudioNet.

## Project fields

- **Project name:** Cut Sheet
- **Short description:** Consensus-checked release control for exact translations of public notices.
- **Description:** Cut Sheet lets a publisher freeze a source notice and criterion, resolve a meaning-changing translation through GenLayer, and release only an immutable edition whose exact text and source version received a `PRESERVED` ruling. Each language has an independent release manifest. Readers receive a fresh contract result only after the text digest verifies. The travel-grant example and translations are authored demo material.
- **Category:** Developer tools / publishing infrastructure (select the closest available Portal category).
- **Network** — GenLayer StudioNet, chain ID 61999.
- **Live demo:** Pending authenticated free hosting; no public preview URL is available.
- **Source repository:** Pending a user-approved hosting destination. A local source revision will be recorded in the proof manifest; no repository visibility change has been made.
- **Contract address** — `0x09a80d10076D508b8612bd965c5cd947229954A7`.

## Evidence entries

| Evidence type | Entry | Status |
| --- | --- | --- |
| GenLayer Explorer Contract | [Cut Sheet contract on StudioNet](https://explorer-studio.genlayer.com/address/0x09a80d10076D508b8612bd965c5cd947229954A7) | Opened and verified against the deployment receipt and chain ID 61999. |
| Transaction | [Finalized deployment](https://explorer-studio.genlayer.com/tx/0x80bcb2cb7653f7c3762bcf0291b8a8912e57a8dbe0d321fa373ec38f74cb9b19) | Successful execution. |
| Transaction | [Spanish v1 adjudication](https://explorer-studio.genlayer.com/tx/0x73c29aa1d24198687da0d2d9229b50d38eff01751ec5b138ce1c7b9f487230c6) | Finalized as `CHANGED`. |
| Source revision | Local Git revision from the project checkout | Recorded in `proof/proof-manifest.json`; not a public repository URL. |
| Live demo | Hosted preview | Pending authenticated free hosting. |

The Explorer contract entry must be its own evidence item with Portal type **GenLayer Explorer Contract**. A transaction, repository, or source link is additional evidence and cannot replace it.
