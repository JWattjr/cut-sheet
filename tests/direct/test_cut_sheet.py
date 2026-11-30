import hashlib
import json

import pytest


CONTRACT = "contracts/cut_sheet.py"
SOURCE_VERSION = "en-v1"
CORRECTED_SPANISH = (
    "Los residentes pueden solicitar una ayuda de viaje. Los fondos son "
    "limitados y presentar una solicitud no garantiza la concesión de la ayuda."
)
SPANISH_PARAPHRASE = (
    "Las personas residentes pueden pedir apoyo para viajar. El presupuesto "
    "es limitado, y presentar la petición no asegura que reciban una subvención."
)


def digest(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def deploy(direct_deploy):
    return direct_deploy(CONTRACT)


def mock_judgment(direct_vm, outcome, source_span, translation_span, reason):
    direct_vm.clear_mocks()
    direct_vm.mock_llm(
        r".*independent adjudicator.*",
        json.dumps(
            json.dumps(
                {
                    "outcome": outcome,
                    "source_span": source_span,
                    "translation_span": translation_span,
                    "reason": reason,
                },
                ensure_ascii=False,
            ),
            ensure_ascii=False,
        ),
    )


def open_review(contract, direct_vm, direct_bob, edition_id, edition, reason):
    direct_vm.sender = direct_bob
    return contract.raise_review(
        edition_id,
        SOURCE_VERSION,
        edition["content_digest"],
        reason,
    )


def test_genesis_freezes_authored_case_and_never_clears_submissions(
    direct_deploy, direct_alice
):
    contract = deploy(direct_deploy)
    overview = contract.get_overview()
    spanish = contract.get_edition(overview["spanish_v1"])
    french = contract.get_edition(overview["french_v1"])

    assert overview["notice_id"] == "travel-grant-2026-demo"
    assert overview["source_version"] == SOURCE_VERSION
    assert overview["criterion_id"] == "apply-vs-award-v1"
    assert overview["source_text"] == (
        "Residents may apply for a travel grant. Funding is limited, and "
        "submitting an application does not guarantee an award."
    )
    assert spanish["text"] == "Los residentes recibirán una ayuda de viaje si presentan una solicitud."
    assert spanish["state"] == "SUBMITTED"
    assert french["language"] == "fr"
    assert french["state"] == "SUBMITTED"
    assert contract.get_reader_edition("es")["status"] == "UNAVAILABLE"
    assert contract.get_reader_edition("fr")["status"] == "UNAVAILABLE"


def test_stale_source_version_and_altered_digest_are_rejected(
    direct_deploy, direct_vm, direct_alice, direct_bob
):
    contract = deploy(direct_deploy)
    overview = contract.get_overview()
    edition = contract.get_edition(overview["spanish_v1"])

    direct_vm.sender = direct_bob
    with direct_vm.expect_revert("STALE_SOURCE_VERSION"):
        contract.raise_review(
            overview["spanish_v1"], "en-v0", edition["content_digest"], "Stale source"
        )
    with direct_vm.expect_revert("CONTENT_DIGEST_MISMATCH"):
        contract.raise_review(
            overview["spanish_v1"], SOURCE_VERSION, "0" * 64, "Altered digest"
        )


def test_only_publisher_submits_and_duplicate_version_is_rejected(
    direct_deploy, direct_vm, direct_bob, direct_owner, direct_alice
):
    contract = deploy(direct_deploy)
    direct_vm.sender = direct_bob
    with direct_vm.expect_revert("ONLY_PUBLISHER_MAY_SUBMIT"):
        contract.submit_edition(SOURCE_VERSION, "es", "es-v2", CORRECTED_SPANISH)

    direct_vm.sender = direct_owner
    contract.submit_edition(SOURCE_VERSION, "es", "es-v2", CORRECTED_SPANISH)
    with direct_vm.expect_revert("DUPLICATE_LANGUAGE_VERSION"):
        contract.submit_edition(
            SOURCE_VERSION, "es", "es-v2", "edited bytes with the same version label"
        )


def test_pending_and_changed_editions_cannot_be_released_and_french_is_independent(
    direct_deploy, direct_vm, direct_bob, direct_owner, direct_alice
):
    contract = deploy(direct_deploy)
    overview = contract.get_overview()

    french = contract.get_edition(overview["french_v1"])
    french_review_id = open_review(
        contract, direct_vm, direct_bob, overview["french_v1"], french, "French control"
    )
    direct_vm.sender = direct_owner
    with direct_vm.expect_revert("REVIEW_NOT_FINALIZED"):
        contract.release_edition(
            french_review_id,
            overview["french_v1"],
            SOURCE_VERSION,
            french["content_digest"],
            "",
        )

    mock_judgment(
        direct_vm,
        "PRESERVED",
        "may apply for a travel grant",
        "peuvent demander une aide au voyage.",
        "Both passages allow an application and retain uncertainty of award.",
    )
    contract.advance_review(
        french_review_id,
        overview["french_v1"],
        SOURCE_VERSION,
        french["content_digest"],
    )
    direct_vm.sender = direct_owner
    contract.release_edition(
        french_review_id,
        overview["french_v1"],
        SOURCE_VERSION,
        french["content_digest"],
        "",
    )
    assert contract.get_reader_edition("fr")["status"] == "CLEARED"

    spanish = contract.get_edition(overview["spanish_v1"])
    spanish_review_id = open_review(
        contract,
        direct_vm,
        direct_bob,
        overview["spanish_v1"],
        spanish,
        "The Spanish edition promises an award.",
    )
    mock_judgment(
        direct_vm,
        "CHANGED",
        "does not guarantee an award",
        "recibirán una ayuda de viaje si presentan una solicitud",
        "The translation promises funding upon application.",
    )
    assert contract.advance_review(
        spanish_review_id,
        overview["spanish_v1"],
        SOURCE_VERSION,
        spanish["content_digest"],
    ) == "CHANGED"
    assert contract.get_edition(overview["spanish_v1"])["state"] == "REVIEWED_CHANGED"
    direct_vm.sender = direct_owner
    with direct_vm.expect_revert("ONLY_PRESERVED_EDITION_CAN_BE_RELEASED"):
        contract.release_edition(
            spanish_review_id,
            overview["spanish_v1"],
            SOURCE_VERSION,
            spanish["content_digest"],
            "",
        )
    assert contract.get_reader_edition("es")["status"] == "UNAVAILABLE"
    assert contract.get_reader_edition("fr")["status"] == "CLEARED"


def test_successor_preserves_history_and_reader_uses_exact_released_bytes(
    direct_deploy, direct_vm, direct_bob, direct_owner, direct_alice
):
    contract = deploy(direct_deploy)
    overview = contract.get_overview()
    direct_vm.sender = direct_owner
    edition_id = contract.submit_edition(
        SOURCE_VERSION, "es", "es-v2", CORRECTED_SPANISH
    )
    edition = contract.get_edition(edition_id)
    review_id = open_review(
        contract, direct_vm, direct_bob, edition_id, edition, "Corrected successor"
    )
    mock_judgment(
        direct_vm,
        "PRESERVED",
        "may apply for a travel grant",
        "pueden solicitar una ayuda de viaje",
        "The successor allows an application and says an award is not guaranteed.",
    )
    contract.advance_review(review_id, edition_id, SOURCE_VERSION, edition["content_digest"])
    direct_vm.sender = direct_bob
    with direct_vm.expect_revert("ONLY_PUBLISHER_MAY_RELEASE"):
        contract.release_edition(review_id, edition_id, SOURCE_VERSION, edition["content_digest"], "")
    direct_vm.sender = direct_owner
    contract.release_edition(review_id, edition_id, SOURCE_VERSION, edition["content_digest"], "")
    with direct_vm.expect_revert("STALE_RELEASE_MANIFEST"):
        contract.release_edition(review_id, edition_id, SOURCE_VERSION, edition["content_digest"], "")

    reader = contract.get_reader_edition("es")
    assert contract.get_overview()["release_manifest"]["es"] == edition_id
    assert reader["status"] == "CLEARED"
    assert reader["edition_id"] == edition_id
    assert reader["text"] == CORRECTED_SPANISH
    assert reader["content_digest"] == digest(CORRECTED_SPANISH)
    assert contract.get_edition(overview["spanish_v1"])["text"] == (
        "Los residentes recibirán una ayuda de viaje si presentan una solicitud."
    )
    assert contract.get_edition(overview["spanish_v1"])["state"] == "SUBMITTED"


def test_faithful_paraphrase_is_preserved_without_automatic_release(
    direct_deploy, direct_vm, direct_bob, direct_owner, direct_alice
):
    contract = deploy(direct_deploy)
    direct_vm.sender = direct_owner
    edition_id = contract.submit_edition(
        SOURCE_VERSION, "es", "es-paraphrase", SPANISH_PARAPHRASE
    )
    edition = contract.get_edition(edition_id)
    review_id = open_review(
        contract, direct_vm, direct_bob, edition_id, edition, "Paraphrase meaning check"
    )
    mock_judgment(
        direct_vm,
        "PRESERVED",
        "may apply for a travel grant",
        "pueden pedir apoyo para viajar",
        "Different wording retains permission to apply and uncertainty of award.",
    )
    contract.advance_review(review_id, edition_id, SOURCE_VERSION, edition["content_digest"])

    assert contract.get_edition(edition_id)["state"] == "REVIEWED_PRESERVED"
    assert contract.get_reader_edition("es")["status"] == "UNAVAILABLE"


def test_ambiguous_finding_cannot_be_released(
    direct_deploy, direct_vm, direct_bob, direct_owner, direct_alice
):
    contract = deploy(direct_deploy)
    ambiguous_text = "Las personas pueden solicitar una ayuda; la decisión se comunicará después."
    direct_vm.sender = direct_owner
    edition_id = contract.submit_edition(SOURCE_VERSION, "es", "es-ambiguous", ambiguous_text)
    edition = contract.get_edition(edition_id)
    review_id = open_review(
        contract, direct_vm, direct_bob, edition_id, edition, "Ambiguous award language"
    )
    mock_judgment(
        direct_vm,
        "INSUFFICIENT",
        "does not guarantee an award",
        "la decisión se comunicará después",
        "The translation does not explain whether a requested grant can be denied.",
    )
    contract.advance_review(review_id, edition_id, SOURCE_VERSION, edition["content_digest"])
    direct_vm.sender = direct_owner
    with direct_vm.expect_revert("ONLY_PRESERVED_EDITION_CAN_BE_RELEASED"):
        contract.release_edition(review_id, edition_id, SOURCE_VERSION, edition["content_digest"], "")


def test_only_publisher_can_cancel_and_cancelled_review_stays_inspectable(
    direct_deploy, direct_vm, direct_bob, direct_owner, direct_alice
):
    contract = deploy(direct_deploy)
    overview = contract.get_overview()
    edition = contract.get_edition(overview["spanish_v1"])
    review_id = open_review(
        contract, direct_vm, direct_bob, overview["spanish_v1"], edition, "Test cancellation"
    )

    with direct_vm.expect_revert("ONLY_PUBLISHER_MAY_CANCEL"):
        contract.cancel_review(
            review_id, overview["spanish_v1"], SOURCE_VERSION, edition["content_digest"]
        )
    direct_vm.sender = direct_owner
    contract.cancel_review(
        review_id, overview["spanish_v1"], SOURCE_VERSION, edition["content_digest"]
    )
    assert contract.get_review(review_id)["state"] == "CANCELLED"
    with direct_vm.expect_revert("REVIEW_NOT_PENDING"):
        contract.advance_review(
            review_id, overview["spanish_v1"], SOURCE_VERSION, edition["content_digest"]
        )

    next_review = open_review(
        contract, direct_vm, direct_bob, overview["spanish_v1"], edition, "Replacement review"
    )
    assert next_review != review_id


