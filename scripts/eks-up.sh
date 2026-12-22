#!/usr/bin/env bash
# Bring the EKS dev environment up from nothing, end to end:
#   Terraform (AWS) -> kubeconfig -> CI access -> overlay values -> images in ECR -> Helm add-ons
#   -> secrets -> Argo CD app -> seed users -> HTTPS check.
# Usage (Git Bash, from anywhere in the repo, on a clean main branch):  scripts/eks-up.sh
# Costs about $6/day once Terraform has applied. Tear down with scripts/eks-down.sh.
set -euo pipefail
export MSYS_NO_PATHCONV=1 # Git Bash: don't rewrite /paths inside arguments

REGION=us-east-1
CTX=dkm-eks
APP_HOST=financials.dkmtechconsultancy.com
ROOT=$(git rev-parse --show-toplevel)
TF="$ROOT/deploy/terraform/eks-dev"
OVERLAY="$ROOT/deploy/k8s/overlays/eks"
cd "$ROOT"

step() { printf '\n\033[1;36m==> %s\033[0m\n' "$*"; }
die() { printf '\033[1;31mERROR: %s\033[0m\n' "$*" >&2; exit 1; }

# ---------------------------------------------------------------- 0. checks
step "0/11 Checking tools, AWS login and Git"
for t in terraform aws kubectl helm gh git curl; do command -v "$t" >/dev/null || die "$t is not installed"; done
aws sts get-caller-identity --query Account --output text >/dev/null || die "AWS CLI is not logged in"
gh auth status >/dev/null 2>&1 || die "GitHub CLI is not logged in (gh auth login)"
[ "$(git branch --show-current)" = main ] || die "switch to main first (the script commits overlay values)"
[ -z "$(git status --porcelain)" ] || die "commit or stash your changes first: the script makes its own commits"
[ -f .env ] || die ".env not found: the seed passwords come from it"
[ -f "$HOME/.ssh/dkm-argocd" ] || die "deploy key ~/.ssh/dkm-argocd not found (Argo CD needs it to read the repo)"
git pull --ff-only

