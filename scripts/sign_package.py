#!/usr/bin/env python3
"""Independent OpenIDEA publisher-key / package-signing helper.

Mirrors `openidea-plugin keygen` and `openidea-plugin pack --key --publisher`
from OpenIDEA v0.1.63 (crates/ide-host/src/bin/openidea-plugin/main.rs and
crates/ide-extension/src/package.rs + ledger.rs):

  digest  = BLAKE3( for path in sorted(files): path + NUL + contents + NUL )
  files   = plugin.toml + manifest-referenced files (themes, icon, screenshots)
            NOTE: LICENSE / README.md are added to the archive after the digest
            and are NOT part of it (same as the official packer).
  message = "openidea-plugin/1\\n<id>\\n<version>\\n<digest>"
  SIGNATURE.json = { publisher, key (base64 32-byte Ed25519 public key),
                     signature (base64 64-byte Ed25519 signature) }

The official `openidea-plugin pack` remains the source of truth; this helper is
for environments where the Rust CLI is unavailable. Requires:
    pip install blake3 cryptography

Usage:
    python scripts/sign_package.py keygen <key-file>
    python scripts/sign_package.py sign <unsigned.oiplugin> --key <key-file> \
        --publisher wangbz73 --out <signed.oiplugin> [--zip-out <signed.zip>]
    python scripts/sign_package.py verify <signed.oiplugin> --key <key-file>
    python scripts/sign_package.py verify <signed.oiplugin> --pubkey <base64>
"""
from __future__ import annotations

import argparse
import base64
import hashlib
import io
import json
import os
import secrets
import sys
import tomllib
import zipfile
from pathlib import Path

try:
    import blake3
    from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
    from cryptography.hazmat.primitives import serialization
except ImportError as error:  # pragma: no cover - documentation path
    sys.exit(f"missing dependency: {error.name}. Run: pip install blake3 cryptography")

SIGNATURE_FILE = "SIGNATURE.json"
DOC_FILES = {"LICENSE", "LICENSE.md", "LICENSE.txt", "NOTICE", "NOTICE.md", "COPYING", "README.md"}


def b64e(data: bytes) -> str:
    return base64.b64encode(data).decode("ascii")


def decode_key_file(path: Path) -> bytes:
    raw = base64.b64decode("".join(path.read_text(encoding="ascii").split()))
    if len(raw) != 32:
        raise SystemExit(f"{path}: expected a 32-byte base64 publisher seed")
    return raw


def public_from_seed(seed: bytes) -> bytes:
    private = Ed25519PrivateKey.from_private_bytes(seed)
    return private.public_key().public_bytes(serialization.Encoding.Raw, serialization.PublicFormat.Raw)


def digest_files(entries: dict[str, bytes]) -> dict[str, bytes]:
    """The official digest covers manifest + referenced package files, not docs/signature."""
    selected = {name: data for name, data in entries.items() if name not in DOC_FILES and name != SIGNATURE_FILE}
    return selected


def package_digest(entries: dict[str, bytes]) -> str:
    hasher = blake3.blake3()
    for name in sorted(digest_files(entries)):
        hasher.update(name.replace("\\", "/").encode("utf-8"))
        hasher.update(b"\0")
        hasher.update(entries[name])
        hasher.update(b"\0")
    return hasher.hexdigest()


def signed_message(plugin_id: str, version: str, digest: str) -> bytes:
    return f"openidea-plugin/1\n{plugin_id}\n{version}\n{digest}".encode("utf-8")


def read_package(path: Path) -> dict[str, bytes]:
    try:
        with zipfile.ZipFile(path) as archive:
            if archive.testzip() is not None:
                raise SystemExit(f"{path}: corrupt zip")
            entries: dict[str, bytes] = {}
            for info in archive.infolist():
                if info.is_dir():
                    continue
                name = info.filename
                if name.startswith("/") or ".." in Path(name).parts or "\\" in name:
                    raise SystemExit(f"{path}: unsafe entry {name!r}")
                if name in entries:
                    raise SystemExit(f"{path}: duplicate entry {name!r}")
                entries[name] = archive.read(info)
            return entries
    except zipfile.BadZipFile as error:
        raise SystemExit(f"{path}: {error}")


def manifest_info(entries: dict[str, bytes]) -> tuple[str, str]:
    if "plugin.toml" not in entries:
        raise SystemExit("package has no plugin.toml at its root")
    manifest = tomllib.loads(entries["plugin.toml"].decode("utf-8"))
    plugin_id = manifest.get("id")
    version = manifest.get("version")
    if not isinstance(plugin_id, str) or not isinstance(version, str):
        raise SystemExit("plugin.toml has no string id/version")
    return plugin_id, version


