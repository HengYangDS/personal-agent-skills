"""Bounded Agent-Reach native source lifecycle fixture; no model or live-session effects."""

from pathlib import Path
import hashlib
import json
import shutil
import subprocess

from hermes_constants import set_hermes_home_override, reset_hermes_home_override
from agent.runtime_cwd import set_session_cwd, reset_session_cwd


STAGE = Path(__file__).resolve().parent
ROOT = STAGE / "library/skills"
HOME = STAGE / "hermes-native-fixture"
SM = "/Users/yheng/.skills-manager/bin/skills-manager-cli"
SID = json.loads((STAGE / "fixture-install.stdout").read_text())["skill_id"]
RECORD = {
    "record_type": "Agent-Reach-original-Manager-Hermes-registry-lifecycle",
    "same_ID": SID,
    "native_model_calls": 0,
    "native_reader": "tools.registry.registry.dispatch",
    "no_live_effects": True,
    "operations": [],
    "native_reads": [],
    "native_writes": [],
    "status": "failed",
}


def native(label, *args):
    argv = [SM, "--skills-root", str(ROOT), "--json", *args]
    result = subprocess.run(argv, capture_output=True, text=True, timeout=15)
    RECORD["operations"].append({
        "label": label, "argv": argv, "exit": result.returncode,
        "stdout": result.stdout, "stderr": result.stderr,
    })
    assert result.returncode == 0, (label, result.stderr)
    parsed = json.loads(result.stdout)
    items = parsed if isinstance(parsed, list) else [parsed]
    for item in items:
        if isinstance(item, dict):
            assert item.get("ok") is not False, (label, item)
            assert not item.get("held_back_removals"), (label, item)
            assert item.get("error") in (None, ""), (label, item)
    return parsed


def main():
    home_token = set_hermes_home_override(HOME)
    cwd_token = set_session_cwd(str(HOME))
    from tools import skills_tool  # Register the original skill_view handler.
    from tools.registry import registry
    from hermes_cli.config import atomic_config_write

    task = "Agent-Reach-qualified-registry-source-lifecycle-20261009"

    def view(label, file=None):
        args = {"name": "agent-reach"}
        if file is not None:
            args["file_path"] = file
        response = registry.dispatch("skill_view", args, task_id=task)
        parsed = json.loads(response) if isinstance(response, str) else response
        RECORD["native_reads"].append({
            "label": label, "file": file or "SKILL.md",
            "complete_native_response": parsed,
        })
        return parsed

    def configure(label, selected):
        path = HOME / "config.yaml"
        before = path.read_text() if path.exists() else None
        atomic_config_write(path, {
            "skills": {"external_dirs": ["skills/agent-reach"] if selected else []},
            "display": {"color": True},
        }, extra_content_on_create="# Owned Agent-Reach native source qualification fixture.\n")
        after = path.read_text()
        RECORD["native_writes"].append({
            "label": label, "before": before, "after": after,
            "native": "atomic_config_write", "cache_reset": False,
        })
        assert "# Owned Agent-Reach native source qualification fixture." in after
        return after

    def read_all(label, expected):
        manager = native(label + "-Manager", "skills", "show", SID)
        assert manager["id"] == SID
        assert manager["markdown"].encode() == (expected / "SKILL.md").read_bytes()
        for file in sorted(str(p.relative_to(expected)) for p in expected.rglob("*") if p.is_file()):
            body = (expected / file).read_bytes()
            response = view(label, None if file == "SKILL.md" else file)
            assert response.get("success") is True, (label, file, response)
            if response.get("dedup"):
                prior = [item for item in RECORD["native_reads"][:-1]
                         if item.get("file") == file
                         and item.get("complete_native_response", {}).get("content", "").encode() == body]
                assert prior and response.get("content_returned") is False, (label, file)
                RECORD["native_reads"][-1]["complete_body_previously_loaded_at"] = prior[-1]["label"]
            else:
                assert response.get("content", "").encode() == body, (label, file)
            assert (ROOT / "agent-reach" / file).read_bytes() == body
            RECORD["native_reads"][-1].update({
                "bytes": len(body), "sha256": hashlib.sha256(body).hexdigest(),
            })
            if file == "SKILL.md":
                (STAGE / "native-selected-SKILL.md").write_bytes(body)

    try:
        for p in (STAGE / "baseline").rglob("*"):
            if p.is_file():
                q = STAGE / "fixture-input" / p.relative_to(STAGE / "baseline")
                q.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(p, q)
        native("restore-baseline-after-caller-failure", "skills", "update", SID)
        native("baseline-preview", "skills", "deploy", SID, "--agent", "agent-reach-native-fixture", "--dry-run")
        native("baseline-deploy", "skills", "deploy", SID, "--agent", "agent-reach-native-fixture")
        before = configure("baseline-reference", True)
        read_all("baseline", STAGE / "baseline")
        for p in (STAGE / "candidate").rglob("*"):
            if p.is_file():
                q = STAGE / "fixture-input" / p.relative_to(STAGE / "candidate")
                q.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(p, q)
        native("candidate-check", "skills", "check", SID)
        native("candidate-update", "skills", "update", SID)
        read_all("candidate", STAGE / "candidate")
        repeat = view("unchanged-native-repeat")
        assert repeat.get("dedup") and repeat.get("content_returned") is False
        native("withdraw-preview", "skills", "undeploy", SID, "--agent", "agent-reach-native-fixture", "--dry-run")
        native("withdraw", "skills", "undeploy", SID, "--agent", "agent-reach-native-fixture")
        configure("withdraw-reference", False)
        assert not (HOME / "skills/agent-reach").is_symlink()
        assert view("withdraw-refusal").get("success") is False
        native("restore-preview", "skills", "deploy", SID, "--agent", "agent-reach-native-fixture", "--dry-run")
        native("restore", "skills", "deploy", SID, "--agent", "agent-reach-native-fixture")
        assert before == configure("restore-reference", True)
        read_all("restored-candidate", STAGE / "candidate")
        for p in (STAGE / "baseline").rglob("*"):
            if p.is_file():
                q = STAGE / "fixture-input" / p.relative_to(STAGE / "baseline")
                q.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(p, q)
        added = STAGE / "library/skills/agent-reach/SKILL_en.md"
        expected_added = (STAGE / "candidate/SKILL_en.md").read_bytes()
        assert added.read_bytes() == expected_added and added.stat().st_mode & 0o777 == 0o644
        added.unlink()
        source_added = STAGE / "fixture-input/SKILL_en.md"
        assert source_added.read_bytes() == expected_added
        source_added.unlink()
        native("baseline-rollback", "skills", "update", SID)
        read_all("rollback-baseline", STAGE / "baseline")
        for p in (STAGE / "candidate").rglob("*"):
            if p.is_file():
                q = STAGE / "fixture-input" / p.relative_to(STAGE / "candidate")
                q.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(p, q)
        native("final-candidate", "skills", "update", SID)
        read_all("final-candidate", STAGE / "candidate")
        status = native("same-ID-choice", "skills", "status", SID)
        assert status["id"] == SID and status["deployed_to"] == ["agent-reach-native-fixture"]
        RECORD["status"] = "passed"
    except BaseException as error:
        RECORD["error"] = repr(error)
        raise
    finally:
        (STAGE / "original-Manager-Hermes-lifecycle.json").write_text(json.dumps(RECORD, indent=2) + "\n")
        reset_session_cwd(cwd_token)
        reset_hermes_home_override(home_token)


if __name__ == "__main__":
    main()
    print("Native same-ID source lifecycle, refusal and baseline rollback passed.")
