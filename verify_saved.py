"""Verify the *submitted* pack and all six original portable receipts with the official CLI."""
import hashlib, json, pathlib, shutil, subprocess, tempfile
root=pathlib.Path(__file__).resolve().parent
proof=root/"fresh-proof"
pin=json.loads((proof/"pin.json").read_text(encoding="utf-8"))
expected=json.loads((proof/"verification.json").read_text(encoding="utf-8"))
package=root/"node_modules"/"@knolo"/"cli"
metadata=json.loads((package/"package.json").read_text(encoding="utf-8"))
cli=(package/metadata["bin"]["knolo"]).resolve()
node=shutil.which("node") or "node"
assert package.resolve() in cli.parents
image=proof/"skills.v5"
assert hashlib.sha256(image.read_bytes()).hexdigest()==pin["sha256"]
assert len(image.read_bytes())==pin["bytes"]
def run(kind,receipt,img=image,check=True):
 return subprocess.run([node,str(cli),"receipt",kind,str(receipt),"--pack",str(img)],check=check,capture_output=True,text=True,encoding="utf-8")
assert expected["positiveQueries"]==6 and len(expected["results"])==6
for result in expected["results"]:
 receipt=proof/(result["rule"]+".receipt.json")
 verify=json.loads(run("verify",receipt).stdout)
 cite=json.loads(run("cite",receipt).stdout)
 assert verify==result["verify"],result["rule"]
 assert cite==result["cite"],result["rule"]
 print(result["rule"]+": verified and cited "+verify["receiptId"])
with tempfile.TemporaryDirectory(prefix="replay-check-") as work:
 corrupted=pathlib.Path(work)/"corrupted.v5"
 data=bytearray(image.read_bytes());data[-1]^=1;corrupted.write_bytes(data)
 assert run("verify",proof/"identity.receipt.json",corrupted,check=False).returncode!=0
print("Original pack: all six receipts verified; one-byte corruption rejected.")
