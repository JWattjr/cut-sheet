# Cut Sheet

Cut Sheet is a publication proofing desk for exact language editions of a public notice. A fixed GenLayer contract records each immutable passage, reviews its meaning against a frozen source version, and releases only the edition that received a `PRESERVED` ruling. The reader returns contract state and checks the returned text digest before displaying it as cleared.

The featured travel-grant notice, disputed Spanish, corrected Spanish, French control, and Spanish paraphrase are **authored demo material**. The browser preview currently has no deployed contract and never presents these local passages as a live ruling or reader result.

## Run locally

Requirements: Node.js 22 or later and Python 3.12 or later.

```powershell
npm ci
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
.\.venv\Scripts\Activate.ps1
npm run dev
```

Vite prints the local URL. Open it in a browser. No wallet is needed to read the proof sheet. The contract address and GenLayer RPC fields stay blank until a real deployment is configured.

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

- `VITE_GENLAYER_NETWORK`: `testnetClarke` or `testnetBradbury`.
- `VITE_GENLAYER_RPC_URL`: a GenLayer node RPC endpoint for that exact deployment. An Arbitrum/GenLayer Chain RPC alone cannot serve intelligent-contract reads.
- `VITE_CUT_SHEET_ADDRESS`: the deployed intelligent contract address.

The app uses a browser wallet only for state-changing actions. Never place a private key, seed phrase, or API secret in a `VITE_` variable or this repository. The endpoint and address entered in the reader panel are held in that tab only.

As checked on 2026-12-01, GenLayer's network page lists Clarke's GenLayer RPC as **not published yet**. It lists `https://rpc.testnet-chain.genlayer.com` as the underlying chain RPC and says intelligent-contract reads require a GenLayer node RPC. Bradbury requires a Phase 3 node endpoint and identity checks; no endpoint was verified for this handoff. Read the [official network guide](https://docs.genlayer.com/developers/networks) and [deployment guide](https://docs.genlayer.com/developers/intelligent-contracts/deploying) before setting values or signing. The front end is pinned to `genlayer-js` 2.2.0.

See [the deployment runbook](docs/deployment-runbook.md) for the checks required before any testnet write.

## Contract and workflow

`contracts/cut_sheet.py` pins its `py-genlayer` runner hash in the header. It freezes one notice, source text and version, language list, and criterion. Editions and reviews bind to the exact source version, edition ID, and UTF-8 SHA-256 digest. Only the publisher can submit, cancel, or release. A pending review is not reader content; `CHANGED` and `INSUFFICIENT` editions cannot be released. A release updates only that language's manifest key. Historical editions and reviews remain inspectable.

The outcomes are `PRESERVED`, `CHANGED`, and `INSUFFICIENT`; there is no numerical translation score. Literal evidence spans are checked against the texts. A fresh reader read must match the contract's released status, source binding, language, and content digest. If the chain cannot be read, the UI reports unavailable.

## Handoff files

- [Proof manifest](proof/proof-manifest.json) — local checks and live evidence status.
- [Reviewer walkthrough](docs/reviewer-walkthrough.md) — the intended three-minute product proof and current limitations.
- [Deployment runbook](docs/deployment-runbook.md) — exact testnet identity and release steps.
- [Builder → Projects draft](docs/portal-draft.md) — paste-ready project copy and evidence slots; draft only.

No contract has been deployed for this handoff. There is no contract address, Explorer contract link, transaction hash, live reader result, or public demo URL. The Portal draft has not been submitted, and repository visibility has not been changed.
