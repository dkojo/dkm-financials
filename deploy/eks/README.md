# EKS dev environment

Terraform (`deploy/terraform/eks-dev`) builds the AWS side. Helm installs the cluster add-ons.
Argo CD deploys the app from `deploy/k8s/overlays/eks`. Cost is about $6 a day, so tear it down when you're done.

| Piece | Where |
|---|---|
| VPC (3 AZs, 1 NAT), EKS 1.37, Spot nodes, RDS Postgres 16, ElastiCache Redis, ECR, ACM cert, IAM | Terraform |
| AWS Load Balancer Controller, ExternalDNS, External Secrets, kube-prometheus-stack, Argo CD, Argo Rollouts | Helm, values in this folder |
| App, migrations, secrets mapping, ALB Ingress, api Rollout + AnalysisTemplate, synthetic traffic | Argo CD, `deploy/argocd/dkm-eks.yaml` |

URLs: https://financials.dkmtechconsultancy.com and https://admin.financials.dkmtechconsultancy.com.
Argo CD, Grafana, Prometheus and the Rollouts dashboard are not public: reach them with `kubectl port-forward`.

Argo Rollouts must be installed before Argo CD syncs the app, because the overlay uses the `Rollout` and `AnalysisTemplate` kinds.
The api releases as a canary (25% → 50% → 100%) and aborts on its own when Prometheus sees over 5% 5xx; see the main README.

## One command each way
- `scripts/eks-up.sh` builds everything, in about 35 to 45 minutes. It runs Terraform, kubeconfig, the CI variable,
  the overlay values (committed), the CI image build, the Helm add-ons, secrets, promotion, the Argo CD app, the seed and an HTTPS check.
  It asks once before `terraform apply`. Run it on a clean `main` with `.env` and `~/.ssh/dkm-argocd` present.
- `scripts/eks-down.sh` tears it down in the safe order: the app, then the ALB and DNS records, then `terraform destroy`.
  It also removes the CI variable and the kube context, and lists anything still tagged.

## Image flow
1. A push to `main` makes CI build, scan and push to ECR, tagged with the commit SHA.
   This needs the `AWS_ROLE_ARN` repo variable; without it, CI only builds and scans.
2. Promote: set `newTag` in `overlays/eks/kustomization.yaml` to that SHA and push. Argo CD rolls it out.

## Teardown (order matters)
The ALB and the DNS records are created by controllers, not Terraform. Remove them first, or the VPC can't be deleted.
1. `kubectl delete application dkm-eks -n argocd`. Wait until `kubectl get ingress -A` is empty and the ALB is gone.
   Keep the controllers running until then: they're the ones deleting the ALB and DNS records.
2. `terraform destroy` in `deploy/terraform/eks-dev`. Helm releases disappear with the cluster.
3. `gh variable delete AWS_ROLE_ARN`, so CI stops trying to push.

## Rebuilding
The RDS host and the Redis URL come back the same (AWS builds them from the name and the account), but the RDS
secret ARN is new every time, because RDS names its managed secret randomly. Update `overlays/eks` and promote a fresh image SHA. The seed job needs its IMAGE and CONFIG
filled in (see the comment at the top of `seed-job.yaml`).
