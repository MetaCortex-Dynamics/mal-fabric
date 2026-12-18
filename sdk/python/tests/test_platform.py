import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

from fabricspec import Fabric, Problem, read, write, diagnose, replay, examples, core

BASE = "4929b244d95e5ce1c568c0237c84b8a143406ee71f551bd4b0b9d9a0e31321ae"
NEXT = "435c3f3bba2d05ff6ec2bc29de1a7d069001832f0a20abd83873e9b6a01dc6c1"
ROUTE = "fef9bbda8cd370ea0eb767d882a81ad5b536e0f5aac653b4f13c80efb18a6802"
TRACE = "e99ceb576d458bd5ec2334a17d9bd35381d1482bfa242874d581070f9ecd82de"
E = examples()
TEXT, VISUAL = E["approach-text"], E["approach-visual"]
OBS = E["replay-fixture"]["observations"]


class Platform(unittest.TestCase):
    def setUp(self):
        work = tempfile.TemporaryDirectory()
        self.addCleanup(work.cleanup)
        self.root = Path(work.name)
        self.path = self.root / "test.fabric"
        self.f = Fabric.create(self.path)
        self.initial = self.path.read_bytes()

    def cli(self, *args, code=0):
        result = subprocess.run([sys.executable,"-B","-m","fabricspec",*args,"--json"],
                                capture_output=True,text=True,encoding="utf-8")
        self.assertEqual(result.returncode,code,result.stdout+result.stderr)
        return json.loads(result.stdout)

    def commit(self,edit=TEXT):
        p = self.f.preview(edit)
        self.f.accept(p)
        return self.f.submit(p)

    def test_P01_reopen_and_digest(self):
        self.assertEqual(Fabric(self.path).check()["digest"],BASE)
        doc = self.f.inspect()
        doc["digest"] = "0"*64
        self.path.write_text(json.dumps(doc))
        with self.assertRaisesRegex(Problem,"PROVENANCE"):
            self.f.check()

    def test_P02_confluent(self):
        x = self.f.preview(TEXT)
        y = self.f.preview(VISUAL,"visual")
        for k in ["edits","candidate_digest","proposal_id","delta"]:
            self.assertEqual(x[k],y[k])
        self.assertEqual(x["candidate_digest"],NEXT)
        self.assertEqual(x["delta"]["added_routes"][0]["route_id"],ROUTE)
        self.assertEqual(self.initial,self.path.read_bytes())

    def test_P03_drag_and_move(self):
        loc = lambda d: {"containment_path":["behavior","behavior_block","visible_fabric"],
                         "triad_position":{"kind":"INTERIOR","dimension":d}}
        drag = dict(kind="DRAG",cell_id="enemy_flee",from_location=loc("□S"),to_location=loc("□S"),x=81,y=29)
        self.assertEqual(self.f.preview(drag,"visual")["delta"],{})
        drag["to_location"] = loc("□F")
        p = self.f.preview(drag,"visual")
        self.assertEqual(p["edits"][0]["kind"],"MOVE")
        move = p["delta"]["moved_cells"][0]
        self.assertEqual((move["from"],move["to"]),(loc("□S"),loc("□F")))

    def test_P04_idempotent(self):
        self.commit()
        p = self.f.preview(TEXT)
        self.assertEqual(p["status"],"NO_OP")
        with self.assertRaises(Problem):
            self.f.accept(p)
        self.assertEqual(self.f.check()["commits"],1)

    def test_P05_invalid_target(self):
        with self.assertRaises(Problem) as e:
            self.f.preview(E["invalid-target"],"visual")
        o = e.exception.result
        self.assertEqual((o["verdict"],o["stage"]),("NO","V3_1_DRC_GUARDED_NORMALIZE"))
        self.assertIn("TARGET_ROLE_INVALID",o["because"])
        self.assertEqual(self.initial,self.path.read_bytes())

    def test_P06_crossings(self):
        f = Fabric.create(self.root/"x","crossing")
        original = f.path.read_bytes()
        for mode, verdict, field in [("missing_evidence","MAYBE","evidence_obligations"),
                                      ("missing_capability","NO","missing_capabilities")]:
            with self.assertRaises(Problem) as e:
                f.preview(TEXT,evidence_mode=mode)
            self.assertEqual(e.exception.result["verdict"],verdict)
            self.assertTrue(e.exception.result["receipts"][0][field])
            self.assertEqual(f.path.read_bytes(),original)

    def test_P07_second_process_stale(self):
        p = self.f.preview(TEXT)
        self.f.accept(p)
        self.assertEqual(self.path.read_bytes(),self.initial)
        # Simulate another checkout atomically replacing this checkout with a newer commit.
        other = Fabric.create(self.root/"new")
        q = other.preview(dict(TEXT,source_cell="enemy_flee"))
        other.accept(q)
        file = self.root/"q"
        write(file,q)
        self.cli("submit",other.path,file)
        os.replace(other.path,self.path)
        fresh = self.path.read_bytes()
        with self.assertRaisesRegex(Problem,"STALE"):
            self.f.submit(p)
        self.assertEqual(self.path.read_bytes(),fresh)

    def test_P08_atomic_batch_and_mismatch(self):
        with self.assertRaises(Problem) as e:
            self.f.preview([VISUAL,E["invalid-target"]],"visual")
        self.assertEqual(len(e.exception.result["receipts"]),2)
        p = self.f.preview(TEXT)
        self.f.accept(p)
        p["candidate_digest"] = "0"*64
        with self.assertRaises(Problem) as e:
            self.f.submit(p)
        self.assertEqual(e.exception.result["verdict"],"NOT_SAME")
        self.assertEqual(self.path.read_bytes(),self.initial)

    def test_P09_consumed(self):
        p = self.f.preview(TEXT)
        with self.assertRaisesRegex(Problem,"ACCEPT_REQUIRED"):
            self.f.submit(p)
        self.f.accept(p)
        self.assertEqual(self.f.submit(p)["digest"],NEXT)
        with self.assertRaisesRegex(Problem,"STALE"):
            self.f.submit(p)
        self.assertEqual(self.f.check()["commits"],1)

    def test_P10_no_hot_swap(self):
        active = self.f.reset()
        active.step(OBS[0])
        self.commit()
        with self.assertRaisesRegex(Problem,"RESET_REQUIRED"):
            active.step(OBS[1])
        new = self.f.reset()
        for key in ["binding_id","run_id","fabric_digest"]:
            self.assertNotEqual(new.identity()[key],active.identity()[key])

    def test_P11_two_process_replay(self):
        f = Fabric.create(self.root/"g","game")
        a,b = [self.cli("run",f.path,"--out",self.root/k) for k in ["one","two"]]
        self.assertEqual(a,b)
        self.assertEqual(a["trace_digest"],TRACE)
        self.assertEqual(a["ordered_tick_receipts"][-1]["run_status"],"RUNNING")
        self.assertEqual(replay(a)["comparison"],"SAME")

    def test_P12_terminal(self):
        b,h = diagnose("blocked"),diagnose("halted")
        self.assertEqual((b["run_status"],h["run_status"]),("BLOCKED","HALTED"))
        self.assertEqual(b["blocked_reasons"][0],dict(kind="PARTIAL_INPUT",subject_id="approach_gate",details=["CONSEQUENT"]))
        self.assertFalse(h["blocked_reasons"])

    def test_P13_copy_digest(self):
        t = self.f.run()
        t["ordered_tick_receipts"][4]["game_tick_input_digest"] = "0"*64
        d = replay(t,fabric=self.f)
        self.assertEqual((d["verdict"],d["tick"],d["field"]),("NOT_SAME",4,"game_tick_input_digest"))

    def test_P14_cli_parity(self):
        self.assertEqual(self.cli("check",self.path),self.f.check())
        for k in ["approach-visual","invalid-target"]:
            path = self.root/k
            write(path,E[k])
            try:
                expected,code = self.f.preview(E[k],"visual"),0
            except Problem as exc:
                expected,code = exc.result,3
            self.assertEqual(self.cli("preview",self.path,"--visual",path,code=code),expected)

    def test_P15_intent_and_import(self):
        with self.assertRaises(Problem) as e:
            self.f.preview("make it sparkle","intent")
        self.assertEqual(e.exception.result["verdict"],"MAYBE")
        target = self.root/"vendor"
        shutil.copytree(core.VENDOR,target)
        (target/"static_fabric_v0_1_0/kernel.py").write_bytes(b"changed")
        with patch.object(core,"VENDOR",target):
            with self.assertRaisesRegex(Problem,"IMPORT_MISMATCH"):
                self.f.check()

    def test_behavior(self):
        before = self.f.behavior()["behavior"]
        self.commit()
        after = self.f.behavior()["behavior"]
        self.assertEqual([r["input"] for r in before],[r["input"] for r in after])
        self.assertEqual(before[0]["state"],after[0]["state"])
        self.assertEqual(before[1]["state"]["enemy_mode"],"PATROL")
        self.assertEqual(after[1]["state"]["enemy_mode"],"APPROACH")
        self.assertEqual(after[1]["state"]["enemy_position"],[3,0])

    def test_pending_and_reject(self):
        p = self.f.preview(TEXT)
        self.f.accept(p)
        with self.assertRaisesRegex(Problem,"PENDING"):
            self.f.reset()
        self.f.reject(p)
        self.assertEqual(self.f.check()["commits"],0)
        self.assertFalse(self.f.approval.exists())

    def test_two_writers(self):
        p = self.f.preview(TEXT)
        self.f.accept(p)
        write(self.root/"p",p)
        cmd = [sys.executable,"-B","-m","fabricspec","submit",self.path,self.root/"p","--json"]
        processes = [subprocess.Popen(cmd,stdout=subprocess.PIPE,stderr=subprocess.PIPE) for _ in range(2)]
        for proc in processes:
            proc.communicate(timeout=30)
        self.assertEqual(sorted(proc.returncode for proc in processes),[0,5])
        self.assertEqual(self.f.check()["commits"],1)

    def test_restore_receipt(self):
        self.commit()
        obj = read(self.path)
        obj["history"][0]["receipt"]["commit_identity"] = "0"*64
        self.path.write_text(json.dumps(obj))
        with self.assertRaisesRegex(Problem,"RECEIPT_MISMATCH"):
            self.f.check()

    def test_disconnect_and_return(self):
        p = self.f.preview(TEXT)
        self.commit()
        self.commit({"kind":"DISCONNECT","route_id":ROUTE})
        self.assertEqual(self.f.check()["digest"],BASE)
        with self.assertRaisesRegex(Problem,"STALE"):
            self.f.accept(p)

