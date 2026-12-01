import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleDashed,
  ClipboardCheck,
  FileSearch,
  FileText,
  LoaderCircle,
  LockKeyhole,
  RefreshCw,
  ShieldCheck,
  Wallet,
  X,
} from "lucide-react";
import {
  configuredNetwork,
  NETWORK_LABEL,
  connectPublisherWallet,
  contractAddress,
  explorerAddressUrl,
  explorerTransactionUrl,
  isValidAddress,
  readDesk,
  readFreshReader,
  rpcEndpoint,
  setSessionConnection,
  sendContractWrite,
  verifyReaderEdition,
  verifyCutSheetOverview,
  type Eip1193Provider,
  type NetworkName,
  type ReaderVerification,
  type WriteResult,
} from "./chain";
import { CASE, type Edition, type Overview, type ReaderEdition, type Review } from "./data";

declare global {
  interface Window {
    ethereum?: Eip1193Provider;
  }
}

type Language = "es" | "fr";
type ReaderState =
  | { kind: "setup"; message: string }
  | { kind: "loading"; message: string }
  | { kind: "unavailable"; message: string }
  | { kind: "cleared"; edition: ReaderEdition };
type TransactionState = {
  action: string;
  state: "estimating" | "wallet" | "pending" | "finalized" | "failed";
  message: string;
  hash?: string;
  result?: WriteResult;
};

const INITIAL_READERS: Record<Language, ReaderState> = {
  es: { kind: "setup", message: "A live contract address and GenLayer node RPC are required." },
  fr: { kind: "setup", message: "A live contract address and GenLayer node RPC are required." },
};

function readableError(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "The request could not be completed.";
}

function displayHash(hash?: string): string {
  if (!hash) return "";
  return `${hash.slice(0, 10)}…${hash.slice(-8)}`;
}

function stateLabel(state?: string): string {
  const labels: Record<string, string> = {
    SUBMITTED: "Submitted · not cleared",
    HELD_PENDING_CONSENSUS: "Held · pending consensus",
    REVIEWED_PRESERVED: "Preserved · awaiting publisher release",
    REVIEWED_CHANGED: "Changed · held from release",
    REVIEWED_INSUFFICIENT: "Insufficient evidence · held",
    REVIEW_CANCELLED: "Review cancelled · not cleared",
    RELEASED: "Released to readers",
    SUPERSEDED: "Superseded · no longer current",
    PENDING_CONSENSUS: "Pending consensus",
    FINALIZED: "Finalized",
    CANCELLED: "Cancelled",
  };
  return labels[state ?? ""] ?? "Authored demo · not on chain";
}

function Stamp({ state, children }: { state: "red" | "blue" | "quiet" | "green"; children: ReactNode }) {
  return <span className={`stamp stamp-${state}`}>{children}</span>;
}

function Header({
  network,
  wallet,
  isPublisher,
  onConnect,
  onRefresh,
  busy,
  live,
}: {
  network: NetworkName;
  wallet: string;
  isPublisher: boolean;
  onConnect: () => void;
  onRefresh: () => void;
  busy: boolean;
  live: boolean;
}) {
  const networkLabel = NETWORK_LABEL[network];
  return (
    <header className="topbar">
      <a className="wordmark" href="#top" aria-label="Cut Sheet home">
        <span className="wordmark-mark" aria-hidden="true"><span /></span>
        <span>cut sheet</span>
      </a>
      <div className="topbar-right">
        <span className={`network-mark ${live ? "network-live" : "network-idle"}`}>
          <span className="network-dot" aria-hidden="true" />
          {networkLabel} <span className="network-divider">/</span> {live ? "contract connected" : "reader setup"}
        </span>
        <button className="icon-button refresh-button" type="button" onClick={onRefresh} disabled={busy} aria-label="Refresh contract reads" title="Refresh contract reads">
          {busy ? <LoaderCircle className="spin" size={17} /> : <RefreshCw size={17} />}
        </button>
        {wallet ? (
          <span className="wallet-chip" title={`${wallet}${isPublisher ? " · publisher" : " · contributor"}`}>
            <Wallet size={15} aria-hidden="true" />
            <span>{displayHash(wallet)}</span>
            <span className="wallet-role">{isPublisher ? "publisher" : "contributor"}</span>
          </span>
        ) : (
          <button className="button button-ink connect-button" type="button" onClick={onConnect}>
            <Wallet size={15} aria-hidden="true" /> Connect wallet
          </button>
        )}
      </div>
    </header>
  );
}

function InlineState({ label, tone }: { label: string; tone: "red" | "blue" | "quiet" | "green" }) {
  const Icon = tone === "blue" ? CheckCircle2 : tone === "red" ? AlertCircle : tone === "green" ? ShieldCheck : CircleDashed;
  return <span className={`inline-state inline-${tone}`}><Icon size={15} aria-hidden="true" />{label}</span>;
}