def write_zip(path: Path, entries: dict[str, bytes]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    member_order = sorted(name for name in entries if name != SIGNATURE_FILE)
    if SIGNATURE_FILE in entries:
        member_order.append(SIGNATURE_FILE)
    with zipfile.ZipFile(path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for name in member_order:
            info = zipfile.ZipInfo(name, date_time=(2026, 12, 30, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o100644 << 16
            archive.writestr(info, entries[name])


def cmd_keygen(args) -> None:
    key_file = Path(args.key_file)
    if key_file.exists():
        raise SystemExit(f"{key_file} exists; refusing to overwrite a publisher key")
    seed = secrets.token_bytes(32)
    key_file.parent.mkdir(parents=True, exist_ok=True)
    key_file.write_text(b64e(seed), encoding="ascii")
    try:
        os.chmod(key_file, 0o600)
    except OSError:
        pass
    print(f"key file:   {key_file} (keep secret; never commit)")
    print(f"public key: {b64e(public_from_seed(seed))}")


def cmd_sign(args) -> None:
    unsigned = Path(args.unsigned)
    entries = read_package(unsigned)
    plugin_id, version = manifest_info(entries)
    publisher = args.publisher
    if not plugin_id.startswith(publisher + "."):
        raise SystemExit(f"publisher {publisher!r} may only sign plugins named {publisher}.* (got {plugin_id})")
    seed = decode_key_file(Path(args.key))
    public = public_from_seed(seed)
    digest = package_digest(entries)
    signature = Ed25519PrivateKey.from_private_bytes(seed).sign(signed_message(plugin_id, version, digest))
    sig = {"publisher": publisher, "key": b64e(public), "signature": b64e(signature)}
    entries = {name: data for name, data in entries.items() if name != SIGNATURE_FILE}
    entries[SIGNATURE_FILE] = json.dumps(sig, indent=2, ensure_ascii=False).encode("utf-8")
    out = Path(args.out)
    write_zip(out, entries)
    if args.zip_out:
        write_zip(Path(args.zip_out), entries)
    raw = out.read_bytes()
    print(f"signed:     {out} ({len(raw)} bytes)")
    if args.zip_out:
        print(f"zip copy:   {args.zip_out} (same signed bytes)")
    print(f"publisher:  {publisher}")
    print(f"public key: {b64e(public)}")
    print(f"digest:     {digest}")
    print(f"sha256:     {hashlib.sha256(raw).hexdigest()}")


def cmd_verify(args) -> None:
    entries = read_package(Path(args.package))
    plugin_id, version = manifest_info(entries)
    if SIGNATURE_FILE not in entries:
        raise SystemExit("FAIL: package is unsigned")
    sig = json.loads(entries[SIGNATURE_FILE].decode("utf-8"))
    expected_public = b64e(public_from_seed(decode_key_file(Path(args.key)))) if args.key else args.pubkey
    digest = package_digest(entries)
    failures = []
    if sig.get("key") != expected_public:
        failures.append("SIGNATURE.json key does not match the expected publisher key")
    if sig.get("publisher") != args.publisher or not plugin_id.startswith(args.publisher + "."):
        failures.append("publisher / plugin id prefix mismatch")
    try:
        from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey
        from cryptography.exceptions import InvalidSignature

        public = Ed25519PublicKey.from_public_bytes(base64.b64decode(expected_public))
        public.verify(base64.b64decode(sig["signature"]), signed_message(plugin_id, version, digest))
    except (KeyError, ValueError, InvalidSignature) as error:
        failures.append(f"Ed25519 signature verification failed: {type(error).__name__}")
    if failures:
        for failure in failures:
            print("FAIL:", failure)
        raise SystemExit(1)
    print(f"OK  {plugin_id}@{version} signed by {sig['publisher']}")
    print(f"    key:    {expected_public}")
    print(f"    digest: {digest}")
    print(f"    sha256: {hashlib.sha256(Path(args.package).read_bytes()).hexdigest()}")
    print(f"    files in digest: {', '.join(sorted(digest_files(entries)))}")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="command", required=True)

    keygen = sub.add_parser("keygen", help="create a publisher seed (base64 32 bytes)")
    keygen.add_argument("key_file")

    sign = sub.add_parser("sign", help="sign an unsigned .oiplugin")
    sign.add_argument("unsigned")
    sign.add_argument("--key", required=True)
    sign.add_argument("--publisher", required=True)
    sign.add_argument("--out", required=True)
    sign.add_argument("--zip-out")

    verify = sub.add_parser("verify", help="verify a signed .oiplugin")
    verify.add_argument("package")
    key_group = verify.add_mutually_exclusive_group(required=True)
    key_group.add_argument("--key", help="publisher seed file")
    key_group.add_argument("--pubkey", help="base64 public key")
    verify.add_argument("--publisher", default="wangbz73")

    args = parser.parse_args()
    if args.command == "keygen":
        cmd_keygen(args)
    elif args.command == "sign":
        cmd_sign(args)
    else:
        cmd_verify(args)


if __name__ == "__main__":
    main()
