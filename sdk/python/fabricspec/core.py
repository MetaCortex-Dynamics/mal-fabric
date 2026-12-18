"""Adapter for the pinned, unmodified mal-fabric demo kernels."""
from __future__ import annotations
import hashlib
import importlib.util
import json
import os
import sys
import tempfile
import time
from contextlib import contextmanager
from pathlib import Path


class Problem(ValueError):
    def __init__(self, reason, verdict="NOT_SAME", **details):
        super().__init__(reason)
        self.result = dict(verdict=verdict, because=reason, **details)


ROOT = Path(__file__).resolve().parent
VENDOR = ROOT / "vendor"


def sha(data):
    return hashlib.sha256(data).hexdigest()


def verify():
    manifest = (ROOT / "vendor.sha256").read_bytes()
    if sha(manifest) != "d8621c13fd0eea325a667d4d02164caf8dda4e92dba72eb6f47f68f1733dc4dd":
        raise Problem("IMPORT_MANIFEST_MISMATCH")
    if sha((ROOT / "examples/replay-fixture.json").read_bytes()) != "22934ee33edf907f7158077464b5eb96b2fe40498400fede6d2eb953a9e8eefd":
        raise Problem("INPUT_FIXTURE_MISMATCH")
    for line in manifest.decode().splitlines():
        digest, name = line.split(maxsplit=1)
        path = VENDOR / name
        if not path.is_file() or sha(path.read_bytes()) != digest:
            raise Problem("IMPORT_MISMATCH", subject=name)


verify()
spec = importlib.util.spec_from_file_location("fabricspec._game", VENDOR / "demo_003_game_loop_binding/game_loop.py")
game = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = game
spec.loader.exec_module(game)
d1, d2, static, runtime = game.demo1, game.demo2, game.v31, game.v33
digest = runtime.program_digest



def _unique(items):
    obj = dict(items)
    if len(obj) != len(items):
        raise Problem("DUPLICATE_JSON_KEY", "NO")
    return obj


def _bad_number(number):
    raise Problem("NONFINITE_JSON_NUMBER", "NO")


def read(path):
    return json.loads(Path(path).read_text(encoding="utf-8"), object_pairs_hook=_unique, parse_constant=_bad_number)


def examples():
    return {p.stem: read(p) for p in sorted((ROOT / "examples").glob("*.json"))}


def _bytes(obj):
    return (json.dumps(obj, ensure_ascii=False, sort_keys=True, indent=2, allow_nan=False) + "\n").encode()


def write(path, obj):
    """Create a new JSON file. Never overwrite a user's existing artifact."""
    path = Path(path)
    data = _bytes(obj)
    with path.open("xb") as out:
        out.write(data)


def _replace(path, obj):
    fd, name = tempfile.mkstemp(dir=path.parent)
    try:
        with os.fdopen(fd, "wb") as out:
            out.write(_bytes(obj))
            out.flush()
            os.fsync(out.fileno())
        os.replace(name, path)
    finally:
        Path(name).unlink(missing_ok=True)


@contextmanager
def _locked(path):
    lock = Path(str(path) + ".lock")
    end = time.monotonic() + 10
    while True:
        try:
            lock.mkdir()
            break
        except FileExistsError:
            if time.monotonic() >= end:
                raise Problem("WORKSPACE_BUSY", "MAYBE", subject=str(lock))
            time.sleep(0.03)
    try:
        yield
    finally:
        lock.rmdir()


def _base(name):
    if name == "game":
        return game.committed_game_session().base.fabric
    if name in ("visible", "crossing"):
        return d1.fixture_fabric(action_region="□F" if name == "crossing" else "□S")
    raise Problem("UNKNOWN_FIXTURE", "NO")


def _document(fixture, program, history):
    result = static.drc(program)
    if not result.admitted:
        raise Problem(result.because, "NO", stage="V3_1_DRC_FINAL")
    return dict(schema="fabricspec.local/1", imports=d1.KERNEL_HASHES, fixture=fixture,
                program=static.primitive_dict(program), digest=digest(program), history=history)


class _Typed:
    backend_name = "FABRIC_EDIT"
    def __init__(self, edits):
        self.edits = tuple(edits)

    def parse(self, request, context):
        return d2.ParsedProposalSyntax("FABRIC_EDIT", d2.ProposalAST("FABRIC_EDIT", ()),
                                       self.edits, "Explicit typed edit")


