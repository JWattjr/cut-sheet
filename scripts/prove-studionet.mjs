import { createHash } from "node:crypto";
import { readFileSync, existsSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { abi, createAccount, createClient, isSuccessful } from "genlayer-js";
import { studionet } from "genlayer-js/chains";
import { TransactionHashVariant } from "genlayer-js/types";
import { CASE } from "../src/data.ts";

const address = process.env.CUT_SHEET_STUDIO_ADDRESS;
const privateKey = process.env.CUT_SHEET_STUDIO_SIGNER;
assert(/^0x[0-9a-f]{40}$/i.test(address ?? ""), "Set the StudioNet contract address");
assert(privateKey, "Unlock the dedicated demo signer in this process");
const account = createAccount(privateKey);
const endpoint = "https://studio.genlayer.com/api";
const client = createClient({ chain: studionet, account, endpoint });
const journalPath = "proof/studionet-live.json";
const journal = existsSync(journalPath)
  ? JSON.parse(readFileSync(journalPath, "utf8"))
  : { network: "StudioNet", chain_id: 61999, address, publisher: account.address, transactions: {}, reads: {} };
assert.equal(journal.address.toLowerCase(), address.toLowerCase());
assert.equal(journal.publisher.toLowerCase(), account.address.toLowerCase());
const save = () => writeFileSync(journalPath, JSON.stringify(journal, null, 2) + "\n");
const digest = (text) => createHash("sha256").update(text, "utf8").digest("hex");

async function read(functionName, ...args) {
  return client.readContract({
    address, functionName, args, jsonSafeReturn: true,
    transactionHashVariant: TransactionHashVariant.LATEST_FINAL,
  });
}

async function write(label, functionName, ...args) {
  let evidence = journal.transactions[label];
  if (evidence?.execution_succeeded) return;
  if (!evidence) {
    const { distribution, feeValue } = await client.estimateTransactionFees({});
    const hash = await client.writeContract({ address, functionName, args, fees: { distribution, feeValue } });
    evidence = journal.transactions[label] = { hash, method: functionName, status: "broadcast" };
    save();
    console.log(label, hash);
  }
  const tx = await client.waitForFinalization({ hash: evidence.hash, interval: 3000, retries: 80 });
  const receipt = tx.consensus_data?.leader_receipt?.[0];
  evidence.status = "finalized";
  evidence.execution_succeeded = isSuccessful(tx);
  evidence.execution_result = tx.txExecutionResultName ?? receipt?.execution_result ?? null;
  evidence.stderr = receipt?.genvm_result?.stderr || undefined;
  evidence.gen_vm_error = receipt?.genvm_result?.error_description || undefined;
  save();
  assert(evidence.execution_succeeded, `${label} finalized with ${evidence.execution_result}`);
}

async function review(label, edition, reason, expected) {
  const key = [edition.edition_id, CASE.source.version, edition.content_digest];
  await write(`${label}_raised`, "raise_review", ...key, reason);
  const records = await read("get_reviews_for_edition", edition.edition_id);
  const latest = records.at(-1);
  assert(latest, "The finalized raise must create a review");
  await write(`${label}_ruling`, "advance_review", latest.review_id, ...key);
  const result = await read("get_review", latest.review_id);
  journal.reads[`${label}_ruling`] = result;
  save();
  assert.equal(result.state, "FINALIZED");
  assert.equal(result.outcome, expected, `${label} first ruling was ${result.outcome}`);
  console.log(label, result.outcome);
  return [result.review_id, ...key];
}

async function verifyReader(label, language, expectedText) {
  const result = await read("get_reader_edition", language);
  journal.reads[label] = result;
  save();
  if (!expectedText) {
    assert.equal(result.status, "UNAVAILABLE");
    return;
  }
  assert.equal(result.status, "CLEARED");
  assert.equal(result.source_version, CASE.source.version);
  assert.equal(result.source_digest, digest(CASE.source.text));
  assert.equal(result.text, expectedText);
  assert.equal(result.content_digest, digest(expectedText));
}

async function findEdition(language, version) {
  const edition = (await read("get_editions", language)).find((item) => item.version_label === version);
  assert(edition, `Expected a finalized edition for ${version}`);
  return edition;
}

try {
  assert.equal(BigInt(await client.request({ method: "eth_chainId" })), 61999n);
  const overview = await read("get_overview");
  assert.equal(overview.publisher.toLowerCase(), account.address.toLowerCase());
  assert.equal(overview.notice_id, CASE.noticeId);
  assert.equal(overview.source_digest, digest(CASE.source.text));
  const spanish = await read("get_edition", overview.spanish_v1);
  const french = await read("get_edition", overview.french_v1);

  const disputed = await review("spanish_v1", spanish, "The edition promises an award to everyone who applies.", "CHANGED");
  await write("paraphrase_submitted", "submit_edition", CASE.source.version, "es", CASE.paraphrase.version, CASE.paraphrase.text);
  await review("paraphrase", await findEdition("es", CASE.paraphrase.version), "Test the same meaning using different words.", "PRESERVED");
  const control = await review("french_v1", french, "Review the independently managed French notice.", "PRESERVED");
  await write("french_v1_released", "release_edition", ...control, "");
  if (!journal.reads.spanish_while_held) {
    await verifyReader("french_while_spanish_held", "fr", CASE.french.text);
    await verifyReader("spanish_while_held", "es");
  }
  if (!journal.reads.spanish_v1_denial) {
    const calldata = abi.calldata.encode(abi.calldata.makeCalldataObject("release_edition", [...disputed, ""]));
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(20000),
      body: JSON.stringify({
        jsonrpc: "2.0", id: 1, method: "gen_call",
        params: [{
          type: "write", from: account.address, to: address,
          data: abi.transactions.serialize([calldata, false]),
          transaction_hash_variant: TransactionHashVariant.LATEST_FINAL,
        }],
      }),
    });
    const { error } = await response.json();
    const receipt = error?.data?.receipt;
    assert.equal(error?.code, -32000, "Expected an RPC execution error from the release simulation");
    assert.equal(receipt?.execution_result, "ERROR");
    const message = Buffer.from(receipt.result, "base64").subarray(1).toString("utf8");
    assert.equal(message, "[BUSINESS] ONLY_PRESERVED_EDITION_CAN_BE_RELEASED");
    journal.reads.spanish_v1_denial = { kind: "rpc_simulation_denial", rpc_code: error.code, error: message };
    save();
    console.log("Spanish v1 release denied in simulation");
  }
  await write("spanish_v2_submitted", "submit_edition", CASE.source.version, "es", CASE.corrected.version, CASE.corrected.text);
  const successor = await review("spanish_v2", await findEdition("es", CASE.corrected.version), "Verify permission to apply and uncertainty of an award.", "PRESERVED");
  await write("spanish_v2_released", "release_edition", ...successor, "");
  await verifyReader("spanish_current", "es", CASE.corrected.text);
  await verifyReader("french_after_spanish_release", "fr", CASE.french.text);
  const history = await read("get_edition", overview.spanish_v1);
  assert.equal(history.text, CASE.disputed.text);
  assert.equal(history.state, "REVIEWED_CHANGED");
  journal.reads.spanish_v1_history = history;
  journal.completed = true;
  save();
  console.log("Verified finalized StudioNet workflow");
} catch (error) {
  console.error(String(error.shortMessage ?? error.message).slice(0, 1200));
  process.exitCode = 1;
}
