#!/usr/bin/env bash
# Tear the EKS dev environment down in the safe order:
#   1. delete the Argo CD app, so the controllers remove the ALB and the Route 53 records
#      (Terraform didn't create those; left behind, they'd block the VPC deletion)
#   2. terraform destroy   3. switch CI's ECR push off   4. clean up kubeconfig   5. check for leftovers
# Usage (Git Bash, from anywhere in the repo):  scripts/eks-down.sh
set -euo pipefail
export MSYS_NO_PATHCONV=1

CTX=dkm-eks
ZONE_NAME=dkmtechconsultancy.com
ROOT=$(git rev-parse --show-toplevel)
TF="$ROOT/deploy/terraform/eks-dev"
cd "$ROOT"

step() { printf '\n\033[1;36m==> %s\033[0m\n' "$*"; }
die() { printf '\033[1;31mERROR: %s\033[0m\n' "$*" >&2; exit 1; }

# ---------------------------------------------------------------- 1. app, ALB, DNS
step "1/5 Deleting the Argo CD app (removes the Ingress -> ALB and DNS records)"
if kubectl --context "$CTX" get ns argocd >/dev/null 2>&1; then
  kubectl --context "$CTX" -n argocd delete application dkm-eks --ignore-not-found --wait=true --timeout=5m
  kubectl --context "$CTX" -n dkm delete job api-seed --ignore-not-found
else
  echo "  cluster not reachable or Argo CD not installed: skipping"
fi

ZONE_ID=$(aws route53 list-hosted-zones-by-name --dns-name "$ZONE_NAME" --query 'HostedZones[0].Id' --output text)
echo "  waiting for the ALB and the app's DNS records to disappear"
gone=no
for i in $(seq 1 20); do
  alb=$(aws elbv2 describe-load-balancers --names dkm-dev >/dev/null 2>&1 && echo yes || echo no)
  recs=$(aws route53 list-resource-record-sets --hosted-zone-id "$ZONE_ID" \
    --query "ResourceRecordSets[?contains(Name,'financials') && !starts_with(Name,'_')].Name" --output text)
  if [ "$alb" = no ] && [ -z "$recs" ]; then gone=yes; echo "  gone after $((i * 15))s"; break; fi
  sleep 15
done
[ "$gone" = yes ] || die "ALB or DNS records still there after 5 min; check the EC2 > Load Balancers page before destroying"

# ---------------------------------------------------------------- 2. terraform
step "2/5 terraform destroy (~15 min; asks for confirmation)"
terraform -chdir="$TF" init -input=false >/dev/null
terraform -chdir="$TF" destroy

# ---------------------------------------------------------------- 3. CI
step "3/5 GitHub: removing AWS_ROLE_ARN so CI stops trying to push to ECR"
gh variable delete AWS_ROLE_ARN 2>/dev/null || echo "  already removed"

# ---------------------------------------------------------------- 4. kubeconfig
step "4/5 kubeconfig: removing context $CTX"
kubectl config delete-context "$CTX" 2>/dev/null || true
kubectl config get-contexts -o name | grep -qx kind-dkm && kubectl config use-context kind-dkm

# ---------------------------------------------------------------- 5. leftovers
step "5/5 Anything still tagged Project=dkm-financials?"
left=$(aws resourcegroupstaggingapi get-resources --tag-filters Key=Project,Values=dkm-financials \
  --query 'ResourceTagMappingList[].ResourceARN' --output text)
if [ -z "$left" ]; then
  echo "  nothing left. Done."
else
  echo "$left" | tr '\t' '\n' | sed 's/^/  /'
  echo "  (KMS keys show here for 7-30 days while 'pending deletion': that's expected and costs nothing;"
  echo "   the tagging index can also lag a few minutes behind deletions.)"
fi
