# DKM Financials: from EC2 + Docker Compose to Amazon EKS

DKM Financials is a financial services platform: a public website, a client portal for policies and payments,
an admin workspace for staff, and the API behind them. It used to run with **docker-compose on single EC2 hosts**.
It now runs on **Amazon EKS across three Availability Zones**, built entirely from this repository with **Terraform**,
delivered by **GitHub Actions** and **Argo CD**, with managed data on **RDS PostgreSQL** and **ElastiCache Redis**.
API releases go out as **Argo Rollouts canaries**, checked against Prometheus and rolled back automatically if they fail.

[Live pipeline →](https://danielkojomegbenu.com/projects/dkm-financials)

| | |
|---|---|
| **Site** | https://financials.dkmtechconsultancy.com |
| **Admin** | https://admin.financials.dkmtechconsultancy.com |
| **Platform** | EKS 1.37 · Spot nodes · 3 AZs · us-east-1 |
| **Delivery** | GitHub Actions → ECR (OIDC) → Git promotion → Argo CD |
| **Releases** | Argo Rollouts canary for the API: 25% → 50% → 100%, gated on a Prometheus 5xx check, automatic abort |
| **Rebuild / teardown** | `scripts/eks-up.sh` · `scripts/eks-down.sh` |

## Why it moved

The business was growing, and the EC2 setup had reached its limits:

| Problem on EC2 + Compose | Impact |
|---|---|
| Every service on one host | One failed instance took the website, portal and admin down together |
| Deploys by SSH and `docker compose up` | Manual, unreviewed and hard to roll back |
| Passwords in `.env` files on each server | Secrets on disk, copied between machines |
| Database and Redis as containers on the host | Data tied to a single disk; backups and patching by hand |
| Scaling meant a bigger instance | Paying for peak capacity all the time |

The target had five goals: **security, high availability, scalability, resilience and cost**.

| Goal | How the platform meets it |
|---|---|
| Security | Private subnets, data with no internet route, GitHub OIDC instead of stored keys, Secrets Manager + External Secrets, per-controller IAM through EKS Pod Identity, Trivy gate, non-root read-only pods, NetworkPolicies, TLS everywhere (ALB, RDS, Redis) |
| High availability | ALB and EKS nodes across 3 AZs, several replicas per service, managed control plane |
| Scalability | Stateless app tier scaled by replicas, node group scales 2 → 3, metrics-server in place for the Horizontal Pod Autoscaler |
| Resilience | Canary releases that abort on their own when the error rate rises, health probes, Argo CD self-heal and `git revert` rollback, RDS automated backups, sessions in Redis so pods can restart freely |
| Cost | Spot capacity across 4 instance types, one NAT gateway in dev, ECR lifecycle rules, the whole environment rebuilt or removed with one command |

## Architecture

```mermaid
flowchart TB
  users([Clients and staff]) --> r53[Route 53<br/>records managed by ExternalDNS]
  r53 --> alb

  subgraph vpc[AWS VPC · 3 Availability Zones]
    subgraph public[Public subnets]
      alb[Application Load Balancer<br/>ACM certificate · TLS 1.3]
      nat[NAT gateway]
    end
    subgraph app[App subnets · Amazon EKS]
      web[web · Next.js<br/>site + client portal]
      admin[admin · Next.js]
      api[api · Fastify<br/>private: NetworkPolicy]
      argocd[Argo CD]
      rollouts[Argo Rollouts<br/>canary + analysis]
      addons[LB Controller · ExternalDNS<br/>External Secrets]
      mon[Prometheus + Grafana]
    end
    subgraph data[Data subnets · no internet route]
      rds[(RDS PostgreSQL 16<br/>encrypted · TLS)]
      redis[(ElastiCache Redis<br/>sessions · TLS)]
    end
  end

  alb --> web & admin
  web & admin --> api
  api --> rds & redis
  sm[Secrets Manager + KMS] -. External Secrets .-> api
  mon -. scrapes :9464 .-> api
  argocd -- syncs Git --> rollouts
  rollouts -- shifts pods --> api
  rollouts -. asks: 5xx under 5%? .-> mon
```

| Layer | What runs there |
|---|---|
| Edge | Route 53 with records created by ExternalDNS, an internet-facing ALB with an ACM certificate (HTTP → HTTPS redirect, TLS 1.3 policy) |
| Public subnets | The ALB and one NAT gateway for outbound traffic |
| App subnets | EKS managed node group on Spot (`t3.large`, `t3a.large`, `m5.large`, `m5a.large`); web ×2, admin ×2, api ×4 (an Argo Rollout); platform add-ons |
| Data subnets | RDS PostgreSQL 16 and ElastiCache Redis 7.1, reachable only from the EKS node security group |
| Secrets | Secrets Manager, KMS-encrypted. RDS generates and stores its own master password |

## Delivery pipeline

```mermaid
flowchart LR
  dev[feature branch] --> pr[Pull request]
  pr --> ci[Lint · type-check · build]
  ci --> it[Migrate twice + smoke test<br/>Postgres 16 · Redis 7]
  it --> img[Build 3 images<br/>non-root check]
  img --> trivy{Trivy<br/>CRITICAL?}
  trivy -- yes --> stop[Stop: nothing pushed]
  trivy -- no --> ecr[Push to ECR via OIDC<br/>tag = commit SHA]
  ecr --> promote[Promote: newTag in Git]
  promote --> argo[Argo CD sync]
  argo --> w0[wave 0 · secrets] --> w1[wave 1 · migrate] --> w2[wave 2 · apps] --> w3[wave 3 · ingress]
  w2 --> canary{api canary<br/>25% → 50% → 100%<br/>5xx under 5%?}
  canary -- yes --> stable[New stable]
  canary -- no --> abort[Abort: canary scaled away,<br/>users stay on stable]
```

| When | What happens |
|---|---|
| Pull request | Lint, type-check and build all three apps; run migrations on an empty Postgres (twice, to prove they're idempotent), seed and smoke-test sign-in, roles and lockout; build the images, check they run as non-root, and scan them with Trivy |
| Push to `main` | The same checks. Images that pass are pushed to ECR with short-lived OIDC credentials, tagged with the commit SHA |
| Promote | A commit sets `newTag` in `deploy/k8s/overlays/eks` to a SHA that passed CI |
| Deploy | Argo CD syncs in waves: External Secrets → migration job → apps → Ingress (ALB) |
| Canary (api) | Argo Rollouts moves 25% → 50% → 100% of api pods to the new version, with a 90-second pause at each step, while Prometheus measures the canary's 5xx rate |
| Automatic abort | Two failed measurements abort the release: the canary is scaled away and stable keeps serving |
| Roll back | `git revert` the change; Argo CD makes the cluster match Git again |

Every GitHub Action is pinned to a full commit SHA, the workflow token is read-only, and Dependabot keeps dependencies current.
The CI role trusts only `main` of this repository, using GitHub's immutable subject (owner and repository IDs), and can only push to the three ECR repositories.

## Canary releases and automatic rollback

The API is an **Argo Rollout**, not a plain Deployment (`deploy/k8s/overlays/eks/rollout-api.yaml`). A Deployment's rolling update only checks that pods are *Ready*. A release that starts fine but returns errors would still reach 100%. The Rollout releases in steps and asks Prometheus before each one.

| Piece | What it does |
|---|---|
| `Rollout api` (`workloadRef` to the `api` Deployment) | Reuses the Deployment's pod template, so image tags, the hashed ConfigMap and env vars still come from Kustomize; scales the Deployment to 0 once it takes over |
| Canary steps | `setWeight 25` → pause 90s → `setWeight 50` → pause 90s → 100%. With no traffic router, the split follows the pod count through the `api` Service |
| `AnalysisTemplate api-error-rate` | Background analysis: every 30s, the canary's share of 5xx responses, selected by its pod-template hash. Passes under 5%; a second failure aborts |
| `api-traffic` | Synthetic load of about 5 requests a second, so there's always something to measure |
| `FAULT_ERROR_RATE` | A switch in the API (`apps/api/src/fault.ts`), off by default: makes that share of requests return 500 while the probes stay green. It's how a bad release is simulated |
| Argo CD `retry.limit: 1` | An aborted Rollout is never Healthy; without a limit, the sync of the bad commit kept retrying and blocked the revert behind it |

### Tested on EKS (22 December 2026)

| Test | Result |
|---|---|
| Replicas 3 → 4 in Git | Argo CD scaled the Rollout; no canary, because the pod template didn't change |
| Good release (new image `370a6f3`) | 25% → 50% → 100% in about 3.5 minutes; AnalysisRun `Successful`; the old ReplicaSet kept at 0 for an instant rollback |
| Bad release (`FAULT_ERROR_RATE=0.5`) | The canary's measured error rate was **1.0, then 0.516** against a 5% limit. Aborted automatically about **1 minute** after the canary started; stable stayed at 4/4 throughout |
| `git revert` after the abort | With the retry limit, Argo CD gave up on the bad sync and deployed the revert by itself: Synced/Healthy, no new canary (the template matched stable) |

To run the demo again: set `FAULT_ERROR_RATE` to `"0.5"` in `deploy/k8s/overlays/eks/kustomization.yaml`, push, and watch `kubectl -n dkm get analysisrun -w`. Revert **after** the abort: Argo CD syncs the latest commit, so a revert pushed within its 3-minute poll means the bad commit is never deployed.

## Security controls

| Control | Where |
|---|---|
| No stored cloud credentials | GitHub OIDC → `dkm-dev-github-ecr-push` (`deploy/terraform/eks-dev/access.tf`) |
| Secrets never in Git or on disk | Secrets Manager → External Secrets (`deploy/k8s/overlays/eks/external-secrets.yaml`) |
| Least-privilege AWS access in the cluster | One Pod Identity role each for the LB controller, ExternalDNS and External Secrets; app pods get none |
| Private API | NetworkPolicy: only web and admin reach port 4000; only the monitoring namespace reaches 9464 |
| Hardened pods | Non-root, read-only root filesystem, all capabilities dropped, seccomp `RuntimeDefault`, no service account token |
| Encrypted in transit | TLS 1.3 at the ALB, TLS to RDS verified against the RDS CA bundle, TLS to Redis |
| Encrypted at rest | RDS storage, ElastiCache, EKS secrets (KMS), Secrets Manager |
| Supply chain | Trivy gate, immutable ECR tags, scan on push |
| Account protection | Argon2 password hashes, Redis-backed sessions, 5 failed sign-ins lock an account for 15 minutes, role checks on every admin route |
| Kubernetes API | Public endpoint limited to the operator's IP; nodes use the private endpoint |

## Operations

### Bring the environment up or down
```bash
scripts/eks-up.sh     # Terraform, kubeconfig, CI access, overlay values, images, add-ons, secrets, promote, deploy, seed, HTTPS check
scripts/eks-down.sh   # app first (ALB + DNS removed by their controllers), then terraform destroy, then cleanup
```
`eks-up.sh` asks once before `terraform apply`, then runs unattended (about 40 minutes). It needs a clean `main`, `.env` and the Argo CD deploy key.
Each step is also a phase you can run by hand, and the 22 December rebuild was done that way: checks → Terraform → kubeconfig → CI access → overlay values → Helm add-ons → secrets → images in ECR → promote → Argo CD app → seed → HTTPS check.

### Day-to-day
| Task | Command |
|---|---|
| Release status | `kubectl -n argocd get application dkm-eks` |
| Pods and endpoints | `kubectl -n dkm get pods,ingress,externalsecret` |
| Argo CD UI | `kubectl -n argocd port-forward svc/argocd-server 8443:443` → https://localhost:8443 |
| Grafana | `kubectl -n monitoring port-forward svc/monitoring-grafana 3000:80` → http://localhost:3000 |
| Prometheus | `kubectl -n monitoring port-forward svc/monitoring-kube-prometheus-prometheus 9090:9090` → http://localhost:9090 |
| Alertmanager | `kubectl -n monitoring port-forward svc/monitoring-kube-prometheus-alertmanager 9093:9093` → http://localhost:9093 |
| Rollouts dashboard | `kubectl -n argo-rollouts port-forward svc/argo-rollouts-dashboard 3100:3100` → http://localhost:3100/rollouts/dkm |
| Canary status | `kubectl -n dkm get rollout api` and `kubectl -n dkm get analysisrun` |
| Roll back a release | `git revert <commit> && git push` (an unhealthy canary has already been aborted automatically) |
| Unlock a client account | `kubectl -n dkm run redis-cli --rm -i --restart=Never --image=redis:7-alpine -- redis-cli --tls -h <redis host> DEL login-fail:<email>` |

Argo CD, Grafana, Prometheus, Alertmanager and the Rollouts dashboard are never exposed to the internet.

### Observability
The API exposes Prometheus metrics on a separate port (9464). The **DKM Financials / API** dashboard (`deploy/k8s/base/dashboards/dkm-api.json`) is deployed by Argo CD like any other resource, and shows:
- the golden signals: requests per second, 5xx rate, p50/p95/p99 latency and pods up
- sign-in attempts by portal and outcome (success, invalid, locked)
- memory, event-loop lag and Postgres pool use

## Incidents and fixes

| What happened | Cause | Fix |
|---|---|---|
| CI couldn't assume the AWS role | GitHub now issues OIDC tokens with an immutable subject (`owner@id/repo@id`) | Trust policy pinned to the immutable subject. It's also safer: a re-created repository with the same name can't take over the role |
| Site had no DNS records | ExternalDNS `domainFilters` selects hosted zones, and a subdomain matched none | Filter on the zone; TXT ownership records keep the zone's existing website and mail records untouched |
| Seed job stuck in `CreateContainerConfigError` | Kustomize appends a content hash to generated ConfigMap names | The job reads the real name from the running Deployment |
| Dashboard showed "No data" for errors | No 5xx series exists until the first 5xx | `or vector(0)`, so a healthy zero shows as 0% |
| Argo CD couldn't read the deploy key | With `MSYS_NO_PATHCONV=1`, Git Bash passed `/c/Users/...` unchanged to `kubectl.exe`, a Windows program | `cygpath -m` turns it into `C:/Users/...` (`scripts/eks-up.sh`) |
| The revert didn't deploy after a canary aborted | The api Rollout is in sync wave 2; Argo CD waits for it to be Healthy, an aborted Rollout never is, and the sync of the bad commit retried endlessly, queuing the revert behind it | Terminated the stuck sync, then set `retry.limit: 1` in `deploy/argocd/dkm-eks.yaml`; retested: the revert deploys by itself |
| A bad-release test never ran | The revert was pushed 59 seconds after the bad commit; Argo CD polls every 3 minutes and syncs only the latest commit | Not a bug: GitOps converges on the latest state. Refresh straight away, and revert only after the abort |

## Repository

| Path | What it is |
|---|---|
| `apps/web` | Next.js 16: public site and client portal |
| `apps/admin` | Next.js 16: admin workspace |
| `apps/api` | Fastify 5 API, migrations, Prometheus metrics, OpenAPI at `/docs` (non-production) |
| `packages/ui` | Shared design system |
| `docker/` | Multi-stage, non-root Dockerfiles |
| `docker-compose.yml` | The whole stack on one machine, for local development |
| `deploy/terraform/eks-dev/` | VPC, EKS, RDS, ElastiCache, ECR, ACM, IAM |
| `deploy/k8s/base/` | api, web, admin, migration job, Ingress, NetworkPolicy, ServiceMonitor, dashboard |
| `deploy/k8s/overlays/eks/` | EKS values: RDS, Redis, External Secrets, ALB Ingress, image tags, the api Rollout + analysis, synthetic traffic |
| `deploy/k8s/overlays/local/` | Local Kubernetes with in-cluster Postgres and Redis |
| `deploy/eks/` | Helm values for the cluster add-ons (including Argo Rollouts), the seed job, the runbook |
| `deploy/argocd/` | Argo CD Applications |
| `scripts/` | `eks-up.sh`, `eks-down.sh`, `smoke-test.sh`, `kind-images.sh` |
| `.github/workflows/ci.yml` | The pipeline |

## Local development
```bash
pnpm install
docker compose --profile app up -d --build   # site :3000, admin :3001, API :4000 (Swagger at /docs)
```
Secrets come from `.env` (see `.env.example`), which is never committed.

## Cost

About **$6 a day** while the EKS environment is running: the EKS control plane ($0.10 an hour), two Spot nodes, one NAT gateway, the ALB,
a `db.t4g.micro` RDS instance and a `cache.t4g.micro` Redis node. Nothing is left running after `scripts/eks-down.sh`.

## Production hardening

The `eks-dev` stack uses production patterns at dev sizes. Promoting it to production changes values, not design:
- Aurora PostgreSQL Multi-AZ instead of single-AZ RDS, and Redis with a replica and automatic failover
- a NAT gateway per AZ, and on-demand capacity alongside Spot
- AWS WAF on the ALB, Karpenter for node provisioning, and HorizontalPodAutoscalers on web and api
- Terraform state in S3 with locking, with plan on pull request and apply from CI after approval
- image signing with Cosign, verified at admission, and promotion to `overlays/prod` by reviewed pull request
- a warm standby region behind Route 53 failover
