---
name: Cut Sheet
description: A warm-paper proofing desk for controlling bilingual public-notice editions.
colors:
  paper: "#f2f0e9"
  sheet: "#fbfaf5"
  ink: "#25241f"
  muted-ink: "#716f66"
  quiet: "#e0ded5"
  correction: "#9b4536"
  correction-wash: "#f3e5df"
  released: "#315b70"
  released-wash: "#e3edf0"
  verified-green: "#426d54"
  verified-wash: "#e7eee7"
  rule: "#d7d4ca"
  strong-rule: "#9a978c"
typography:
  display:
    fontFamily: "Source Serif 4, Georgia, serif"
    fontSize: "clamp(38px, 3.2vw, 47px)"
    fontWeight: 500
    lineHeight: 1.02
    letterSpacing: "-0.055em"
  heading:
    fontFamily: "Source Serif 4, Georgia, serif"
    fontSize: "22px"
    fontWeight: 500
    lineHeight: 1.12
    letterSpacing: "-0.035em"
  passage:
    fontFamily: "Source Serif 4, Georgia, serif"
    fontSize: "clamp(20px, 1.7vw, 23px)"
    fontWeight: 400
    lineHeight: 1.32
    letterSpacing: "-0.02em"
  body:
    fontFamily: "IBM Plex Sans, sans-serif"
  label:
    fontFamily: "IBM Plex Sans, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: ".105em"
rounded:
  square: "0px"
components:
  button-ink:
    backgroundColor: "{colors.ink}"
    textColor: "#fffdf7"
    rounded: "{rounded.square}"
    padding: "0 15px"
    height: "44px"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.square}"
    padding: "0 15px"
    height: "44px"
  button-release:
    backgroundColor: "{colors.released}"
    textColor: "#ffffff"
    rounded: "{rounded.square}"
    padding: "0 15px"
    height: "44px"
  input:
    backgroundColor: "#fffefa"
    textColor: "{colors.ink}"
    rounded: "{rounded.square}"
    padding: "8px 10px"
    height: "42px"
---

# Design System: Cut Sheet

## Overview

**Creative North Star: “The Publication Proofing Desk.”**

Cut Sheet presents a public notice as a proof leaf: the source text stays legible beside its translation, a changed promise is visibly marked, and each edition carries a plainly worded state. The warm, flat paper field, editorial serif copy, crisp registration rules, and restrained ink stamps make publication control feel like careful copy-desk work.

The default surface is an authored demo preview using the travel-grant example: English source, disputed Spanish, proposed Spanish successor, French control, and a meaning-check paraphrase. Those passages and their “not on chain” labels are sample content, not evidence of a release, ruling, deployment, or consensus. If the demo edition record is opened, its displayed digest is calculated locally and is labeled as a preview. The public reader begins in setup until a contract address and node RPC are configured.

In the live branch, the desk presents fresh contract state only after the configured overview matches the frozen Cut Sheet notice and criterion. Reader text is then shown only after a fresh language-specific read passes edition, source-version, digest, and manifest checks; failed or mismatched reads are shown as unavailable. The interface provides these states but this design description makes no claim that a contract is deployed or has reached consensus.

**Key Characteristics:**
- Exact source and translation text lead; metadata and actions support the proofing task.
- Red marks meaning changes; blue marks released or freshly verified material.
- Status words remain visible; color and icons support state at a glance.
- Authored preview content is explicitly separated from live chain state.

## Colors

The palette uses warm paper and dark ink for reading, with small red and blue signals for correction and release.

### Primary
- **Graphite Ink:** Main copy, the wordmark, and the strongest publisher action.

### Secondary
- **Vermilion Correction:** Changed-span emphasis, correction details, and error or warning states.
- **Deep Release Blue:** Released and verified states, reader emphasis, and action links.
- **Quiet Green:** A supporting confirmation mark on the independent-language control.

### Neutral
- **Warm Paper:** Full-page ground.
- **Proof Sheet:** Passage and work-surface background.
- **Muted Ink:** Labels, metadata, and secondary explanations.
- **Soft Quiet:** Low-emphasis state and support surfaces.
- **Fine Rule / Strong Rule:** Dividers, boundaries, and registration marks.

**The State Stamp Rule.** Color reinforces status; it never carries status alone. Keep the state word visible, and retain the current icon or text cue when adding another state.

## Typography

The serif roles give the notice and its editions an editorial voice. The sans roles keep navigation, controls, metadata, and state labels direct and scan-friendly. Spanish and French text remain literal, with accents preserved; font synthesis is disabled.

### Hierarchy
- **Display:** The one-sentence public-notice claim at the top of the page.
- **Heading:** Proof-sheet, panel, and record titles.
- **Passage:** Source, disputed translation, reader text, and inspection copy; keep a comfortable line measure instead of shrinking long copy to fit.
- **Correction:** Successor text below the comparison.
- **Body:** Explanations, forms, action labels, and transaction details.
- **Label:** Uppercase, tracked section kickers and compact metadata labels.

**The Exact-Text Rule.** Preserve the source wording, translation, punctuation, accents, and line-level change as content. Type treatment must not suggest that an authored example is a verified translation.

## Layout

The desktop proof surface pairs the approved source on the left with the disputed Spanish edition on the right. Edition language, version, and state sit in each passage’s margin. A narrow, captioned comparison bridge separates the paired texts from the Spanish successor and its release state. The French edition sits in an independent control strip, not as another dataset row. Publisher actions and the public reader follow below; live edition history appears only when a valid overview has been read.

