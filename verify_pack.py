"""Rebuild in an isolated home, run six real read-only MCP searches and verify receipts.
Run from the repo root after npm ci --ignore-scripts.
An optional output directory receives fresh proofs. No actual webhook input or host secrets."""
import json, os, pathlib, subprocess, tempfile, sys, shutil, hashlib
root=pathlib.Path(__file__).resolve().parent
output=pathlib.Path(sys.argv[1]).resolve() if len(sys.argv)>1 else pathlib.Path(tempfile.mkdtemp(prefix="replay-proof-"))
output.mkdir(parents=True,exist_ok=True)
def command(tool,*args):
 # Run the package's actual JS entry point; do not depend on POSIX .bin shims
 # or Windows .cmd shell quoting rules. npm ci installs these pinned packages.
 packages={"knolo-box":"box","knolo-mcp":"mcp","knolo":"cli"}
 package=root/"node_modules"/"@knolo"/packages[tool]
 metadata=json.loads((package/"package.json").read_text(encoding="utf-8"))
 entry=(package/metadata["bin"][tool]).resolve()
 if not entry.is_file() or package.resolve() not in entry.parents:
  raise RuntimeError("Invalid package binary: "+tool)
 return [shutil.which("node") or "node",str(entry),*map(str,args)]
def run(tool,*args,env=None):
 return subprocess.run(command(tool,*args),check=True,capture_output=True,text=True,encoding="utf-8",env=env).stdout
queries=[("identity",'"delivery receipt"'),("ordering",'"sequence gaps"'),("collision",'"conflicting event"'),("replay",'"replay the prefix"'),("hold",'"separate confirmed state"'),("scope",'"scope of evidence"')]
with tempfile.TemporaryDirectory(prefix="replay-home-") as t:
 home=pathlib.Path(t); managed=home/"managed"; managed.mkdir()
 env={**os.environ,"HOME":str(home),"USERPROFILE":str(home)}
 conf=home/"box.json"; run("knolo-box","init","--config",conf,"--skills",root/"skills","--managed-skills",managed,"--agent","replay-guard",env=env)
 run("knolo-box","build","--config",conf,env=env)
 export=home/"export";export.mkdir()
 report=json.loads(run("knolo-box","export","--config",conf,"--out",export,"--license","Apache-2.0",env=env))
 assert report["ok"] and not report["findings"] and {i["scope"] for i in report["images"]}=={"skills"}
 # Use a fresh copied image, with a consumer mount that has no publisher sources.
 img=output/"skills.v5"; shutil.copyfile(export/"skills.v5",img)
 pin=report["images"][0]; assert hashlib.sha256(img.read_bytes()).hexdigest()==pin["sha256"]
 cfg=json.loads((home/".knolo/box/knolo-mcp-shared.json").read_text(encoding="utf-8"))
 cfg["mounts"][0]["path"]=str(img); cfg["mounts"][0].pop("sourceRoots",None)
 cfg["auditDir"]=str(home/"consumer-audit"); config=home/"mount.json";config.write_text(json.dumps(cfg),encoding="utf-8")
 p=subprocess.Popen(command("knolo-mcp","--config",config),stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,encoding="utf-8",env=env)
 number=0
 def call(method,params,notify=False):
  global number
  msg={"jsonrpc":"2.0","method":method,"params":params}
  if not notify:number+=1;msg["id"]=number
  p.stdin.write(json.dumps(msg)+"\n");p.stdin.flush()
  if notify:return None
  while True:
   line=p.stdout.readline()
   if not line:raise RuntimeError(p.stderr.read())
   reply=json.loads(line)
   if reply.get("id")==number:
    assert "error" not in reply, reply
    return reply["result"]
 def tool(name,args):
  r=call("tools/call",{"name":name,"arguments":args})
  assert not r.get("isError"),r
  return r.get("structuredContent") or json.loads(r["content"][0]["text"])
 results=[]
 try:
  call("initialize",{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"replay-guard-proof","version":"0.1.0"}})
  call("notifications/initialized",{},notify=True)
  for name,q in queries:
   result=tool("knolo_search",{"query":q,"imageIds":["skills"],"limit":2});hits=result["hits"]
   assert hits and f"skills/{name}/SKILL.md" in hits[0]["excerpt"],(name,hits)
   h=hits[0]; assert h["stateRoot"]==pin["stateRoot"] and h["match"]=="all"
   bundle=output/(name+".receipt.json")
   if bundle.exists():raise FileExistsError(bundle)
   run("knolo","receipt","export",h["receiptId"],"--config",config,"--out",bundle,"--redact",env=env)
   ver=json.loads(run("knolo","receipt","verify",bundle,"--pack",img,env=env))
   cite=json.loads(run("knolo","receipt","cite",bundle,"--pack",img,env=env))
   assert ver["ok"] and ver["integrity"]=="record-and-replay" and ver["decision"]=="allow" and ver["redactedCaller"]
   results.append({"rule":name,"query":q,"verify":ver,"cite":cite})
  assert not tool("knolo_search",{"query":"zymurgyquartzfishxyz","imageIds":["skills"],"limit":2})["hits"]
 finally:p.terminate();p.wait()
 # Deliberately corrupt a copy; never mutate the valid submitted image.
 bad=home/"damaged.v5"; raw=bytearray(img.read_bytes());raw[-1]^=1;bad.write_bytes(raw)
 reject=subprocess.run(command("knolo","receipt","verify",output/"identity.receipt.json","--pack",bad),capture_output=True,text=True,encoding="utf-8",env=env)
 assert reject.returncode!=0,"damaged image must be rejected"
 (output/"pin.json").write_text(json.dumps({k:pin[k] for k in ("sha256","stateRoot","bytes","chunks")},indent=2)+"\n",encoding="utf-8")
 (output/"verification.json").write_text(json.dumps({"positiveQueries":len(results),"negativeQueryPassed":True,"damagedCopyRejected":True,"findings":[],"results":results},indent=2)+"\n",encoding="utf-8")
 print(json.dumps({"verified":len(results),"negativeQueryPassed":True,"damagedCopyRejected":True,"pin":pin["sha256"]}))