function ProofPassage({
  kicker,
  language,
  version,
  status,
  tone,
  children,
  source = false,
}: {
  kicker: string;
  language: string;
  version: string;
  status: string;
  tone: "red" | "blue" | "quiet" | "green";
  children: ReactNode;
  source?: boolean;
}) {
  return (
    <article className={`proof-passage ${source ? "source-passage" : "translation-passage"}`}>
      <div className="passage-meta">
        <div>
          <span className="eyebrow">{kicker}</span>
          <div className="passage-title">{language} <span>· {version}</span></div>
        </div>
        <Stamp state={tone}>{status}</Stamp>
      </div>
      <p className="passage-copy">{children}</p>
    </article>
  );
}

function ReaderPanel({
  language,
  onLanguage,
  reader,
  lastRefreshed,
  onRefresh,
  network,
  address,
  onConfigure,
}: {
  language: Language;
  onLanguage: (language: Language) => void;
  reader: ReaderState;
  lastRefreshed: string;
  onRefresh: () => void;
  network: NetworkName;
  address: string;
  onConfigure: (address: string, endpoint: string) => void;
}) {
  const [draftAddress, setDraftAddress] = useState(address);
  const [draftEndpoint, setDraftEndpoint] = useState(rpcEndpoint(network));
  const [settingsError, setSettingsError] = useState("");
  useEffect(() => {
    setDraftAddress(address);
    setDraftEndpoint(rpcEndpoint(network));
  }, [address]);

  const saveSessionConfig = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isValidAddress(draftAddress.trim())) {
      setSettingsError("Enter a 20-byte contract address.");
      return;
    }
    try {
      const url = new URL(draftEndpoint.trim());
      if (url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname))) {
        throw new Error("Use HTTPS for a remote GenLayer node, or localhost for local development.");
      }
    } catch (error) {
      setSettingsError(error instanceof Error ? error.message : "Enter a valid GenLayer node URL.");
      return;
    }
    setSettingsError("");
    onConfigure(draftAddress.trim(), draftEndpoint.trim());
  };

  return (
    <section className="reader-panel" aria-labelledby="reader-heading">
      <div className="panel-heading-row">
        <div>
          <span className="eyebrow">Public reader</span>
          <h2 id="reader-heading">What a reader can use</h2>
        </div>
        <button type="button" className="text-action" onClick={onRefresh}>
          <RefreshCw size={14} aria-hidden="true" /> Read contract
        </button>
      </div>
      <div className="language-tabs" role="tablist" aria-label="Reader language">
        <button type="button" className={language === "es" ? "language-tab active" : "language-tab"} role="tab" aria-selected={language === "es"} onClick={() => onLanguage("es")}>
          Español <span>{language === "es" && reader.kind === "cleared" ? "· cleared" : "· ES"}</span>
        </button>
        <button type="button" className={language === "fr" ? "language-tab active" : "language-tab"} role="tab" aria-selected={language === "fr"} onClick={() => onLanguage("fr")}>
          Français <span>{language === "fr" && reader.kind === "cleared" ? "· cleared" : "· FR"}</span>
        </button>
      </div>
      {reader.kind === "cleared" ? (
        <div className="reader-cleared" aria-live="polite">
          <div className="reader-proofline">
            <Stamp state="blue">CLEARED</Stamp>
            <span>{reader.edition.version_label} · exact contract edition</span>
          </div>
          <p className="reader-copy">{reader.edition.text}</p>
          <div className="verified-note"><ShieldCheck size={15} aria-hidden="true" />Fresh final-state read · SHA-256 verified</div>
          <div className="reader-footnote">Review {displayHash(reader.edition.review_id)} · {lastRefreshed || "just now"}</div>
        </div>
      ) : (
        <div className={`reader-empty reader-${reader.kind}`} aria-live="polite">
          {reader.kind === "loading" ? <LoaderCircle className="spin" size={19} aria-hidden="true" /> : reader.kind === "unavailable" ? <AlertCircle size={19} aria-hidden="true" /> : <LockKeyhole size={19} aria-hidden="true" />}
          <div>
            <strong>{reader.kind === "loading" ? "Reading the release manifest" : reader.kind === "unavailable" ? "Reader result unavailable" : "No verified reader result"}</strong>
            <p>{reader.message}</p>
            {(reader.kind === "setup" || reader.kind === "unavailable") && (
              <>
                <p className="setup-footnote">Demo passages remain visible above as authored copy. They are never substituted for a live reader result.</p>
                <form className="connection-form" onSubmit={saveSessionConfig}>
                  <label htmlFor="contract-address">Deployed contract address</label>
                  <input id="contract-address" autoComplete="off" spellCheck={false} placeholder="0x…" value={draftAddress} onChange={(event) => setDraftAddress(event.target.value)} />
                  <label htmlFor="genlayer-endpoint">GenLayer node RPC URL</label>
                  <input id="genlayer-endpoint" autoComplete="url" spellCheck={false} placeholder="https://your-genlayer-node/api" value={draftEndpoint} onChange={(event) => setDraftEndpoint(event.target.value)} />
                  {settingsError && <p className="form-error" role="alert">{settingsError}</p>}
                  <button className="button button-outline" type="submit">Use in this tab</button>
                  <p className="settings-note">This connection stays in this tab. Use a public GenLayer node endpoint; no contract or key is sent to Cut Sheet.</p>
                </form>
              </>
            )}
          </div>
        </div>
      )}
      <div className="reader-source">
        <span>{address && isValidAddress(address) ? "Live contract" : "Contract address not configured"}</span>
        <span>{NETWORK_LABEL[network]}</span>
      </div>
    </section>
  );
}

