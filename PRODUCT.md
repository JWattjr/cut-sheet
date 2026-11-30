# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: Vite, React, and TypeScript for a browser-first wallet workflow and static preview hosting.

## Users

Publishers and language stewards control which translated editions of a public notice readers can retrieve. Contributors raise meaning-changing disputes. Readers need the exact cleared edition for a selected language.

## Product Purpose

Cut Sheet lets a publisher freeze a source notice, resolve a disputed translation by GenLayer consensus, and release a specific language edition only after a favorable ruling. Success means the publisher's release manifest and the reader's chain-verified text agree exactly.

## Positioning

Publication control is organized by notice, source version, language, and immutable edition. A ruling can hold one language while another remains available, and a corrected successor can become current without overwriting the old text or its ruling.

## Operating Context

The publisher works from an approved public notice and candidate language editions. A contributor can challenge an edition; the publisher can submit a successor and release it after review. Readers choose a language and receive only the current on-chain edition marked released. Wallets are unnecessary for reading and required for state changes.

## Capabilities and Constraints

- The first release supports one fixed criterion: “Does this edition preserve the distinction between eligibility to apply and entitlement to receive an award?”
- The featured travel-grant example is authored demo material with frozen English, Spanish, corrected Spanish, and French passages.
- Editions and decisions bind to the exact notice, source version, language, edition ID, and content digest. Text is immutable after submission; successors create new history entries.
- Review outcomes are `PRESERVED`, `CHANGED`, or `INSUFFICIENT`, with literal support spans from both passages. There is no numerical translation-quality score.
- Only a `PRESERVED` decision followed by publisher release can populate the reader manifest. Pending, changed, insufficient, cancelled, stale, or unreviewed editions are not returned as cleared.
- Manifest entries are independent by language. A Spanish dispute cannot clear or remove French.
- Text input is bounded. A failed chain read must be shown as unavailable rather than replaced by cached text presented as verified.
- Publisher authority belongs to the contract deployer. Contributors may raise or advance reviews; only the publisher may cancel reviews, submit editions, or release them.

## Brand Commitments

The name is Cut Sheet. The surface reads as a publication proofing desk: exact passages, visible edits, and release state take priority over analytics or general scoring. Demo content is labeled as authored demo material.

## Evidence on Hand

The provided brief supplies the authored demo passages and the exact meaning distinction to adjudicate. No external customer claims, benchmarks, or production translations are part of the evidence.

## Product Principles

1. The exact text and source version decide what can be released.
2. A judgment and release action never float free of an immutable edition digest.
3. One language can be held without interrupting an independent edition.
4. Readers see fresh chain verification or a clear unavailable state.
5. The product explains meaning changes through text evidence, not a general quality score.

## Accessibility & Inclusion

Keep the language comparison readable at mobile widths, expose language names and statuses to assistive technology, and make wallet and review controls keyboard accessible.