def _project(program, surface, source):
    if surface == "intent":
        if not isinstance(source, str):
            raise Problem("EXPECTED_INTENT_TEXT", "NO")
        parsed = d2.DeterministicGrammar().parse(
            d2.IntentRequest(source, digest(program)), d2.project_context(program))
        if isinstance(parsed, d2.ProposalParseResult):
            raise Problem(parsed.status, "MAYBE", obligations=list(parsed.needed))
        return [static.edit_dict(edit) for edit in parsed.proposed_edits]
    if surface not in ("visual", "text"):
        raise Problem("UNKNOWN_SURFACE", "NO")
    items = source if isinstance(source, list) else [source]
    if not items or any(not isinstance(p, dict) for p in items):
        raise Problem("EXPECTED_EDIT_OR_NONEMPTY_LIST", "NO")
    return items


def _evaluate(program, revision, surface, source, mode):
    if mode not in ("full", "missing_capability", "missing_evidence"):
        raise Problem("UNKNOWN_FIXTURE_EVIDENCE", "NO")
    session = d1.DemoSession()
    session.fabric = program
    staged, edits, checks = program, [], []
    for i, item in enumerate(_project(program, surface, source)):
        successor, result, edit = session._evaluate_one(
            staged, "VISUAL" if surface == "visual" else "TEXT", item, mode)
        if edit is None or result.disposition == "NO_OP":
            continue
        check = d1.admission_view(result)
        check.update(index=i, edit=static.edit_dict(edit))
        checks.append(check)
        if result.terminal_verdict != "IF_THEN":
            raise Problem(result.because or result.disposition, result.terminal_verdict or "NO",
                          stage=result.stage, receipts=checks, subject=item, base_digest=digest(program))
        edits.append(edit)
        staged = successor
    if not edits or static.same_fabric(program, staged):
        return dict(verdict="IF_THEN", status="NO_OP", base_digest=digest(program),
                    candidate_digest=digest(program), edits=[], delta={}), None
    vibe = d2.VibeSession(session, _Typed(edits))
    vibe.propose("Explicit typed edit")
    env = vibe.current
    if not static.same_fabric(staged, env.candidate):
        raise Problem("STAGING_MISMATCH")
    report = dict(schema="fabricspec.proposal/1", status="PROPOSED", verdict="IF_THEN",
                  revision=revision, base_digest=digest(program), surface=surface, source=source,
                  evidence_mode=mode, edits=[static.edit_dict(e) for e in edits], receipts=checks,
                  candidate_digest=digest(staged), proposal_id=env.proposal.proposal_id,
                  delta=env.diff.semantic_delta())
    return report, vibe


def _recheck(program, revision, report):
    if report.get("revision") != revision or report.get("base_digest") != digest(program):
        raise Problem("STALE", current=digest(program))
    expected, vibe = _evaluate(program, revision, report["surface"], report["source"], report["evidence_mode"])
    if vibe is None or _bytes(report) != _bytes(expected):
        raise Problem("PROPOSAL_MISMATCH")
    return vibe


def _commit(program, revision, proposal):
    vibe = _recheck(program, revision, proposal)
    vibe.accept()
    envelope = vibe.current
    vibe.submit_admission(proposal["evidence_mode"])
    if vibe.last_event != "GOVERNED_CANDIDATE_COMMITTED":
        raise Problem(vibe.last_event, "MAYBE" if "MAYBE" in vibe.last_event else "NO",
                      receipts=list(vibe.current.admission_receipts))
    entry = dict(proposal=proposal, receipt=vibe.history[-1].canonical(),
                 admissions=list(envelope.admission_receipts))
    return vibe.base.fabric, entry


def _initial(fixture):
    return sha(_bytes(["fabricspec.local/1", fixture, d1.KERNEL_HASHES]))


def _next(revision, entry):
    return sha(_bytes([revision, entry]))


def _restore(path):
    verify()
    doc = read(path)
    fixture = doc["fixture"]
    program = _base(fixture)
    revision = _initial(fixture)
    if not isinstance(doc["history"], list):
        raise Problem("INVALID_HISTORY")
    for entry in doc["history"]:
        program, observed = _commit(program, revision, entry["proposal"])
        if _bytes(observed) != _bytes(entry):
            raise Problem("COMMIT_RECEIPT_MISMATCH")
        revision = _next(revision, observed)
    if _bytes(doc) != _bytes(_document(fixture, program, doc["history"])):
        raise Problem("PROGRAM_OR_PROVENANCE_MISMATCH")
    return doc, program, revision


