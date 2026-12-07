"""Set up the local-only K3s mail harness using images already imported into k3d-vvue."""
import json
import subprocess

KUBECTL = ["docker", "exec", "-i", "k3d-vvue-server-0", "kubectl", "-n", "vvue"]
NAME = "kan65-mail-qa"


def workload_container(deployment):
    data = subprocess.check_output(KUBECTL + ["get", "deploy", deployment, "-o", "json"])
    container = json.loads(data)["spec"]["template"]["spec"]["containers"][0]
    for field in ("volumeMounts", "livenessProbe", "readinessProbe", "startupProbe", "resources"):
        container.pop(field, None)
    return container


def set_env(container, name, value):
    container["env"] = [entry for entry in container["env"] if entry["name"] != name]
    container["env"].append({"name": name, "value": value})


def apply(version, kind, spec):
    manifest = {"apiVersion": version, "kind": kind, "metadata": {"name": NAME, "labels": {"run": NAME}}, "spec": spec}
    subprocess.run(KUBECTL + ["apply", "-f", "-"], input=json.dumps(manifest).encode(), check=True)


def route(rule, port):
    return {"match": rule, "kind": "Rule", "priority": 5000, "services": [{"name": NAME, "port": port}]}


def main():
    api, web, db = map(workload_container, ("vvue-be", "vvue-fe", "mysql"))
    for container, image in ((api, "vvue-kan65-api:verified"), (web, "vvue-kan65-web:verified")):
        container.update(image=image, imagePullPolicy="IfNotPresent")
    set_env(api, "SPRING_DATASOURCE_URL", "jdbc:mysql://127.0.0.1:3306/vvue?allowPublicKeyRetrieval=true&useSSL=false")
    set_env(api, "SPRING_DATA_REDIS_DATABASE", "13")
    set_env(api, "SPRING_REDIS_DATABASE", "13")
    set_env(web, "VVUE_INTERNAL_API", "http://127.0.0.1:8080/back/api")
    set_env(db, "MYSQL_DATABASE", "vvue")
    db["volumeMounts"] = [{"name": "isolated-db", "mountPath": "/var/lib/mysql"}]
    apply("v1", "Pod", {"automountServiceAccountToken": False, "containers": [db, api, web],
                        "volumes": [{"name": "isolated-db", "emptyDir": {}}]})
    apply("v1", "Service", {"selector": {"run": NAME}, "ports": [{"name": "api", "port": 8080}, {"name": "web", "port": 3000}]})
    header = 'Header(`X-VVUE-Mail-QA`,`local`)'
    apply("traefik.io/v1alpha1", "IngressRoute", {"entryPoints": ["web"], "routes": [
        route(header + ' && PathPrefix(`/back/api`)', 8080),
        route(header + ' && !PathPrefix(`/back/api`) && !PathPrefix(`/identity`)', 3000)]})


if __name__ == "__main__":
    main()