The main column is centered with a maximum width of 1360px and 32px minimum side gutters on wide screens. At 980px and below, the main width tightens to a maximum of 880px, the publisher and reader areas stack, and the reader plus meaning-check panels can share a row. At 680px and below, side gutters become 16px: notice metadata becomes a two-by-two strip; source and disputed passage stack in reading order; the successor, its state and inspection link stack; and the French control, reader, records, and history become single-column. Passage type stays large on mobile. The page supports a 320px minimum viewport width.

**The Reading-Order Rule.** Preserve source → disputed translation → correction as a vertical sequence on narrow screens. Keep the full passage visible; do not compress bilingual copy into a small comparison grid.

## Elevation & Depth

This is a flat print surface. Depth comes from paper tone, open space, fine border rules, and ink hierarchy rather than lifted cards or ambient shadows. The changed phrase has a narrow inset underline treatment that reads as a proof mark; it is not a shadow language for containers.

## Shapes

Buttons, fields, sheets, panels, and most status marks use square corners. Thin rules frame the proof sheet and divide its sections. Small circular endpoints on the comparison rule and the network indicator are functional registration/status details. The outlined, slightly tilted case-file mark is a small authored-demo label. Paper is represented by flat CSS color; do not add grain or a texture image.

## Components

### Proof sheet and passage pair
The proof sheet is the signature component: a strong top rule, criterion note, aligned source and translation leaves, a static comparison bridge, then the successor and its release mark. The changed Spanish promise receives a pale red highlight and inset underline. In the current implementation, this highlight and bridge are static; selecting a phrase does not trigger a drawn connector. The bridge includes explanatory text so meaning change is not encoded by the line alone.

### Status stamps
Compact bordered stamps identify submitted, held/pending consensus, preserved/awaiting release, changed/held, insufficient, cancelled, released, superseded, and finalized editions. Use the red family for changed or warning states, blue for released/verified states, and quiet neutral for draft or demo labels. The stamp contains the readable status. Reader setup, loading, unavailable, and cleared states use their own textual headings and supporting icons; not every state is a stamp.

### Buttons and text actions
Publisher actions are square, plainly labeled controls. The primary action uses ink, secondary workflow actions use an outline, and release uses blue. Enabled hover states shift background or border; disabled actions reduce opacity and use a not-allowed cursor. Text actions remain underlined links or link-like buttons with a darker hover color. Wallet connection, refresh, review, cancellation, and release remain explicit actions rather than decorative controls.

### Reader and language tabs
The reader uses Spanish and French tabs with a bottom rule for the selected language. Its content state is one of setup, loading, unavailable, or cleared. The cleared state pairs the exact edition with a cleared stamp, fresh-read and SHA-256 confirmation, review reference, and read time. The French availability stamp is tied to the matching French edition ID, so a read for a different edition cannot mark it as currently available. Overlapping reads update the reader only when they are still the latest request for that language. Demo copy remains visible in the proof surface, never as a replacement reader result.

### Forms, records, and transaction feedback
Inputs and selects use a light field surface, thin warm-gray stroke, square corners, and visible labels. The review controls show role and contract gates next to the actions. Transaction feedback separates fee estimation, wallet confirmation, pending consensus, finalized success, and failure, with an explorer transaction link when a hash exists. Release is publisher-gated until the selected edition has a finalized PRESERVED review, and the write includes the current manifest pointer for that language. Edition inspection pairs exact text with edition ID, digest, state, and available review evidence; the local preview explicitly labels its digest calculation.

### Motion and accessibility
The current motion is limited to short control-color transitions, smooth in-page scrolling, and a rotating loading indicator. Honor reduced-motion preferences by stopping smooth scroll and reducing transitions and animation. No entrance sequence or phrase-selection animation is part of the current implementation.

Use the page’s semantic header, main, sections, headings, and footer. Language controls expose a named tablist and selected state. Reader content and transaction receipts announce updates politely; desk messages use status semantics and form errors use alert semantics. Decorative icons are hidden from assistive technology, while icon-only refresh and close controls have accessible labels. Buttons, links, fields, and selects receive a visible keyboard-focus outline. State text must remain understandable without color.

## Do's and Don'ts

### Do:
- **Do** keep the bilingual proof leaf, exact passage, version, and state mark as the visual center.
- **Do** keep authored preview copy labeled as demo and “not on chain”; a local digest is a preview calculation.
- **Do** show live reader text only after a fresh read verifies the selected language, frozen source identity, content digest, and manifest edition.
- **Do** let a language state stand independently; the French availability cue must match the specific edition being read.
- **Do** keep status labels, keyboard focus, and error or unavailable explanations visible and textual.
- **Do** preserve the serif reading roles, sans-serif controls, square forms, fine rules, and responsive passage order.

### Don't:
- **Don't** imply that sample text has been submitted, reviewed, released, deployed, or reached consensus.
- **Don't** substitute demo or cached text for a failed live reader result.
- **Don't** treat the static bridge as a phrase-selection interaction or claim that it animates.
- **Don't** make color the only indicator of a changed, pending, cleared, or unavailable state.
- **Don't** turn the proof sheet into a metric-card dashboard, dataset table, or numeric translation score.
- **Don't** shrink mobile passages to preserve side-by-side columns or add decorative paper texture.