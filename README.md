# Cut Sheet

Cut Sheet is a publication proofing desk for exact language editions of a public notice. A fixed GenLayer contract records each immutable passage, reviews its meaning against a frozen source version, and releases only the edition that received a `PRESERVED` ruling. The reader returns contract state and checks the returned text digest before displaying it as cleared.

The fictional travel grant uses authored demo passages. Cut Sheet is deployed on stable StudioNet, chain ID 61999. The proof desk and reader can query that deployment directly. [GenLayer Explorer Contract](https://explorer-studio.genlayer.com/address/0x09a80d10076D508b8612bd965c5cd947229954A7) · [Finalized deployment transaction](https://explorer-studio.genlayer.com/tx/0x80bcb2cb7653f7c3762bcf0291b8a8912e57a8dbe0d321fa373ec38f74cb9b19)

## Run locally

Requirements: Node.js 22 or later and Python 3.12 or later.

```powershell
npm ci
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
.\.venv\Scripts\Activate.ps1
npm run dev
```

Open the local URL printed by Vite. The StudioNet proof sheet and public reader work without a wallet. Wallet actions use the selected GenLayer network.

## Checks

```powershell
npm run test
npm run build
python -m pytest tests/direct -q
genvm-lint check contracts/cut_sheet.py --json
genvm-lint schema contracts/cut_sheet.py --json
```

Direct Mode tests use `mock_llm` to exercise state, role, release, and history rules. They are not a substitute for validator consensus. `scripts/run_genvm_lint.py` is an environment-specific wrapper for this workspace's pinned runner cache; on a normal checkout use `genvm-lint` directly.

## Configure a real reader

Copy `.env.example` to `.env.local` for the local Vite process, or enter the values in the reader panel. Set:

- `VITE_GENLAYER_NETWORK`: `studionet` for this deployment. The app also supports `testnetClarke` and `testnetBradbury` for separately configured deployments.
- `VITE_GENLAYER_RPC_URL`: a GenLayer node RPC endpoint for that exact deployment. An Arbitrum/GenLayer Chain RPC alone cannot serve intelligent-contract reads.
- `VITE_CUT_SHEET_ADDRESS`: the deployed intelligent contract address.

The app uses a browser wallet only for state-changing actions. Never place a private key, seed phrase, or API secret in a `VITE_` variable or this repository. The endpoint and address entered in the reader panel are held in that tab only.

StudioNet is a hosted development environment. Its deployed state can reset. The frontend pins `genlayer-js` 2.2.0. [GenLayer network guide](https://docs.genlayer.com/developers/networks)

See the [deployment runbook](docs/deployment-runbook.md) for network checks, the review sequence, and the evidence to record.

## Contract and workflow

`contracts/cut_sheet.py` pins its `py-genlayer` runner hash in the header. It freezes one notice, source text and version, language list, and criterion. Editions and reviews bind to the exact source version, edition ID, and UTF-8 SHA-256 digest. Only the publisher can submit, cancel, or release. A pending review is not reader content; `CHANGED` and `INSUFFICIENT` editions cannot be released. A release updates only that language's manifest key. Historical editions and reviews remain inspectable.

The outcomes are `PRESERVED`, `CHANGED`, and `INSUFFICIENT`; there is no numerical translation score. Literal evidence spans are checked against the texts. A fresh reader read must match the contract's released status, source binding, language, and content digest. If the chain cannot be read, the UI reports unavailable.

## Handoff files

- [Proof manifest](proof/proof-manifest.json) — local checks and live evidence status.
- [Reviewer walkthrough](docs/reviewer-walkthrough.md) — the intended three-minute product proof and current limitations.
- [Deployment runbook](docs/deployment-runbook.md) — exact testnet identity and release steps.
- [Builder → Projects draft](docs/portal-draft.md) — paste-ready project copy and evidence slots; draft only.

The frontend runs locally against the public StudioNet contract. The Portal handoff is a draft. Public frontend hosting remains pending.
