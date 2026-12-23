"""Check the release bundle itself, including merged permissions and embedded game files."""
import argparse, hashlib, json, subprocess, zipfile, re
from pathlib import Path
from xml.etree import ElementTree as ET

root = Path(__file__).resolve().parents[1]
args = argparse.ArgumentParser()
args.add_argument("bundletool", type=Path)
args.add_argument("bundle", nargs="?", type=Path, default=root/"app/build/outputs/bundle/release/app-release.aab")
args.add_argument("--require-signed", action="store_true")
a = args.parse_args()
def check(condition, why):
    if not condition:
        raise SystemExit(why)
def tool(*cmd):
    return subprocess.check_output(["java","-jar",str(a.bundletool),*cmd,"--bundle="+str(a.bundle)], text=True)
tool("validate")
doc = ET.fromstring(tool("dump", "manifest", "--module=base"))
cfg = json.loads(tool("dump","config"))
check("PAGE_ALIGNMENT_16K" in json.dumps(cfg), "Missing 16 KB page alignment")
android = "{http://schemas.android.com/apk/res/android}"
package = doc.attrib['package']
check(package == "net.bichum.catchhunter", "Unexpected application ID")
check(int(doc.find("uses-sdk").get(android+"targetSdkVersion")) >= 36, "Target SDK below 36")
check(doc.find("application").get(android+"debuggable","false") == "false", "Debuggable release")
perms = {el.get(android+"name") for el in doc if el.tag.startswith("uses-permission")}
allowed = {"android.permission."+s for s in ("INTERNET","ACCESS_NETWORK_STATE","CAMERA","VIBRATE")}
check(perms - {package+".DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION"} == allowed, "Review changed permissions "+str(perms))
print("PASS",package,doc.get(android+"versionName"),"bundletool, permissions, target SDK, 16 KB alignment")
with zipfile.ZipFile(a.bundle) as z:
    check(z.testzip() is None,"Archive CRC mismatch")
    files = {str(p.relative_to(root/"app/src/main")):p for p in (root/"app/src/main/assets/game").rglob("*") if p.is_file()}
    bundle = {k[5:] for k in z.namelist() if k.startswith("base/assets/game/") and not k.endswith("/")}
    check(files.keys() == bundle, "Embedded files differ from the project")
    for name, src in files.items():
        check(z.read("base/"+name) == src.read_bytes(), "Asset mismatch "+name)
    check(not any(n.lower().endswith((".apk",".aab",".jks",".keystore")) for n in z.namelist()), "Unexpected embedded app/key")
    for n in z.namelist():
        if n.endswith((".dex",".js",".html")):
            data = z.read(n)
            for forbidden in (b'CatchHunterUpdates', b'REQUEST_INSTALL_PACKAGES',b'catchInstallRequested', b'catchhunter-preview/latest.properties'):
                check(forbidden not in data,"Self-installer remnant in "+n)
    print("PASS",len(files),"game assets including",sum(n.endswith(".mp3") for n in files),"MP3 packs")
    signed = any(re.fullmatch(r"META-INF/.*\.(RSA|DSA|EC)",n) for n in z.namelist())
    if signed:
        result = subprocess.check_output(["jarsigner","-J-Duser.language=en","-verify",str(a.bundle)],text=True)
        check("jar verified" in result and "unsigned entries" not in result, "Check signing certificate")
        print("Signed. Compare certificate fingerprint to the publisher's upload key before submission.")
    else:
        check(not a.require_signed,"Unsigned bundle cannot be submitted.")
        print("UNSIGNED. For inspection only. Do not upload to Play.")
print("SHA256",hashlib.sha256(a.bundle.read_bytes()).hexdigest())