class Fabric:
    """A local program. Review artifacts and run state are separate from program bytes."""
    def __init__(self, path):
        self.path = Path(path).resolve()
        self.approval = Path(str(self.path) + ".pending")

    @classmethod
    def create(cls, path, fixture="visible"):
        verify()
        obj = cls(path)
        with _locked(obj.path):
            if obj.approval.exists():
                raise Problem("ORPHANED_ACCEPTANCE")
            write(obj.path, _document(fixture, _base(fixture), []))
        return obj

    def check(self):
        doc, program, revision = _restore(self.path)
        return dict(verdict="IF_THEN", fixture=doc["fixture"], digest=doc["digest"],
                    revision=revision, commits=len(doc["history"]), cells=len(program.cells),
                    routes=len(program.routes))

    def inspect(self):
        doc, _, _ = _restore(self.path)
        return doc

    def preview(self, source, surface="text", evidence_mode="full"):
        _, program, rev = _restore(self.path)
        report, _ = _evaluate(program, rev, surface, source, evidence_mode)
        return report

    def diff(self, proposal):
        _, program, rev = _restore(self.path)
        _recheck(program, rev, proposal)
        return {k: proposal[k] for k in ("base_digest", "candidate_digest", "delta", "proposal_id")}

    def accept(self, proposal):
        with _locked(self.path):
            _, program, rev = _restore(self.path)
            vibe = _recheck(program, rev, proposal)
            vibe.accept()
            token = dict(status=vibe.current.status, proposal_id=proposal["proposal_id"],
                         revision=rev, review_sha256=sha(_bytes(proposal)))
            if self.approval.exists():
                prior = read(self.approval)
                if prior.get("revision") == rev and prior != token:
                    raise Problem("RESOLVE_PENDING_ACCEPTANCE_FIRST", "MAYBE")
            _replace(self.approval, token)
            return token

    def reject(self, proposal):
        with _locked(self.path):
            if not self.approval.exists() or read(self.approval)["review_sha256"] != sha(_bytes(proposal)):
                raise Problem("NO_MATCHING_ACCEPTANCE", "NO")
            self.approval.unlink()
            return dict(status="REJECTED", proposal_id=proposal["proposal_id"])

    def submit(self, proposal):
        with _locked(self.path):
            original = self.path.read_bytes()
            doc, program, rev = _restore(self.path)
            if proposal.get("revision") != rev:
                raise Problem("STALE", current=doc["digest"])
            if not self.approval.exists():
                raise Problem("ACCEPT_REQUIRED", "NO")
            expected = dict(status=d2.ACCEPTED_FOR_ADMISSION, proposal_id=proposal["proposal_id"],
                            revision=rev, review_sha256=sha(_bytes(proposal)))
            if read(self.approval) != expected:
                raise Problem("ACCEPTED_REVIEW_MISMATCH")
            successor, entry = _commit(program, rev, proposal)
            new = _document(doc["fixture"], successor, doc["history"] + [entry])
            if self.path.read_bytes() != original:
                raise Problem("STALE")
            _replace(self.path, new)
            # A consumed token has an old revision, even after a crash during cleanup.
            try:
                self.approval.unlink(missing_ok=True)
            except OSError:
                pass
            return dict(status="COMMITTED", digest=new["digest"], commit=entry["receipt"],
                        receipts=entry["admissions"])

    def reset(self):
        with _locked(self.path):
            original = self.path.read_bytes()
            doc, program, rev = _restore(self.path)
            if self.approval.exists() and read(self.approval)["revision"] == rev:
                raise Problem("RESOLVE_PENDING_ACCEPTANCE_FIRST", "MAYBE")
            session = d1.DemoSession()
            session.fabric = program
            engine = game.GameLoopEngine(d2.VibeSession(session), binding=game.default_binding(program))
            if self.path.read_bytes() != original:
                raise Problem("STALE")
            return Run(self, engine, original, rev)

    def behavior(self, observations=None):
        """Project each committed game state and its actual effects."""
        active = self.reset()
        rows = []
        for obs in _observations(observations):
            receipt = active.step(obs.canonical())
            state = active._engine.game_state.canonical()
            if game.canonical_digest(state) != receipt["post_game_state_digest"]:
                raise Problem("STATE_PROJECTION_MISMATCH")
            rows.append(dict(tick=receipt["tick_index"], input=obs.canonical(), state=state,
                             effects=active._engine.effect_batches[-1].canonical()["effects"]))
        return dict(run_id=active.identity()["run_id"], behavior=rows)

    def run(self, observations=None):
        active = self.reset()
        for obs in _observations(observations):
            active.step(obs.canonical())
        return active.trace()


