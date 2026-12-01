import { CASE, type Edition, type Overview, type ReaderEdition, type Review } from "./data";

export type NetworkName = "studionet" | "testnetClarke" | "testnetBradbury";

export const NETWORK_LABEL: Record<NetworkName, string> = {
  studionet: "StudioNet",
  testnetClarke: "Clarke testnet",
  testnetBradbury: "Bradbury testnet",
};

export type Eip1193Provider = {
  request(args: { method: string; params?: readonly unknown[] }): Promise<unknown>;
  on?: (event: string, listener: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, listener: (...args: unknown[]) => void) => void;
};

const EXPECTED_CHAIN_ID: Record<NetworkName, string> = {
  studionet: "0xf22f",
  testnetClarke: "0x107d",
  testnetBradbury: "0x107d",
};

const sessionConfig: Partial<Record<NetworkName, { address: string; endpoint: string }>> = {};
const STUDIO_DEMO_CONTRACT = "0x09a80d10076D508b8612bd965c5cd947229954A7";

export function setSessionConnection(network: NetworkName, address: string, endpoint: string): void {
  sessionConfig[network] = { address: address.trim(), endpoint: endpoint.trim() };
}

export function contractAddress(network: NetworkName): string {
  const address = network === configuredNetwork() ? import.meta.env.VITE_CUT_SHEET_ADDRESS : undefined;
  return sessionConfig[network]?.address ?? address?.trim() ?? (network === "studionet" ? STUDIO_DEMO_CONTRACT : "");
}

export function rpcEndpoint(network: NetworkName): string {
  const endpoint = network === configuredNetwork() ? import.meta.env.VITE_GENLAYER_RPC_URL : "";
  return sessionConfig[network]?.endpoint || (endpoint ?? "").trim()
    || (network === "studionet" ? "https://studio.genlayer.com/api" : "");
}

export function configuredNetwork(): NetworkName {
  const configured = import.meta.env.VITE_GENLAYER_NETWORK;
  if (configured === "testnetBradbury" || configured === "testnetClarke") return configured;
  return "studionet";
}

export function isValidAddress(value: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(value);
}

async function clientFor(network: NetworkName, options: { address?: string; provider?: Eip1193Provider } = {}) {
  const [{ createClient }, chains] = await Promise.all([
    import("genlayer-js"),
    import("genlayer-js/chains"),
  ]);
  const chain = chains[network];
  return createClient({
    chain,
    endpoint: rpcEndpoint(network) || undefined,
    account: options.address as `0x${string}` | undefined,
    provider: options.provider as never,
  });
}

async function readClient(network: NetworkName) {
  const endpoint = rpcEndpoint(network);
  if (!endpoint) {
    throw new Error(
      "A GenLayer node RPC URL is not configured. The GenLayer Chain RPC does not serve intelligent-contract reads.",
    );
  }
  const [{ createClient }, chains] = await Promise.all([
    import("genlayer-js"),
    import("genlayer-js/chains"),
  ]);
  const chain = chains[network];
  return createClient({ chain, endpoint });
}

async function writeClient(network: NetworkName, address: string, provider: Eip1193Provider) {
  const endpoint = rpcEndpoint(network);
  if (!endpoint) {
    throw new Error("Configure a GenLayer node RPC before sending a transaction.");
  }
  const [{ createClient }, chains] = await Promise.all([
    import("genlayer-js"),
    import("genlayer-js/chains"),
  ]);
  const chain = chains[network];
  return createClient({
    chain,
    endpoint,
    account: address as `0x${string}`,
    provider: provider as never,
  });
}

export async function readContract<T>(
  network: NetworkName,
  address: string,
  functionName: string,
  args: (string | number | boolean)[] = [],
): Promise<T> {
  if (!isValidAddress(address)) throw new Error("The configured contract address is invalid.");
  const [client, { TransactionHashVariant }] = await Promise.all([
    readClient(network),
    import("genlayer-js/types"),
  ]);
  return (await client.readContract({
    address: address as `0x${string}`,
    functionName,
    args,
    jsonSafeReturn: true,
    transactionHashVariant: TransactionHashVariant.LATEST_FINAL,
  })) as T;
}

export async function readDesk(network: NetworkName, address: string) {
  const [overview, spanish, french, history] = await Promise.all([
    readContract<Overview>(network, address, "get_overview"),
    readContract<Edition[]>(network, address, "get_editions", ["es"]),
    readContract<Edition[]>(network, address, "get_editions", ["fr"]),
    readContract<string[]>(network, address, "get_history"),
  ]);
  const reviews = await Promise.all(
    [...spanish, ...french].map((edition) =>
      readContract<Review[]>(network, address, "get_reviews_for_edition", [edition.edition_id]),
    ),
  );
  return {
    overview,
    editions: [...spanish, ...french],
    reviews: reviews.flat(),
    history,
  };
}

export async function readFreshReader(
  network: NetworkName,
  address: string,
  language: "es" | "fr",
): Promise<ReaderEdition> {
  return readContract<ReaderEdition>(network, address, "get_reader_edition", [language]);
}

