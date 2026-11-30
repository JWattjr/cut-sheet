"""Run genvm-linter against the workspace-local pinned SDK cache.

The desktop sandbox blocks Python from reading the normal Windows GenVM cache.
This wrapper uses the same extracted runner files under .genvm-runtime, without
changing the installed linter or its global cache. On a normal developer
machine, use `genvm-lint` directly instead.
"""

from pathlib import Path
import sys


ROOT = Path(__file__).resolve().parents[1]
RUNTIME = ROOT / ".genvm-runtime"
RUNNERS = RUNTIME / "runners"
GENVM_HASH = "kzybg95x1gn21dw72m7hyg0maaap04n4nx55j9yt6fkdqxtz6bz0"
PROTOBUF_HASH = "g626etbaad7a3zqdp7wqd7d5k0ywdphjkdxk9rg8abhx2ggmv8e0"


def resolve_workspace_artifacts(*_args, **_kwargs):
    if not RUNNERS.is_dir():
        raise RuntimeError("Run the project SDK setup described in README.md first.")
    return RUNTIME


def extract_workspace_runner(_artifact_path, runner_type, hash_value):
    path = RUNNERS / runner_type / hash_value
    if not path.is_dir():
        raise FileNotFoundError(f"Workspace SDK runner is missing: {path}")
    return path


def find_workspace_runner(_artifact_path, runner_type):
    if runner_type == "py-genlayer":
        return GENVM_HASH
    if runner_type == "py-lib-protobuf":
        return PROTOBUF_HASH
    return None


def main():
    from genvm_linter.validate import sdk_loader

    sdk_loader.resolve_artifact_source = resolve_workspace_artifacts
    sdk_loader.extract_runner = extract_workspace_runner
    sdk_loader.find_latest_runner = find_workspace_runner

    from genvm_linter.cli import cli

    sys.argv = ["genvm-lint", *sys.argv[1:]]
    cli()


if __name__ == "__main__":
    main()