def _observations(observations):
    if observations is None:
        observations = read(ROOT / "examples/replay-fixture.json")["observations"]
    if isinstance(observations, dict):
        if set(observations) != {"fixture_id", "initial_game_state", "observations"} or (
            _bytes(observations["initial_game_state"]) != _bytes(game.DEFAULT_GAME_STATE.canonical())
        ):
            raise Problem("UNSUPPORTED_INITIAL_STATE_OR_ENVELOPE", "NO")
        observations = observations["observations"]
    if not isinstance(observations, list) or not observations:
        raise Problem("EXPECTED_NONEMPTY_OBSERVATION_ARRAY", "NO")
    for item in observations:
        if not isinstance(item, dict) or set(item) != {"player_near", "health_low"} or any(
                type(v) is not bool for v in item.values()):
            raise Problem("EXPECTED_BOOLEAN_PLAYER_NEAR_AND_HEALTH_LOW", "NO")
        yield game.ObservationSet(**item)


class Run:
    def __init__(self, fabric, engine, snapshot, revision):
        self.fabric, self._engine, self._snapshot, self.revision = fabric, engine, snapshot, revision

    def identity(self):
        return self._engine.run_identity.canonical()

    def step(self, observation):
        with _locked(self.fabric.path):
            if self.fabric.path.read_bytes() != self._snapshot:
                raise Problem("RESET_REQUIRED")
            self._engine.advance_logical_tick(next(_observations([observation])))
            return self._engine.receipts[-1].canonical()

    def trace(self):
        return self._engine.trace.canonical()


def compare(reference, observed):
    """Report the first difference in canonical receipt order, even with a copied digest."""
    def diff(key, a, b, tick=None):
        return dict(verdict="NOT_SAME", field=key, tick=tick, expected=a, observed=b)
    keys = {"run_id", "ordered_tick_receipts", "trace_digest"}
    for obj in (reference, observed):
        if not isinstance(obj, dict) or set(obj) != keys or not isinstance(obj["ordered_tick_receipts"], list):
            raise Problem("TRACE_SHAPE", "MAYBE")
    if reference["run_id"] != observed["run_id"]:
        return diff("run_id", reference["run_id"], observed["run_id"])
    left, right = [t["ordered_tick_receipts"] for t in (reference, observed)]
    fields = list(game.GameTickReceipt.__dataclass_fields__)
    for i, (a, b) in enumerate(zip(left, right)):
        if any(not isinstance(x, dict) or set(x) != set(fields) for x in (a, b)):
            raise Problem("RECEIPT_SHAPE", "MAYBE", tick=i)
        for key in fields:
            if _bytes(a[key]) != _bytes(b[key]):
                return diff(key, a[key], b[key], i)
    if len(left) != len(right):
        return diff("receipt_count", len(left), len(right), min(len(left), len(right)))
    if reference["trace_digest"] != observed["trace_digest"]:
        return diff("trace_digest", reference["trace_digest"], observed["trace_digest"])
    payload = {k: observed[k] for k in ("run_id", "ordered_tick_receipts")}
    if game.canonical_digest(payload) != observed["trace_digest"]:
        raise Problem("TRACE_DIGEST_MISMATCH")
    return dict(verdict="IF_THEN", comparison="SAME", ticks=len(left), trace_digest=observed["trace_digest"],
                last_status=left[-1]["run_status"] if left else None)


def replay(capture=None, *, fabric=None, observations=None):
    verify()
    if fabric is None:
        if observations is not None:
            raise Problem("CUSTOM_INPUT_REQUIRES_LOCAL_FABRIC", "NO")
        fresh = game.replay(list(_observations(None)))[0].canonical()
        golden = read(VENDOR / "demo_003_game_loop_binding/replay-trace.json")
        check = compare(golden, fresh)
        if check["verdict"] != "IF_THEN" or capture is None:
            return check
    else:
        if capture is None:
            raise Problem("CAPTURE_REQUIRED", "NO")
        fresh = fabric.run(observations)
    return compare(fresh, capture)


def diagnose(fixture):
    session = d1.DemoSession()
    if fixture == "blocked":
        return session.runtime_blocked_fixture()["runtime"]
    if fixture == "halted":
        return session.runtime_halted_fixture()["runtime"]
    raise Problem("UNKNOWN_DIAGNOSTIC", "NO")
