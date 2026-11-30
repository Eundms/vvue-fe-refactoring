"""Run the production reminder dispatcher for one fixture in the local VVUE cluster."""
import json
import os
from pathlib import Path
import subprocess
import sys
import uuid

schedule_id, title, occurrence = sys.argv[1:4]
lead = sys.argv[4] if len(sys.argv) > 4 else "1"
if lead not in {"0", "1", "7"}:
    raise ValueError("unsupported reminder lead time")
backend = Path(os.environ.get("VVUE_BACKEND_DIR", Path(__file__).resolve().parents[3] / "vvue-be-refactoring"))
subprocess.run(["./gradlew", "--quiet", "localReminderHarnessJar"], cwd=backend, check=True)
jar = backend / "build" / "harness" / "local-reminder.jar"
kubectl = ["kubectl", "--context", "k3d-vvue", "-n", "vvue"]
name = "vvue-reminder-test-" + uuid.uuid4().hex[:12]


def kube(*args, **kwargs):
    return subprocess.run([*kubectl, *args], text=True, check=True, **kwargs)


deployment = json.loads(kube("get", "deploy/vvue-be", "-o", "json", capture_output=True).stdout)
template = deployment["spec"]["template"]
spec = template["spec"]
container = next(c for c in spec["containers"] if c["name"] == "vvue-be")
for field in ("readinessProbe", "livenessProbe", "startupProbe", "ports", "args"):
    container.pop(field, None)
container["command"] = [
    "java", "-Dspring.profiles.active=local", "-Dloader.path=/test-fixture/reminder.jar",
    "-Dloader.main=vvue.harness.LocalReminderDelivery", "-cp", "/app.jar",
    "org.springframework.boot.loader.launch.PropertiesLauncher",
]
for key, value in [("TEST_SCHEDULE_ID", schedule_id), ("TEST_TITLE", title), ("TEST_OCCURRENCE", occurrence), ("TEST_LEAD_DAYS", lead)]:
    container.setdefault("env", []).append({"name": key, "value": value})
container.setdefault("volumeMounts", []).append({"name": "fixture", "mountPath": "/test-fixture", "readOnly": True})
spec.setdefault("volumes", []).append({"name": "fixture", "configMap": {"name": name}})
spec.update(containers=[container], restartPolicy="Never", activeDeadlineSeconds=90,
            readinessGates=[{"conditionType": "harness.vvue.local/isolated"}])
job = {"apiVersion": "batch/v1", "kind": "Job", "metadata": {"name": name}, "spec": {
    "backoffLimit": 0, "ttlSecondsAfterFinished": 180, "template": {
        "metadata": {"labels": template["metadata"]["labels"]}, "spec": spec}}}

kube("create", "configmap", name, "--from-file=reminder.jar=" + str(jar))
try:
    kube("create", "-f", "-", input=json.dumps(job), capture_output=True)
    kube("wait", "--for=condition=complete", "--timeout=95s", "job/" + name)
finally:
    kube("delete", "job/" + name, "configmap/" + name, "--ignore-not-found")
