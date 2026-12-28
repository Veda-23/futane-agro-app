# Container Image Signing with Cosign (Keyless OIDC)

> Currently `.github/workflows/deploy.yml` builds images with `push: false` and EC2 builds directly from Git.
> Enable keyless **Sigstore Cosign** signing as soon as images are pushed to a registry (GHCR / AWS ECR / OCIR).

## 1. GitHub Actions Signing Step (Add to `docker-build` job)
Add permissions to the job:
```yaml
permissions:
  contents: read
  packages: write
  id-token: write # Required for keyless Sigstore OIDC signing
```

Install Cosign and sign the pushed image digest (not mutable tag):
```yaml
- name: Install Cosign
  uses: sigstore/cosign-installer@v3

- name: Sign pushed backend image
  env:
    IMAGE_REF: ghcr.io/veda-23/futane-agro-backend@${{ steps.build.outputs.digest }}
  run: cosign sign --yes "$IMAGE_REF"
```

## 2. Verify Signature Before Deploying on EC2 / Prod
```bash
cosign verify \
  --certificate-identity-regexp="https://github.com/Veda-23/futane-agro-app/.*" \
  --certificate-oidc-issuer="https://token.actions.githubusercontent.com" \
  "ghcr.io/veda-23/futane-agro-backend:<tag-or-digest>"
```

## Local Dev
Local Docker builds on your Windows laptop and EC2 continue working without Cosign installed.
