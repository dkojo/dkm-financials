#!/usr/bin/env bash
# Build the three images for the local kind cluster and load them into it.
# Browser-facing links are baked in at build time, so these use the kind hostnames.
set -euo pipefail
WEB_URL=http://dkm.localhost:8080
ADMIN_URL=http://admin.dkm.localhost:8080
TAG=k8s-local

docker build -f docker/api.Dockerfile -t dkm-financials/api:$TAG .
for app in web admin; do
  docker build -f docker/next.Dockerfile --build-arg APP=$app \
    --build-arg NEXT_PUBLIC_WEB_URL=$WEB_URL --build-arg NEXT_PUBLIC_ADMIN_URL=$ADMIN_URL \
    -t dkm-financials/$app:$TAG .
done
kind load docker-image --name dkm dkm-financials/api:$TAG dkm-financials/web:$TAG dkm-financials/admin:$TAG
echo "Images loaded into kind cluster 'dkm'."