# ---------------------------------------------------------------- 1. terraform
step "1/11 Terraform: VPC, EKS, RDS, ElastiCache, ECR, certificate, IAM (~20 min)"
MYIP=$(curl -s https://checkip.amazonaws.com)
echo "admin_cidrs = [\"$MYIP/32\"]" > "$TF/terraform.tfvars" # only this IP may reach the Kubernetes API
terraform -chdir="$TF" init -input=false >/dev/null
terraform -chdir="$TF" plan -input=false -out tfplan
read -r -p "Apply this plan? Hourly cost starts now. [y/N] " ok
[ "$ok" = y ] || die "stopped before apply"
terraform -chdir="$TF" apply -input=false tfplan

out() { terraform -chdir="$TF" output -raw "$1"; }
CLUSTER=$(out cluster_name)
VPC_ID=$(out vpc_id)
ROLE_ARN=$(out github_role_arn)
PG_HOST=$(out postgres_host)
PG_SECRET=$(out postgres_secret_arn)
REDIS_URL=$(out redis_url)
REGISTRY=$(out ecr_registry)

# ---------------------------------------------------------------- 2. kubeconfig
step "2/11 kubeconfig: context $CTX"
aws eks update-kubeconfig --region "$REGION" --name "$CLUSTER" --alias "$CTX" >/dev/null
kubectl --context "$CTX" wait --for=condition=Ready nodes --all --timeout=5m

# ---------------------------------------------------------------- 3. CI access
step "3/11 GitHub: let CI push images to ECR (OIDC role, no keys)"
gh variable set AWS_ROLE_ARN --body "$ROLE_ARN"

# ---------------------------------------------------------------- 4. overlay values
step "4/11 Overlay: new RDS host, Redis URL and secret ARN -> commit, CI builds images"
sed -i -E \
  -e "s|POSTGRES_HOST=[^ ]+|POSTGRES_HOST=$PG_HOST|" \
  -e "s|REDIS_URL=[^ ]+|REDIS_URL=$REDIS_URL|" \
  "$OVERLAY/kustomization.yaml"
sed -i -E "s|key: arn:aws:secretsmanager:[^,]+|key: $PG_SECRET|" "$OVERLAY/external-secrets.yaml"
git add "$OVERLAY"
# --allow-empty: even if nothing changed, this push is what makes CI rebuild the images into the new ECR
git commit -q --allow-empty -m "EKS dev: data endpoints from terraform output"
git push -q
BUILD_SHA=$(git rev-parse HEAD)
echo "CI is building $BUILD_SHA; installing add-ons meanwhile"

# ---------------------------------------------------------------- 5. add-ons
step "5/11 Helm add-ons: LB controller, ExternalDNS, External Secrets, monitoring, Argo CD, Argo Rollouts"
helm repo update >/dev/null
H="helm upgrade --install --kube-context $CTX --wait --timeout 10m"
$H aws-load-balancer-controller eks/aws-load-balancer-controller -n kube-system --version 3.8.0 \
  -f deploy/eks/lb-controller-values.yaml --set vpcId="$VPC_ID"
$H external-dns external-dns/external-dns -n external-dns --create-namespace --version 1.24.0 \
  -f deploy/eks/external-dns-values.yaml
$H external-secrets external-secrets/external-secrets -n external-secrets --create-namespace --version 3.0.0 \
  -f deploy/eks/external-secrets-values.yaml
$H monitoring prometheus-community/kube-prometheus-stack -n monitoring --create-namespace --version 96.9.1 \
  -f deploy/eks/monitoring-values.yaml
$H argocd argo/argo-cd -n argocd --create-namespace --version 10.20.12
$H argo-rollouts argo/argo-rollouts -n argo-rollouts --create-namespace --version 2.44.2 \
  -f deploy/eks/rollouts-values.yaml # canary releases for the api (the overlay has a Rollout)

# ---------------------------------------------------------------- 6. secrets
step "6/11 Secrets: seed passwords -> Secrets Manager, deploy key -> Argo CD"
( set -a; . ./.env
  aws secretsmanager put-secret-value --secret-id "$(out seed_secret_name)" --query Name --output text \
    --secret-string "{\"SEED_CLIENT_PASSWORD\":\"$SEED_CLIENT_PASSWORD\",\"SEED_ADMIN_PASSWORD\":\"$SEED_ADMIN_PASSWORD\"}" )
kubectl --context "$CTX" -n argocd create secret generic repo-dkm --dry-run=client -o yaml \
  --from-literal=type=git --from-literal=url=git@github.com:dkojo/dkm-financials.git \
  --from-file=sshPrivateKey="$(cygpath -m "$HOME/.ssh/dkm-argocd")" | kubectl --context "$CTX" apply -f -
kubectl --context "$CTX" -n argocd label secret repo-dkm argocd.argoproj.io/secret-type=repository --overwrite

# ---------------------------------------------------------------- 7. images
step "7/11 Waiting for CI to push $BUILD_SHA to ECR"
RUN_ID=""
for _ in $(seq 1 30); do
  RUN_ID=$(gh run list --commit "$BUILD_SHA" --workflow CI --json databaseId -q '.[0].databaseId' 2>/dev/null || true)
  [ -n "$RUN_ID" ] && break; sleep 10
done
[ -n "$RUN_ID" ] || die "no CI run found for $BUILD_SHA"
gh run watch "$RUN_ID" --exit-status >/dev/null || die "CI run $RUN_ID failed: gh run view $RUN_ID --log-failed"
for r in api web admin; do
  aws ecr describe-images --repository-name "dkm-financials/$r" --image-ids imageTag="$BUILD_SHA" >/dev/null \
    || die "image dkm-financials/$r:$BUILD_SHA is not in ECR"
done

# ---------------------------------------------------------------- 8. promote
step "8/11 Promote: overlay newTag = $BUILD_SHA"
sed -i -E "s|newTag: .*|newTag: $BUILD_SHA|" "$OVERLAY/kustomization.yaml"
git add "$OVERLAY"
git commit -q -m "Promote ${BUILD_SHA:0:7} to EKS dev [skip ci]" # images for this SHA already exist
git push -q

# ---------------------------------------------------------------- 9. deploy
step "9/11 Argo CD: create the app and wait for Synced + Healthy"
kubectl --context "$CTX" apply -f deploy/argocd/dkm-eks.yaml
for _ in $(seq 1 60); do
  s=$(kubectl --context "$CTX" -n argocd get application dkm-eks \
      -o jsonpath='{.status.sync.status}/{.status.health.status}' 2>/dev/null || true)
  echo "  $s"; [ "$s" = "Synced/Healthy" ] && break; sleep 10
done
[ "$s" = "Synced/Healthy" ] || die "app not healthy after 10 min: kubectl -n dkm get pods"

# ---------------------------------------------------------------- 10. seed
step "10/11 Seed: test users Morgan and Jordan into the new (empty) database"
K="kubectl --context $CTX -n dkm"
IMG=$($K get deploy api -o jsonpath='{.spec.template.spec.containers[0].image}')
CM=$($K get deploy api -o jsonpath='{.spec.template.spec.containers[0].envFrom[0].configMapRef.name}')
$K delete job api-seed --ignore-not-found
sed -e "s|IMAGE|$IMG|" -e "s|CONFIG|$CM|" deploy/eks/seed-job.yaml | kubectl --context "$CTX" apply -f -
$K wait --for=condition=complete job/api-seed --timeout=3m

# ---------------------------------------------------------------- 11. check
step "11/11 Waiting for DNS + HTTPS (ALB and Route 53 records can take a few minutes)"
for host in "$APP_HOST" "admin.$APP_HOST"; do
  for _ in $(seq 1 40); do
    code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 "https://$host/" || true)
    [ "$code" = 200 ] || [ "$code" = 307 ] && break; sleep 15
  done
  echo "  https://$host -> $code"
done

cat <<EOF

DKM Financials is up on EKS.
  Site:     https://$APP_HOST          (client: morgan.taylor@example.com)
  Admin:    https://admin.$APP_HOST    (admin@example.com)
  Argo CD:  kubectl -n argocd port-forward svc/argocd-server 8443:443   -> https://localhost:8443
            password: kubectl -n argocd get secret argocd-initial-admin-secret -o jsonpath='{.data.password}' | base64 -d
  Grafana:  kubectl -n monitoring port-forward svc/monitoring-grafana 3000:80 -> http://localhost:3000
            password: kubectl -n monitoring get secret monitoring-grafana -o jsonpath='{.data.admin-password}' | base64 -d
  Images:   $REGISTRY/dkm-financials/*:$BUILD_SHA
Tear down: scripts/eks-down.sh
EOF
