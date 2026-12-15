"""Install the pinned Linux x86-64 Rhubarb runtime for this renderer only."""
import argparse
from hashlib import file_digest
from pathlib import Path, PurePosixPath
import shutil
import tempfile
from urllib.request import urlopen
from zipfile import ZipFile


VERSION = "1.14.0"
FOLDER = f"Rhubarb-Lip-Sync-{VERSION}-Linux"
URL = f"https://github.com/DanielSWolf/rhubarb-lip-sync/releases/download/v{VERSION}/{FOLDER}.zip"
SHA256 = "a9a9074862cff47b2d59b8bf399a678a3b0b74f9452ad6ad94cb292913dd8667"


def install(destination, archive=None):
    if destination.exists():
        if (destination / ".release-sha256").is_file() and (destination / ".release-sha256").read_text() == SHA256:
            return
        raise FileExistsError(f"Existing installation preserved at {destination}")
    destination.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="rhubarb-install-", dir=destination.parent) as temporary:
        temporary = Path(temporary)
        if archive is None:
            archive = temporary / f"{FOLDER}.zip"
            with urlopen(URL, timeout=120) as response, archive.open("wb") as target:
                shutil.copyfileobj(response, target)
        with archive.open("rb") as source:
            if file_digest(source, "sha256").hexdigest() != SHA256:
                raise ValueError("Rhubarb archive SHA-256 did not match the pinned release")
        staged = temporary / "staged"
        staged.mkdir()
        with ZipFile(archive) as package:
            for entry in package.infolist():
                parts = PurePosixPath(entry.filename).parts
                if len(parts) < 2 or parts[0] != FOLDER or ".." in parts or entry.is_dir():
                    continue
                # The English recognizer uses the Sphinx resources next to the binary.
                if parts[1] not in ("rhubarb", "res", "LICENSE.md") or any("\\" in part or ":" in part for part in parts):
                    continue
                target = staged.joinpath(*parts[1:])
                target.parent.mkdir(parents=True, exist_ok=True)
                with package.open(entry) as source, target.open("wb") as output:
                    shutil.copyfileobj(source, output)
        (staged / "rhubarb").chmod(0o755)
        (staged / ".release-sha256").write_text(SHA256)
        staged.rename(destination)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--destination", type=Path, default=Path(__file__).with_name(".rhubarb"))
    parser.add_argument("--archive", type=Path)
    args = parser.parse_args()
    install(args.destination.resolve(), args.archive)
    print(f"Rhubarb {VERSION} is installed at {args.destination}")
