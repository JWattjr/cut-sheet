"""Use the pinned workspace SDK cache when the desktop sandbox hides user cache."""

from pathlib import Path
import sys


ROOT = Path(__file__).resolve().parents[1]
RUNTIME = ROOT / ".genvm-runtime"
RUNNERS = RUNTIME / "runners"


def pytest_configure(config):
    if RUNNERS.is_dir():
        from gltest.direct import sdk_loader

        sdk_loader.CACHE_DIR = RUNTIME
        sdk_loader.list_cached_versions = lambda: ["workspace-v0.4"]
        sdk_loader.download_artifacts = lambda _version: RUNTIME

        def extract_workspace_runner(_tarball_path, runner_type, runner_hash=None, _version=None):
            if not runner_hash:
                raise RuntimeError(f"A concrete SDK hash is required for {runner_type}.")
            path = RUNNERS / runner_type / runner_hash
            if not path.is_dir():
                raise FileNotFoundError(f"Workspace SDK runner is missing: {path}")
            return path

        sdk_loader.extract_runner = extract_workspace_runner

    # gltest <= 0.30.2 unlinks the temporary fd-0 message file immediately
    # after dup2(). Windows keeps that path locked while fd 0 is open. Keep
    # the file until VMContext restores stdin at teardown, then remove it.
    import os
    import tempfile

    from gltest.direct import loader, vm as vm_module

    def inject_message_windows_safe(vm):
        from gltest.direct.sdk_compat import import_address, import_calldata

        calldata = import_calldata()
        Address = import_address()
        sender = vm.sender
        if isinstance(sender, bytes):
            sender = Address(sender)
        contract_address = vm._contract_address
        if isinstance(contract_address, bytes):
            contract_address = Address(contract_address)
        origin = vm.origin
        if isinstance(origin, bytes):
            origin = Address(origin)
        message = {
            "contract_address": contract_address,
            "sender_address": sender,
            "origin_address": origin,
            "stack": [],
            "value": vm._value,
            "datetime": vm._datetime,
            "is_init": False,
            "chain_id": vm._chain_id,
            "create2": vm.get_create2_raw(),
            "entry_kind": 0,
            "entry_data": b"",
            "entry_stage_data": None,
        }
        fd, path = tempfile.mkstemp()
        os.write(fd, calldata.encode(message))
        os.lseek(fd, 0, os.SEEK_SET)
        vm._original_stdin_fd = os.dup(0)
        os.dup2(fd, 0)
        os.close(fd)
        pending = getattr(vm, "_cut_sheet_pending_stdin_files", [])
        pending.append(path)
        vm._cut_sheet_pending_stdin_files = pending

    original_cleanup = vm_module.VMContext._cleanup_after_deactivate

    def cleanup_windows_safe(vm):
        original_cleanup(vm)
        for path in getattr(vm, "_cut_sheet_pending_stdin_files", []):
            try:
                Path(path).unlink(missing_ok=True)
            except OSError:
                pass
        vm._cut_sheet_pending_stdin_files = []

        # VMContext normally evicts the active SDK modules from
        # gltest-direct's cache directory. The workspace-local cache uses a
        # different root, so mirror that cleanup to allow the contract class
        # registry to reset between direct deployments.
        runtime_prefix = str(RUNTIME.resolve()).lower()
        for name, module in list(sys.modules.items()):
            module_path = getattr(module, "__file__", "") or ""
            if name.startswith(("_contract_", "_deployed_")) or module_path.lower().startswith(runtime_prefix):
                sys.modules.pop(name, None)
        sys.path[:] = [
            path
            for path in sys.path
            if not str(Path(path).resolve()).lower().startswith(runtime_prefix)
        ]

    loader._inject_message_to_fd0 = inject_message_windows_safe
    vm_module.VMContext._cleanup_after_deactivate = cleanup_windows_safe
