# GenLayer deployment runbook

## Active deployment on StudioNet

The contract is on stable StudioNet, chain ID 61999, at `0x09a80d10076D508b8612bd965c5cd947229954A7`. The Explorer contract page and finalized deployment receipt were opened and checked against the exact address and network on December 1, 2026. [GenLayer Explorer Contract](https://explorer-studio.genlayer.com/address/0x09a80d10076D508b8612bd965c5cd947229954A7) · [Deployment receipt](https://explorer-studio.genlayer.com/tx/0x80bcb2cb7653f7c3762bcf0291b8a8912e57a8dbe0d321fa373ec38f74cb9b19)

Copy `.env.example` to `.env.local` if the file does not already exist. Run `npm run dev` and open the printed localhost URL. The public reader uses finalized reads from `https://studio.genlayer.com/api`.

The original deployment used the project's pinned JavaScript SDK and a dedicated demo signer. StudioNet required an explicit fee quote from `estimateTransactionFees`. The [live proof script](../scripts/prove-studionet.mjs) checks chain ID and publisher identity before signing and saves each broadcast hash before polling. Keep the demo signing key in the local encrypted store. When resuming the same run, retain the [live proof journal](../proof/studionet-live.json) and reuse its contract address and signer. The journal also serves as the record of first consensus outcomes.

## Public testnet reference

This runbook stops before signing if the GenLayer RPC identity is unknown. Do not use the chain RPC as a substitute for a GenLayer node RPC, and do not infer the deployment from chain ID alone.

## 1. Prepare the contract and tooling

The contract pins its compatible `py-genlayer` runner in `contracts/cut_sheet.py`. Install a GenLayer CLI release that supports the selected deployment; the official validator setup guide currently identifies CLI `0.40.1` or later for Bradbury Phase 3. Keep the browser SDK at the project's pinned `genlayer-js` 2.2.0 unless the contract runner or network documentation requires a matched upgrade.

```powershell
genlayer --version
genlayer network list
```

Run the direct tests, linter, and schema checks before funding a wallet or broadcasting a transaction.

## 2. Verify network identity

For Clarke, select `testnet-clarke` and verify the network metadata reports chain ID `4221` and AddressManager `0xA79dA7c238905fD0F10298cD579B0733ad1B1d0E`. The current official network guide says Clarke's GenLayer RPC is not published. The chain endpoint `https://rpc.testnet-chain.genlayer.com` supports chain operations; it is not an intelligent-contract RPC.

For Bradbury Phase 3, verify chain ID `4221`, block-zero hash `0x17d89764d4f4f963158fc4c5e8f2cb670c2837740b35f37081c12860c3df97e4`, and AddressManager `0x0192C6C9482251790965B7136352B26234d81d79`. Use only the Phase 3 node endpoint named by the official release announcement or a qualified node you operate. Stop if any check differs.

The current verified sources are the [GenLayer networks page](https://docs.genlayer.com/developers/networks), [network configuration page](https://docs.genlayer.com/developers/intelligent-contracts/deploying/network-configuration), and [CLI deployment page](https://docs.genlayer.com/developers/intelligent-contracts/deploying/cli-deployment). These facts can change; recheck them before deployment.

## 3. Select an authorized development wallet

Use only a wallet explicitly authorized for this project and testnet faucet funds. Do not import keys from another project. Keep the key in the wallet or CLI's secure local account store; never put a key in `.env.local`, the browser, source control, screenshots, or a URL. Confirm the active account and testnet balance locally without copying secret material into the project.

## 4. Deploy and record the evidence

Once a valid GenLayer RPC and authorized wallet are available, select the network explicitly and inspect its configuration before any write. Use the current CLI's documented deploy syntax for the selected network. Record the exact finalized deployment result and verify execution succeeded before entering the contract address in `.env.local` or the app.

Then verify all of the following before handing off:

1. Open the direct GenLayer Explorer URL for the deployed contract address.
2. Confirm the page resolves to that exact address and correct network.
3. Add that URL as a separate evidence item with type **GenLayer Explorer Contract**. Do not substitute a transaction, repository, or source link.
4. Record only transaction hashes that were broadcast and link each decisive transaction separately.
5. Configure the browser with the matching network alias, GenLayer node RPC, and contract address. Make a fresh overview and reader call; verify digest matches.

## 5. Run the live proof

1. Start from the deployed contract's frozen state. Raise and advance one review of Spanish v1. Record the first finalized result and supporting spans. The expected outcome is `CHANGED`.
2. Submit the faithful Spanish paraphrase in `src/data.ts` under its own version label. Raise and advance one review. The expected outcome is `PRESERVED`. Keep this edition out of the release manifest.
3. Review the French control independently and release it if it receives `PRESERVED`. Verify a fresh French reader call returns the exact French bytes and digest while Spanish v1 is held.
4. Attempt to release Spanish v1. Record whether the denial came from simulation or from finalized on-chain execution. Record a transaction hash only if the transaction was broadcast.
5. Submit Spanish v2, obtain a `PRESERVED` ruling, and release that exact edition ID and digest using the expected current Spanish manifest entry. Verify the reader returns the exact Spanish v2 text and matching digest. Read French again and inspect Spanish v1 and its immutable review record.

Do not retry a real consensus transaction to obtain a preferred result. Preserve the first consensus outcome and report any disagreement or failure exactly.

## Public testnet preflight

The Clarke and Bradbury public testnet probes preceded the decision to deploy on StudioNet. See the [proof manifest](../proof/proof-manifest.json) for live StudioNet evidence and the earlier RPC checks.

The December 1 read-only probe confirmed chain ID 4221 and the documented block-zero hash at the public chain RPC. That server rejected `gen_call` with JSON-RPC error `-32601`. The older Bradbury hostname did not resolve. Studio development preview on chain 61997 recognized `gen_call`, but automatic approval review blocked sending the contract source there for a constructor simulation. No source was sent and no simulation was run.