function InspectionPanel({
  edition,
  review,
  onClose,
  live,
}: {
  edition: Edition | null;
  review: Review | null;
  onClose: () => void;
  live: boolean;
}) {
  const [previewDigest, setPreviewDigest] = useState("");
  const copy = edition?.text ?? CASE.disputed.text;
  useEffect(() => {
    let active = true;
    void crypto.subtle.digest("SHA-256", new TextEncoder().encode(copy)).then((value) => {
      if (active) setPreviewDigest(Array.from(new Uint8Array(value), (byte) => byte.toString(16).padStart(2, "0")).join(""));
    });
    return () => { active = false; };
  }, [copy]);
  return (
    <aside className="inspection-panel" id="inspection" aria-labelledby="inspection-title">
      <div className="panel-heading-row">
        <div>
          <span className="eyebrow">Edition record</span>
          <h2 id="inspection-title">Inspect Spanish v1</h2>
        </div>
        <button className="icon-button" onClick={onClose} aria-label="Close edition inspection"><X size={17} /></button>
      </div>
      <p className="inspection-copy">{copy}</p>
      {live && edition ? (
        <dl className="record-list">
          <div><dt>Edition ID</dt><dd>{edition.edition_id}</dd></div>
          <div><dt>Exact content digest</dt><dd>{edition.content_digest}</dd></div>
          <div><dt>Recorded state</dt><dd>{stateLabel(edition.state)}</dd></div>
          <div><dt>Review finding</dt><dd>{review?.outcome || "No finalized review"}</dd></div>
          {review?.source_span && <div><dt>English evidence</dt><dd>“{review.source_span}”</dd></div>}
          {review?.translation_span && <div><dt>Spanish evidence</dt><dd>“{review.translation_span}”</dd></div>}
          {review?.justification && <div><dt>Reason</dt><dd>{review.justification}</dd></div>}
        </dl>
      ) : (
        <div className="local-record-note">
          <FileText size={16} aria-hidden="true" />
          <span>Authored demo material. The digest below is a local preview calculation, not a chain record.</span>
        </div>
      )}
      <div className="digest-line"><span>SHA-256</span><code>{live && edition ? edition.content_digest : previewDigest || "Calculating"}</code></div>
    </aside>
  );
}

