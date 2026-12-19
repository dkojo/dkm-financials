# EKS dev environment

Terraform (`deploy/terraform/eks-dev`) builds the AWS side. Helm installs the cluster add-ons.
Argo CD deploys the app from `deploy/k8s/overlays/eks`. Cost is about $6 a day, so tear it down when you're done.

| Piece | Where |
|---|---|
| VPC (3 AZs, 1 NAT), EKS 1.37, Spot nodes, RDS Postgres 16, ElastiCache Redis, ECR, ACM cert, IAM | Terraform |
| AWS Load Balancer Controller, ExternalDNS, External Secrets, kube-prometheus-stack, Argo CD | Helm, values in this folder |
| App, migrations, secrets mapping, ALB Ingress | Argo CD, `deploy/argocd/dkm-eks.yaml` |

URLs: https://financials.dkmtechconsultancy.com and https://admin.financials.dkmtechconsultancy.com.
Argo CD and Grafana are not public: reach them with `kubectl port-forward`.

## Image flow
1. A push to `main` makes CI build, scan and push to ECR, tagged with the commit SHA.
   This needs the `AWS_ROLE_ARN` repo variable; without it, CI only builds and scans.
2. Promote: set `newTag` in `overlays/eks/kustomization.yaml` to that SHA and push. Argo CD rolls it out.

## Teardown (order matters)
The ALB and the DNS records are created by controllers, not Terraform. Remove them first, or the VPC can't be deleted.
1. `kubectl delete application dkm-eks -n argocd`. Wait until `kubectl get ingress -A` is empty and the ALB is gone.
2. `helm uninstall external-dns -n external-dns`, then the other releases.
3. `terraform destroy` in `deploy/terraform/eks-dev`.
4. `gh variable delete AWS_ROLE_ARN`, so CI stops trying to push.
