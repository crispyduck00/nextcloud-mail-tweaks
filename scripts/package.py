# SPDX-License-Identifier: AGPL-3.0-or-later

from pathlib import Path
import re
from tempfile import TemporaryDirectory
import xml.etree.ElementTree as ET
import zipfile


ROOT = Path(__file__).resolve().parents[1]
APP = "mailtweaks"
APP_FILES = (
    "appinfo/info.xml",
    "css/mail-appearance.css",
    "js/mail-appearance.js",
    "lib/AppInfo/Application.php",
    "lib/AppearanceSettings.php",
    "lib/Listener/MailAssetsListener.php",
)


def build_zip() -> Path:
    manifest = ET.parse(ROOT / APP / "appinfo/info.xml")
    version = manifest.findtext("version") or ""
    if not re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", version):
        raise ValueError(f"Invalid release version: {version!r}")

    files = {f"{APP}/{path}": f"{APP}/{path}" for path in APP_FILES}
    files.update({
        f"{APP}/LICENSE": "LICENSE",
        "LICENSE": "LICENSE",
        "README.md": "README.md",
        "CHANGELOG.md": "CHANGELOG.md",
        "DEVELOPMENT.md": "DEVELOPMENT.md",
        "scripts/migrate-legacy.sh": "scripts/migrate-legacy.sh",
        "examples/mailtweaks.config.php": "examples/mailtweaks.config.php",
    })

    destination = ROOT / "dist" / f"mail-tweaks-v{version}.zip"
    destination.parent.mkdir(exist_ok=True)
    with TemporaryDirectory(dir=destination.parent) as temporary_dir:
        staging = Path(temporary_dir) / destination.name
        with zipfile.ZipFile(staging, "w") as archive:
            for entry, source in sorted(files.items()):
                info = zipfile.ZipInfo(entry)
                info.compress_type = zipfile.ZIP_DEFLATED
                info.external_attr = 0o100644 << 16
                archive.writestr(info, (ROOT / source).read_bytes())
        staging.replace(destination)

    return destination.relative_to(ROOT)


if __name__ == "__main__":
    print(build_zip())