export async function connectPublisherWallet(
  network: NetworkName,
  provider: Eip1193Provider,
): Promise<string> {
  const client = await clientFor(network, { provider });
  await client.connect(network);
  const value = await provider.request({ method: "eth_requestAccounts" });
  const accounts = Array.isArray(value) ? value : [];
  const address = typeof accounts[0] === "string" ? accounts[0] : "";
  if (!isValidAddress(address)) throw new Error("The wallet did not return a valid account.");
  const chainIdValue = await provider.request({ method: "eth_chainId" });
  const chainId = typeof chainIdValue === "string" ? chainIdValue.toLowerCase() : "";
  if (chainId !== EXPECTED_CHAIN_ID[network]) {
    throw new Error("The wallet is not connected to the selected GenLayer network.");
  }
  return address;
}

export type WriteResult = {
  hash: string;
  successful: boolean;
  statusName: string;
  executionResultName: string;
};

export async function sendContractWrite(
  network: NetworkName,
  address: string,
  walletAddress: string,
  provider: Eip1193Provider,
  functionName: string,
  args: (string | number | boolean)[],
  onSubmitted?: (hash: string) => void,
): Promise<WriteResult> {
  if (!isValidAddress(address)) throw new Error("The configured contract address is invalid.");
  const [{ isSuccessful }, client] = await Promise.all([
    import("genlayer-js"),
    writeClient(network, walletAddress, provider),
  ]);
  await client.connect(network);
  const contract = address as `0x${string}`;
  const estimate = await client.estimateTransactionFeesForWrite({
    address: contract,
    functionName,
    args,
  });
  const hash = (await client.writeContract({
    address: contract,
    functionName,
    args,
    fees: {
      distribution: estimate.distribution,
      messageAllocations: estimate.messageAllocations,
      feeValue: estimate.feeValue,
    },
  })) as string;
  onSubmitted?.(hash);
  const transaction = await client.waitForFinalization({ hash: hash as never, interval: 2500, retries: 120 });
  return {
    hash,
    successful: isSuccessful(transaction),
    statusName: transaction.statusName ?? "UNKNOWN",
    executionResultName: transaction.txExecutionResultName ?? "UNKNOWN",
  };
}

function explorerOrigin(network: NetworkName): string {
  return network === "studionet" ? "https://explorer-studio.genlayer.com" : "https://scan.testnet-chain.genlayer.com";
}

export function explorerTransactionUrl(network: NetworkName, hash: string): string {
  return `${explorerOrigin(network)}/tx/${hash}`;
}

export function explorerAddressUrl(network: NetworkName, address: string): string {
  return `${explorerOrigin(network)}/address/${address}`;
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function verifyCutSheetOverview(overview: Overview): Promise<boolean> {
  return overview.notice_id === CASE.noticeId
    && overview.source_version === CASE.source.version
    && overview.source_language === CASE.source.language
    && overview.source_text === CASE.source.text
    && overview.source_digest === await sha256Hex(CASE.source.text)
    && overview.criterion_id === CASE.criterionId
    && overview.criterion === CASE.criterion
    && typeof overview.publisher === "string"
    && /^0x[a-fA-F0-9]{40}$/.test(overview.publisher)
    && typeof overview.release_manifest?.es === "string"
    && typeof overview.release_manifest?.fr === "string";
}

export type ReaderVerification =
  | { ok: true; edition: ReaderEdition }
  | { ok: false; reason: string };

export async function verifyReaderEdition(
  edition: ReaderEdition,
  expectedLanguage: "es" | "fr",
  _expectedSourceVersion: string,
  _expectedSourceDigest: string,
): Promise<ReaderVerification> {
  if (edition.status !== "CLEARED") return { ok: false, reason: "The contract manifest has no cleared edition for this language." };
  const expectedSourceDigest = await sha256Hex(CASE.source.text);
  if (_expectedSourceVersion !== CASE.source.version || _expectedSourceDigest !== expectedSourceDigest) {
    return { ok: false, reason: "The configured contract does not match the fixed Cut Sheet source." };
  }
  if (
    edition.notice_id !== CASE.noticeId ||
    edition.language !== expectedLanguage ||
    edition.source_version !== CASE.source.version ||
    edition.source_digest !== expectedSourceDigest ||
    edition.outcome !== "PRESERVED" ||
    !edition.text ||
    !edition.content_digest ||
    !edition.edition_id ||
    !edition.review_id
  ) {
    return { ok: false, reason: "The returned edition is not bound to the expected source, language, and review." };
  }
  const actualDigest = await sha256Hex(edition.text);
  if (actualDigest !== edition.content_digest) {
    return { ok: false, reason: "The on-chain text does not match its content digest." };
  }
  const expectedEditionId = await sha256Hex([CASE.noticeId, CASE.source.version, expectedLanguage, edition.version_label, edition.content_digest].join("|"));
  if (edition.edition_id !== expectedEditionId) return { ok: false, reason: "The edition ID does not bind this exact notice, source, language, and digest." };
  return { ok: true, edition };
}

