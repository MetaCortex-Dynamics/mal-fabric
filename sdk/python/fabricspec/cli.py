"""Terminal client for fabricspec. All semantic decisions stay in the SDK."""
import argparse
import json
import sys
from pathlib import Path
from .core import Fabric, Problem, diagnose, examples, read, replay, write


def parser():
    p = argparse.ArgumentParser(prog="fabric", description="Local FabricSpec preview • fixture evidence only")
    p.add_argument("--version", action="version", version="0.1.0a1")
    sub = p.add_subparsers(dest="command", required=True)
    def action(name, help_text, local=False):
        a = sub.add_parser(name, help=help_text)
        a.add_argument("--json", action="store_true", help="emit the complete SDK record")
        if local:
            a.add_argument("program", type=Path)
        return a
    a = action("examples", "copy the edit and observation examples to a new directory")
    a.add_argument("directory", type=Path)
    a = action("open", "create a local program from a verified fixture")
    a.add_argument("--fixture", choices=["visible","crossing","game"], default="visible")
    a.add_argument("--out", type=Path, required=True)
    action("check", "reconstruct and verify a program and its receipts", True)
    action("inspect", "show program, placements, routing and history", True)
    a = action("preview", "preview a typed edit, gesture or bounded intent", True)
    source = a.add_mutually_exclusive_group(required=True)
    source.add_argument("--text", type=Path)
    source.add_argument("--visual", type=Path)
    source.add_argument("--intent")
    a.add_argument("--out", type=Path)
    a.add_argument("--evidence", choices=["full","missing_evidence","missing_capability"], default="full")
    for name, desc in [("diff","recompute a proposal and show changes"),("accept","mark an exact proposal for submission"),
                       ("reject","clear a matching pending acceptance"),("submit","recheck and commit a locally accepted proposal")]:
        action(name,desc,True).add_argument("proposal",type=Path)
    a = action("behavior", "show game actions and positions by tick", True)
    a.add_argument("--inputs",type=Path)
    a = action("run", "reset a run and capture its trace", True)
    a.add_argument("--inputs",type=Path)
    a.add_argument("--out",type=Path,required=True)
    a = action("replay","recompute the reference or a local run, then compare")
    a.add_argument("capture",nargs="?",type=Path)
    a.add_argument("--program",type=Path)
    a.add_argument("--inputs",type=Path)
    a = action("tick","display one recorded tick, indexed from zero")
    a.add_argument("capture",type=Path)
    a.add_argument("index",type=int)
    a = action("diagnose","inspect a blocked or halted reference state")
    a.add_argument("fixture",choices=["blocked","halted"])
    return p


def dispatch(a):
    cmd = a.command
    f = Fabric(a.program) if getattr(a,"program",None) else None
    if cmd == "examples":
        choices = examples()
        a.directory.mkdir()
        for k, obj in choices.items():
            write(a.directory / (k+".json"),obj)
        return {"examples":list(choices),"directory":str(a.directory)}
    if cmd == "open":
        return Fabric.create(a.out,a.fixture).check()
    if cmd in ("check","inspect"):
        return getattr(f,cmd)()
    if cmd == "preview":
        surface = next(s for s in ("text","visual","intent") if getattr(a,s) is not None)
        source = a.intent if surface == "intent" else read(getattr(a,surface))
        result = f.preview(source,surface,a.evidence)
        if a.out and result["status"]=="PROPOSED":
            write(a.out,result)
        return result
    if cmd in ("accept","reject","submit","diff"):
        return getattr(f,cmd)(read(a.proposal))
    if cmd == "behavior":
        return f.behavior(read(a.inputs) if a.inputs else None)
    if cmd in ("run","replay"):
        obs = read(a.inputs) if a.inputs else None
        if cmd=="replay":
            return replay(read(a.capture) if a.capture else None,fabric=f,observations=obs)
        trace = f.run(obs)
        write(a.out,trace)
        return trace
    if cmd=="tick":
        rows = read(a.capture)["ordered_tick_receipts"]
        if not 0 <= a.index < len(rows) or rows[a.index]["tick_index"] != a.index:
            raise Problem("TICK_NOT_FOUND","NO")
        return rows[a.index]
    return diagnose(a.fixture)


def render(obj):
    if "because" in obj or "field" in obj:
        return json.dumps(obj,indent=2,ensure_ascii=False)
    if "behavior" in obj:
        lines = ["Tick   Mode       Position    Effect"]
        for row in obj["behavior"]:
            effects = ", ".join(e["action"] for e in row["effects"]) or "—"
            state = row["state"]
            lines.append(f"{row['tick']:>4}   {state['enemy_mode']:<10} {str(tuple(state['enemy_position'])):<11} {effects}")
        return "\n".join(lines)
    if "delta" in obj:
        lines = [obj.get("status","DIFF")+"  "+obj["base_digest"][:12]+" → "+obj["candidate_digest"][:12]]
        for tag,group in [("+","added_routes"),("-","removed_routes")]:
            for r in obj["delta"].get(group,[]):
                lines.append(f"{tag} {r['source_cell']}.{r['source_role']} → {r['target_cell']}.{r['target_role']}  {r['route_id'][:12]}")
        for c in obj["delta"].get("moved_cells",[]):
            lines.append(f"MOVE {c['cell_id']}  {c['from']} → {c['to']}")
        return "\n".join(lines)
    if "ordered_tick_receipts" in obj:
        ticks = obj["ordered_tick_receipts"]
        return f"{len(ticks)} ticks • inputs exhausted • {ticks[-1]['run_status']}\n{obj['trace_digest']}"
    if obj.get("status") == "COMMITTED":
        return "COMMITTED locally  "+obj["digest"]
    if "commits" in obj:
        return f"{obj['verdict']}  {obj['fixture']} • {obj['cells']} cells • {obj['routes']} routes • {obj['commits']} local commits\n{obj['digest']}"
    return json.dumps(obj,indent=2,ensure_ascii=False)


def main():
    args = parser().parse_args()
    try:
        obj = dispatch(args)
        code = {"NO":3,"MAYBE":4,"NOT_SAME":5}.get(obj.get("verdict"),0)
    except Problem as exc:
        obj = exc.result
        code = {"NO":3,"MAYBE":4,"NOT_SAME":5}[obj["verdict"]]
    except (OSError,ValueError,TypeError,AttributeError,KeyError,IndexError,RecursionError) as exc:
        obj = {"error":type(exc).__name__,"because":str(exc)}
        code = 2
    text = json.dumps(obj,indent=2,ensure_ascii=False) if args.json else render(obj)
    print(text,file=sys.stderr if code and not args.json else sys.stdout)
    return code