function OperationPanel({
  editions,
  reviews,
  selectedEditionId,
  setSelectedEditionId,
  candidateText,
  setCandidateText,
  versionLabel,
  setVersionLabel,
  reason,
  setReason,
  onSubmit,
  onRaise,
  onAdvance,
  onCancel,
  onRelease,
  canWrite,
  isPublisher,
  transaction,
  address,
  network,
}: {
  editions: Edition[];
  reviews: Review[];
  selectedEditionId: string;
  setSelectedEditionId: (value: string) => void;
  candidateText: string;
  setCandidateText: (value: string) => void;
  versionLabel: string;
  setVersionLabel: (value: string) => void;
  reason: string;
  setReason: (value: string) => void;
  onSubmit: () => void;
  onRaise: () => void;
  onAdvance: () => void;
  onCancel: () => void;
  onRelease: () => void;
  canWrite: boolean;
  isPublisher: boolean;
  transaction: TransactionState | null;
  address: string;
  network: NetworkName;
}) {
  const selectedEdition = editions.find((edition) => edition.edition_id === selectedEditionId) ?? null;
  const latestReview = selectedEdition
    ? [...reviews].filter((review) => review.edition_id === selectedEdition.edition_id).at(-1) ?? null
    : null;
  const pending = latestReview?.state === "PENDING_CONSENSUS";
  const canRelease = latestReview?.state === "FINALIZED" && latestReview.outcome === "PRESERVED" && isPublisher;

  return (
    <section className="operations-panel" aria-labelledby="operations-heading">
      <div className="panel-heading-row">
        <div>
          <span className="eyebrow">Publisher desk</span>
          <h2 id="operations-heading">Edition actions</h2>
        </div>
        <Stamp state={isPublisher ? "blue" : "quiet"}>{isPublisher ? "Publisher" : "Contract gated"}</Stamp>
      </div>
      <p className="panel-intro">Every write is bound to the source version and exact edition digest. The contract remains the authority for each role and release.</p>

      <form className="action-form" onSubmit={(event) => { event.preventDefault(); onSubmit(); }}>
        <div className="form-label-row"><label htmlFor="edition-version">Submit a successor</label><span>Publisher only</span></div>
        <div className="field-row">
          <input id="edition-version" value={versionLabel} onChange={(event) => setVersionLabel(event.target.value)} maxLength={48} aria-label="Edition version label" />
          <span className="input-suffix">Spanish</span>
        </div>
        <textarea aria-label="Successor Spanish text" value={candidateText} onChange={(event) => setCandidateText(event.target.value)} maxLength={420} rows={3} />
        <button className="button button-ink" type="submit" disabled={!canWrite || !isPublisher || !candidateText.trim()}>
          <FileText size={15} aria-hidden="true" /> Submit edition
        </button>
      </form>

      <div className="action-separator" />
      <div className="form-label-row"><label htmlFor="review-edition">Review workflow</label><span>Any contributor may raise or advance</span></div>
      <div className="select-wrap">
        <select id="review-edition" value={selectedEditionId} onChange={(event) => setSelectedEditionId(event.target.value)} disabled={editions.length === 0}>
          {editions.length ? editions.map((edition) => (
            <option key={edition.edition_id} value={edition.edition_id}>{edition.version_label} · {stateLabel(edition.state)}</option>
          )) : <option value="">Editions appear after a live read</option>}
        </select>
        <ChevronDown size={15} aria-hidden="true" />
      </div>
      <textarea className="reason-field" aria-label="Review reason" placeholder="What meaning should validators compare?" value={reason} onChange={(event) => setReason(event.target.value)} maxLength={180} rows={2} />
      <div className="button-grid">
        <button className="button button-outline" type="button" disabled={!canWrite || !selectedEdition || !reason.trim() || pending} onClick={onRaise}>Raise review</button>
        <button className="button button-outline" type="button" disabled={!canWrite || !selectedEdition || !pending} onClick={onAdvance}>Advance consensus</button>
        <button className="button button-outline" type="button" disabled={!canWrite || !selectedEdition || !pending || !isPublisher} onClick={onCancel}>Cancel pending</button>
        <button className="button button-release" type="button" disabled={!canWrite || !canRelease || !selectedEdition} onClick={onRelease}>Release preserved</button>
      </div>
      {!address || !isValidAddress(address) ? (
        <p className="action-gate"><LockKeyhole size={14} aria-hidden="true" /> Writes are disabled until a deployed contract address and GenLayer node RPC are configured.</p>
      ) : !canWrite ? (
        <p className="action-gate"><Wallet size={14} aria-hidden="true" /> Connect a wallet to sign a contract write.</p>
      ) : !isPublisher ? (
        <p className="action-gate"><LockKeyhole size={14} aria-hidden="true" /> This wallet can contribute a review. Submission, cancellation, and release remain publisher-only in the contract.</p>
      ) : null}
      {transaction && (
        <div className={`transaction-receipt receipt-${transaction.state}`} role="status" aria-live="polite">
          <div className="receipt-heading">
            {transaction.state === "finalized" ? transaction.result?.successful ? <CheckCircle2 size={16} /> : <AlertCircle size={16} /> : transaction.state === "failed" ? <AlertCircle size={16} /> : <LoaderCircle className="spin" size={16} />}
            <strong>{transaction.action}</strong>
            <span>{transaction.state === "estimating" ? "Estimating fees" : transaction.state === "wallet" ? "Wallet confirmation" : transaction.state === "pending" ? "Pending consensus" : transaction.state === "failed" ? "Not broadcast" : transaction.result?.successful ? "Finalized · accepted" : "Finalized · failed"}</span>
          </div>
          <p>{transaction.message}</p>
          {transaction.hash && <a href={explorerTransactionUrl(network, transaction.hash)} target="_blank" rel="noreferrer">Transaction {displayHash(transaction.hash)}</a>}
        </div>
      )}
      {selectedEdition && latestReview && (
        <div className="latest-review-note">
          <span className="eyebrow">Latest review · {selectedEdition.version_label}</span>
          <div>{stateLabel(latestReview.state)}{latestReview.outcome ? ` · ${latestReview.outcome}` : ""}</div>
        </div>
      )}
    </section>
  );
}

