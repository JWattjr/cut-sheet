# Reviewer walkthrough

## Three-minute product review

1. Open Cut Sheet. The travel-grant source is labeled authored demo material. Read “Residents may apply” and “does not guarantee an award.”
2. Compare Spanish v1. The highlighted phrase, “recibirán una ayuda de viaje si presentan una solicitud,” promises receipt after applying. Its meaning differs from the source.
3. Read Spanish v2. It allows an application, says funding is limited, and keeps the no-guarantee clause. Open **Inspect this correction** to inspect the immutable record in the desk.
4. Select **Open French reader** to check that the French control is a separate language path. In the current local preview it is visibly labeled as demo material, not as a released chain edition.
5. Read **Different words. Same permission.** The Spanish paraphrase changes vocabulary while preserving the criterion; it is authored example text and not a consensus result.
6. Use the publisher and reader panels only after a real address and GenLayer RPC are configured. A fresh reader read must show the exact contract-returned text and digest. An unavailable read must stay unavailable.

The preview has been inspected at 1440×900 and 390×844. Desktop places the source, disputed Spanish, exact correction, and French control in the first view. Mobile stacks the passages in reading order.

## Evidence status

- The current browser view is a local preview of authored content.
- The direct tests exercise the contract state and permissions with Direct Mode and mocked LLM judgments.
- They show the Spanish v1 release rejection and exact successor reader result in simulation.
- No validators reached consensus for this application. No live transaction was broadcast and no transaction hash exists.
- No deployed contract or verified Explorer link exists yet.

## Higher-model review handoff

First question: **“Can the reader ever receive an edition as cleared when its exact content and source version did not receive the required ruling?”**

**Review result:** the contract's own reader view requires the latest finalized `PRESERVED` ruling for the same edition, source version, and digest, followed by publisher release. The first review also found interface risks: a French badge could describe a different edition, older asynchronous reads could overwrite newer results, a self-consistent response could come from the wrong notice, and a delayed release could restore an older edition. The implementation now binds the French badge to its displayed edition, ignores out-of-order reads, checks overview and reader metadata against the fixed notice/source/criterion and canonical edition ID, and requires the release write to name the current manifest entry. The former current edition is marked superseded.

The higher-model review found no contract path that returns a cleared edition without the matching favorable ruling and release. The UI still relies on the operator choosing a genuine GenLayer RPC and the correct deployed Cut Sheet address; a fabricated endpoint cannot be made trustworthy by text hashing alone. The expanded local suite covers these integrity checks, while Direct Mode validator results remain mocked. The live testnet sequence is blocked until an official, identity-verified GenLayer RPC and authorized project wallet are available.
