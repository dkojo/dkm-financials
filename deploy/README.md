# Deploying DKM Financials

## Layout

```
deploy/
  kind/cluster.yaml            local cluster: localhost:8080 -> Traefik
  kind/traefik-values.yaml     ingress controller settings for kind
  k8s/base/                    api, web, admin, migrate Job, Ingress, NetworkPolicy (same everywhere)
  k8s/overlays/local/          + in-cluster Postgres and Redis, image tags for kind
  k8s/jobs/seed.yaml           dev test users, run by hand
  argocd/dkm-local.yaml        Argo CD Application that syncs overlays/local from main
```

Sync order (Argo CD sync waves): Postgres and Redis (0), then migrations (1), then api/web/admin (2), then the Ingress (3).

## Secrets

Secrets are never committed. Create them in the `dkm` namespace from your `.env`:

- `dkm-db`: `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`
- `dkm-seed`: `SEED_CLIENT_PASSWORD`, `SEED_ADMIN_PASSWORD` (only for the seed Job)

On EKS these will come from AWS Secrets Manager through External Secrets.

## Local URLs

| URL | What |
|---|---|
| http://dkm.localhost:8080 | public site and client portal |
| http://admin.dkm.localhost:8080 | admin workspace |
| https://localhost:8443 | Argo CD UI (after `kubectl -n argocd port-forward svc/argocd-server 8443:443`) |

The API has no external route; only web and admin can reach it.

## Shipping a code change locally

There's no registry for kind, so images are built and loaded by hand:

```bash
scripts/kind-images.sh                               # rebuild and load images
kubectl -n dkm rollout restart deploy/api deploy/web deploy/admin
```

Manifest changes go through Git: commit, push to `main`, and Argo CD applies them.