function App() {
  const [network, setNetwork] = useState<NetworkName>(configuredNetwork);
  const [wallet, setWallet] = useState("");
  const [overview, setOverview] = useState<Overview | null>(null);
  const [editions, setEditions] = useState<Edition[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [readerLanguage, setReaderLanguage] = useState<Language>("es");
  const [readerStates, setReaderStates] = useState<Record<Language, ReaderState>>(INITIAL_READERS);
  const [deskMessage, setDeskMessage] = useState("");
  const [deskLoading, setDeskLoading] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState("");
  const [selectedEditionId, setSelectedEditionId] = useState("");
  const [candidateText, setCandidateText] = useState<string>(CASE.corrected.text);
  const [versionLabel, setVersionLabel] = useState<string>(CASE.corrected.version);
  const [reason, setReason] = useState("The Spanish sentence changes permission to apply into a promise of an award.");
  const [inspectionOpen, setInspectionOpen] = useState(false);
  const [transaction, setTransaction] = useState<TransactionState | null>(null);
  const [writeBusy, setWriteBusy] = useState(false);
  const [, setConnectionRevision] = useState(0);
  const readerRequestIds = useRef<Record<Language, number>>({ es: 0, fr: 0 });

  const address = contractAddress(network);
  const endpoint = rpcEndpoint(network);
  const configured = isValidAddress(address) && Boolean(endpoint);
  const language = readerStates[readerLanguage];
  const spanishEditions = useMemo(() => editions.filter((edition) => edition.language === "es"), [editions]);
  const spanishV1 = spanishEditions.find((edition) => edition.version_label === CASE.disputed.version) ?? null;
  const frenchV1 = editions.find((edition) => edition.language === "fr" && edition.version_label === CASE.french.version) ?? null;
  const correctedOnChain = spanishEditions.find((edition) => edition.version_label === CASE.corrected.version) ?? null;
  const paraphraseOnChain = spanishEditions.find((edition) =>
    edition.version_label === CASE.paraphrase.version && edition.text === CASE.paraphrase.text,
  );
  const paraphraseRuling = reviews.find((review) =>
    review.review_id === paraphraseOnChain?.latest_review_id && review.state === "FINALIZED",
  );
  const inspectedReview = spanishV1
    ? [...reviews].filter((review) => review.edition_id === spanishV1.edition_id).at(-1) ?? null
    : null;
  const isPublisher = Boolean(wallet && overview?.publisher && wallet.toLowerCase() === overview.publisher.toLowerCase());
  const canWrite = Boolean(wallet && configured && overview);

  const setReaderUnavailable = useCallback((message: string, kind: "setup" | "unavailable" = "unavailable") => {
    readerRequestIds.current.es += 1;
    readerRequestIds.current.fr += 1;
    setReaderStates({ es: { kind, message }, fr: { kind, message } });
  }, []);

  const refreshReaderPair = useCallback(async (readerOverview: Overview) => {
    const selected = address;
    const requestIds = { es: ++readerRequestIds.current.es, fr: ++readerRequestIds.current.fr };
    const results = await Promise.all((['es', 'fr'] as const).map(async (lang) => {
      try {
        const result = await readFreshReader(network, selected, lang);
        const verification = await verifyReaderEdition(result, lang, readerOverview.source_version, readerOverview.source_digest);
        if (verification.ok) return [lang, { kind: "cleared", edition: verification.edition } as ReaderState] as const;
        if (result.status === "UNAVAILABLE") {
          return [lang, { kind: "unavailable", message: result.reason || "No release manifest entry exists for this language." } as ReaderState] as const;
        }
        return [lang, { kind: "unavailable", message: verification.reason } as ReaderState] as const;
      } catch (error) {
        return [lang, { kind: "unavailable", message: readableError(error) } as ReaderState] as const;
      }
    }));
    setReaderStates((current) => {
      const next = { ...current };
      for (const [lang, result] of results) {
        if (readerRequestIds.current[lang] === requestIds[lang]) next[lang] = result;
      }
      return next;
    });
    setLastRefreshed(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
  }, [address, network]);

  const refreshDesk = useCallback(async () => {
    if (!address || !isValidAddress(address)) {
      setOverview(null);
      setEditions([]);
      setReviews([]);
      setHistory([]);
      setDeskMessage("Add a deployed contract address to inspect live edition state.");
      setReaderUnavailable("A live contract address and GenLayer node RPC are required.", "setup");
      return;
    }
    if (!endpoint) {
      setOverview(null);
      setEditions([]);
      setReviews([]);
      setHistory([]);
      setDeskMessage("No GenLayer node RPC is configured. The chain RPC cannot read intelligent-contract state.");
      setReaderUnavailable("Configure a GenLayer node RPC to fetch the release manifest. No local copy is used.", "setup");
      return;
    }
    setDeskLoading(true);
    setDeskMessage("");
    setReaderStates({
      es: { kind: "loading", message: "Checking the current Spanish manifest entry." },
      fr: { kind: "loading", message: "Checking the independent French manifest entry." },
    });
    try {
      const desk = await readDesk(network, address);
      if (!(await verifyCutSheetOverview(desk.overview))) {
        throw new Error("The configured contract does not match the frozen Cut Sheet notice and criterion.");
      }
      setOverview(desk.overview);
      setEditions(desk.editions);
      setReviews(desk.reviews);
      setHistory(desk.history);
      setSelectedEditionId((current) => current || desk.overview.spanish_v1);
      await refreshReaderPair(desk.overview);
      setDeskMessage("");
    } catch (error) {
      setOverview(null);
      setEditions([]);
      setReviews([]);
      setHistory([]);
      setReaderUnavailable(readableError(error));
      setDeskMessage(readableError(error));
    } finally {
      setDeskLoading(false);
    }
  }, [address, endpoint, network, refreshReaderPair, setReaderUnavailable]);

  useEffect(() => { void refreshDesk(); }, [refreshDesk]);

  const refreshSelectedReader = async () => {
    if (!overview || !configured) {
      await refreshDesk();
      return;
    }
    const requestId = ++readerRequestIds.current[readerLanguage];
    setReaderStates((current) => ({ ...current, [readerLanguage]: { kind: "loading", message: "Reading the latest final contract state." } }));
    try {
      const result = await readFreshReader(network, address, readerLanguage);
      const verification: ReaderVerification = await verifyReaderEdition(result, readerLanguage, overview.source_version, overview.source_digest);
      if (verification.ok) {
        setReaderStates((current) => readerRequestIds.current[readerLanguage] === requestId ? ({ ...current, [readerLanguage]: { kind: "cleared", edition: verification.edition } }) : current);
      } else if (result.status === "UNAVAILABLE") {
        setReaderStates((current) => readerRequestIds.current[readerLanguage] === requestId ? ({ ...current, [readerLanguage]: { kind: "unavailable", message: result.reason || "No release manifest entry exists for this language." } }) : current);
      } else {
        setReaderStates((current) => readerRequestIds.current[readerLanguage] === requestId ? ({ ...current, [readerLanguage]: { kind: "unavailable", message: verification.reason } }) : current);
      }
      setLastRefreshed(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
    } catch (error) {
      setReaderStates((current) => readerRequestIds.current[readerLanguage] === requestId ? ({ ...current, [readerLanguage]: { kind: "unavailable", message: readableError(error) } }) : current);
    }
  };

  const connectWallet = async () => {
    if (!window.ethereum) {
      setDeskMessage("No EIP-1193 wallet was found in this browser.");
      return;
    }
    try {
      const account = await connectPublisherWallet(network, window.ethereum);
      setWallet(account);
      setDeskMessage("");
    } catch (error) {
      setDeskMessage(readableError(error));
    }
  };

  const performWrite = async (action: string, functionName: string, args: (string | number | boolean)[]) => {
    if (!window.ethereum || !wallet || !overview || !configured) {
      setDeskMessage("Connect a wallet and configure a deployed contract plus GenLayer node RPC before writing.");
      return;
    }
    setWriteBusy(true);
    setTransaction({ action, state: "estimating", message: "Estimating the current network fee for this write." });
    let submittedHash = "";
    try {
      setTransaction({ action, state: "wallet", message: "Confirm the exact contract call in your wallet." });
      const result = await sendContractWrite(network, address, wallet, window.ethereum, functionName, args, (hash) => {
        submittedHash = hash;
        setTransaction({ action, state: "pending", hash, message: "The wallet submitted the write. Waiting for the GenLayer decision and final execution result." });
      });
      setTransaction({
        action,
        state: "finalized",
        hash: result.hash,
        result,
        message: result.successful
          ? "The finalized contract execution succeeded. The desk and reader are being refreshed from chain state."
          : `The transaction finalized without a successful execution: ${result.statusName} / ${result.executionResultName}.`,
      });
      await refreshDesk();
    } catch (error) {
      if (submittedHash) {
        setTransaction({ action, state: "pending", hash: submittedHash, message: "The write was broadcast but finalization could not be confirmed in this session. Check its status before retrying." });
      } else {
        setTransaction({ action, state: "failed", message: readableError(error) });
      }
    } finally {
      setWriteBusy(false);
    }
  };

  const submitEdition = () => {
    if (!overview) return;
    void performWrite("Submit successor", "submit_edition", [overview.source_version, "es", versionLabel, candidateText]);
  };
  const raiseReview = () => {
    const edition = editions.find((item) => item.edition_id === selectedEditionId);
    if (!overview || !edition) return;
    void performWrite("Raise review", "raise_review", [edition.edition_id, overview.source_version, edition.content_digest, reason]);
  };
  const advanceReview = () => {
    const edition = editions.find((item) => item.edition_id === selectedEditionId);
    const review = edition ? [...reviews].filter((item) => item.edition_id === edition.edition_id).at(-1) : null;
    if (!overview || !edition || !review) return;
    void performWrite("Advance consensus", "advance_review", [review.review_id, edition.edition_id, overview.source_version, edition.content_digest]);
  };
  const cancelReview = () => {
    const edition = editions.find((item) => item.edition_id === selectedEditionId);
    const review = edition ? [...reviews].filter((item) => item.edition_id === edition.edition_id).at(-1) : null;
    if (!overview || !edition || !review) return;
    void performWrite("Cancel review", "cancel_review", [review.review_id, edition.edition_id, overview.source_version, edition.content_digest]);
  };
  const releaseEdition = () => {
    const edition = editions.find((item) => item.edition_id === selectedEditionId);
    const review = edition ? [...reviews].filter((item) => item.edition_id === edition.edition_id).at(-1) : null;
    if (!overview || !edition || !review) return;
    void performWrite("Release edition", "release_edition", [review.review_id, edition.edition_id, overview.source_version, edition.content_digest, overview.release_manifest[edition.language as Language]]);
  };

  const selectReaderLanguage = (value: Language) => {
    setReaderLanguage(value);
    if (overview && configured) {
      const requestId = ++readerRequestIds.current[value];
      setReaderStates((current) => ({ ...current, [value]: { kind: "loading", message: "Reading the latest final contract state." } }));
      void readFreshReader(network, address, value).then(async (result) => {
        const verification = await verifyReaderEdition(result, value, overview.source_version, overview.source_digest);
        if (verification.ok) {
          setReaderStates((current) => readerRequestIds.current[value] === requestId ? ({ ...current, [value]: { kind: "cleared", edition: verification.edition } }) : current);
        } else {
          setReaderStates((current) => readerRequestIds.current[value] === requestId ? ({ ...current, [value]: { kind: "unavailable", message: result.reason || verification.reason } }) : current);
        }
      }).catch((error) => setReaderStates((current) => readerRequestIds.current[value] === requestId ? ({ ...current, [value]: { kind: "unavailable", message: readableError(error) } }) : current));
    }
  };

  const liveStatus = Boolean(overview && configured);
  const englishSource = overview?.source_text ?? CASE.source.text;
  const disputedCopy = spanishV1?.text ?? CASE.disputed.text;
  const sourceLanguageStatus = overview ? "Frozen source" : "Authored demo source";
  const spanishStatus = spanishV1 ? stateLabel(spanishV1.state) : "Authored demo · not on chain";
  const correctedStatus = correctedOnChain ? stateLabel(correctedOnChain.state) : "Proposed correction · not on chain";
  const frenchStatus = frenchV1 ? stateLabel(frenchV1.state) : "French control · not on chain";
  const previousReadFrench = readerStates.fr;

  return (
    <div className="app-shell" id="top">
      <Header
        network={network}
        wallet={wallet}
        isPublisher={isPublisher}
        onConnect={() => void connectWallet()}
        onRefresh={() => void refreshDesk()}
        busy={deskLoading || writeBusy}
        live={liveStatus}
      />

      <main className="main-content">
        <section className="intro" aria-labelledby="page-title">
          <div className="intro-copy">
            <div className="overline"><span className="overline-rule" /> PUBLIC NOTICE · EDITION CONTROL</div>
            <h1 id="page-title">Permission to apply is not a promise of funding.</h1>
            <p className="intro-lede">One sentence changed the promise. Cut Sheet records the exact passage, the ruling, and the edition a reader may rely on.</p>
          </div>
          <div className="intro-mark" aria-label="Authored demo material">
            <span>CASE FILE</span>
            <strong>CS—014</strong>
            <em>AUTHORED DEMO</em>
          </div>
        </section>

        <section className="case-strip" aria-label="Notice metadata">
          <div><span className="eyebrow">Notice</span><strong>{CASE.noticeId}</strong></div>
          <div><span className="eyebrow">Source revision</span><strong>{overview?.source_version ?? CASE.source.version}</strong></div>
          <div><span className="eyebrow">Fixed criterion</span><strong>{overview?.criterion_id ?? CASE.criterionId}</strong></div>
          <div className="case-source"><span className="eyebrow">Evidence</span><strong>{liveStatus ? "Fresh contract state" : "Authored demo material"}</strong></div>
        </section>

        <section className="proof-sheet" aria-labelledby="proof-heading">
          <div className="sheet-heading">
            <div>
              <span className="eyebrow">Translation proof · {CASE.noticeId}</span>
              <h2 id="proof-heading">The disputed promise</h2>
            </div>
            <div className="criterion-note"><span>Criterion</span><p>{overview?.criterion ?? CASE.criterion}</p></div>
          </div>
          <div className="passage-grid">
            <ProofPassage kicker="Approved source" language="English" version={overview?.source_version ?? CASE.source.version} status={sourceLanguageStatus} tone="quiet" source>
              {englishSource}
            </ProofPassage>
            <ProofPassage kicker="Disputed edition" language="Español" version={spanishV1?.version_label ?? CASE.disputed.version} status={spanishStatus} tone={spanishV1?.state === "RELEASED" ? "blue" : "red"}>
              <>{disputedCopy.split(CASE.disputed.changedSpan)[0]}{disputedCopy.includes(CASE.disputed.changedSpan) ? <mark>{CASE.disputed.changedSpan}</mark> : null}{disputedCopy.split(CASE.disputed.changedSpan)[1]}</>
            </ProofPassage>
          </div>
          <div className="meaning-bridge">
            <div className="bridge-line" aria-hidden="true"><span /><span /></div>
            <p><strong>Meaning changed.</strong> The source permits an application; the disputed Spanish says applying will bring an award.</p>
          </div>
          <div className="correction-row">
            <div className="correction-copy">
              <span className="eyebrow">Successor text · {correctedOnChain?.version_label ?? CASE.corrected.version}</span>
              <p>{correctedOnChain?.text ?? CASE.corrected.text}</p>
            </div>
            <div className="correction-state">
              <span className="eyebrow">Release state</span>
              <Stamp state={correctedOnChain?.state === "RELEASED" ? "blue" : "quiet"}>{correctedStatus}</Stamp>
            </div>
            <a className="inspect-link" href="#inspection" onClick={(event) => { event.preventDefault(); setInspectionOpen(true); }}>
              <FileSearch size={15} aria-hidden="true" /> Inspect this correction
            </a>
          </div>
        </section>

        <section className="control-strip" aria-label="Independent French control">
          <div className="control-copy">
            <span className="control-seal"><Check size={16} aria-hidden="true" /></span>
            <div><span className="eyebrow">Independent control · Français · {frenchV1?.version_label ?? CASE.french.version}</span><p>{frenchV1?.text ?? CASE.french.text}</p></div>
          </div>
          <div className="control-state">
            {previousReadFrench.kind === "cleared" && previousReadFrench.edition.edition_id === frenchV1?.edition_id ? <Stamp state="blue">French available · live</Stamp> : <Stamp state={frenchV1?.state === "RELEASED" ? "blue" : "quiet"}>{frenchStatus}</Stamp>}
            <button type="button" className="text-action" onClick={() => selectReaderLanguage("fr")}>Open French reader</button>
          </div>
        </section>

        {deskMessage && (
          <div className="desk-alert" role="status"><AlertCircle size={16} aria-hidden="true" /><span>{deskMessage}</span></div>
        )}

        <div className="workspace-grid">
          <OperationPanel
            editions={editions}
            reviews={reviews}
            selectedEditionId={selectedEditionId}
            setSelectedEditionId={setSelectedEditionId}
            candidateText={candidateText}
            setCandidateText={setCandidateText}
            versionLabel={versionLabel}
            setVersionLabel={setVersionLabel}
            reason={reason}
            setReason={setReason}
            onSubmit={submitEdition}
            onRaise={raiseReview}
            onAdvance={advanceReview}
            onCancel={cancelReview}
            onRelease={releaseEdition}
            canWrite={canWrite && !writeBusy}
            isPublisher={isPublisher}
            transaction={transaction}
            address={address}
            network={network}
          />
          <div className="reader-column">
            <ReaderPanel
              language={readerLanguage}
              onLanguage={selectReaderLanguage}
              reader={language}
              lastRefreshed={lastRefreshed}
              onRefresh={() => void refreshSelectedReader()}
              network={network}
              address={address}
              onConfigure={(nextAddress, endpoint) => {
                setSessionConnection(network, nextAddress, endpoint);
                setConnectionRevision((revision) => revision + 1);
                setDeskMessage("");
              }}
            />
            <section className="paraphrase-panel" aria-labelledby="paraphrase-heading">
              <div className="small-panel-heading">
                <div><span className="eyebrow">Meaning check</span><h2 id="paraphrase-heading">Different words. Same permission.</h2></div>
                <Stamp state={paraphraseRuling?.outcome === "PRESERVED" ? "green" : "quiet"}>
                  {paraphraseRuling ? `Finalized · ${paraphraseRuling.outcome}` : "Authored example"}
                </Stamp>
              </div>
              <p className="paraphrase-copy">{CASE.paraphrase.text}</p>
              <p className="panel-note">
                {paraphraseRuling?.justification ?? "A faithful paraphrase should preserve the permission to apply and the uncertainty of an award."}
              </p>
            </section>
          </div>
        </div>

        {inspectionOpen && <InspectionPanel edition={spanishV1} review={inspectedReview} onClose={() => setInspectionOpen(false)} live={Boolean(overview && spanishV1)} />}

        {overview && (
          <section className="history-panel" aria-labelledby="history-heading">
            <div className="panel-heading-row">
              <div><span className="eyebrow">Immutable record</span><h2 id="history-heading">Edition history</h2></div>
              <span className="history-count">{editions.length} editions · {history.length} events</span>
            </div>
            <div className="history-list">
              {editions.map((edition) => {
                const latest = [...reviews].filter((item) => item.edition_id === edition.edition_id).at(-1);
                return (
                  <article className="history-row" key={edition.edition_id}>
                    <div className="history-ident"><FileText size={17} aria-hidden="true" /><strong>{edition.version_label}</strong><span>{edition.language.toUpperCase()}</span></div>
                    <p>{edition.text}</p>
                    <div className="history-result"><span>{stateLabel(edition.state)}</span>{latest?.outcome && <strong>{latest.outcome}</strong>}</div>
                    <code>{displayHash(edition.edition_id)}</code>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </main>

      <footer className="footer">
        <div><span className="footer-mark" aria-hidden="true">CS</span><span>Cut Sheet · publication control</span></div>
        <p>{liveStatus ? <a href={explorerAddressUrl(network, address)} target="_blank" rel="noreferrer">Open contract on GenLayer Explorer</a> : "Authored demo material · no contract evidence is implied"}</p>
        <div className="footer-network">
          <label htmlFor="network-select">Network</label>
          <div className="select-wrap footer-select">
            <select id="network-select" value={network} onChange={(event) => setNetwork(event.target.value as NetworkName)}>
              <option value="studionet">StudioNet</option>
              <option value="testnetClarke">Clarke testnet</option>
              <option value="testnetBradbury">Bradbury testnet</option>
            </select>
            <ChevronDown size={14} aria-hidden="true" />
          </div>
        </div>
      </footer>

      <div className="page-note">
        <span><ClipboardCheck size={14} aria-hidden="true" /> No numeric translation score</span>
        <span><ShieldCheck size={14} aria-hidden="true" /> Reader text only appears after a fresh contract read and digest verification</span>
      </div>
    </div>
  );
}

export default App;
