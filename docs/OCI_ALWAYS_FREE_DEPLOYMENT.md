# Futane Agro ERP — Oracle Cloud (OCI) Always Free Deployment Guide

> **Resource Cap (Verified Always Free):** `VM.Standard.A1.Flex` (Ampere ARM64), max **2 OCPUs**, **12 GB RAM**, **200 GB** total boot + block storage (minimum 47 GB boot volume), **10 TB/month** outbound data. Never upgrade to Pay-As-You-Go or exceed these limits unless explicitly desired.

---

## Phase 4 — Manual Oracle Cloud Instance Setup

1. **Create an Oracle Cloud Account & Choose Home Region:**
   - Sign up at `cloud.oracle.com`.
   - Select your **Home Region** carefully (nearest to your users, e.g., `ap-mumbai-1` or `ap-hyderabad-1`). **Home Region cannot be changed after signup.**
2. **Navigate to Compute → Instances → Create Instance:**
   - **Name:** `futane-erp-prod`
   - **Image:** Canonical **Ubuntu 22.04** (aarch64 / ARM64)
   - **Shape:** `VM.Standard.A1.Flex` → **2 OCPUs**, **12 GB RAM**
   - **Networking:** Create or select VCN + public subnet; assign a **Public IPv4 address** (or attach later if required).
   - **SSH Keys:** Upload or paste your **public** key (`id_ed25519.pub` / `id_rsa.pub`). *Never share or upload your private SSH key.*
   - **Boot Volume:** Default ~`47–50 GB` (well within the `200 GB` Always Free limit).
3. **Configure VCN Security List Ingress Rules:**
   - Allow TCP `22` (SSH — restrict to your admin IP if possible)
   - Allow TCP `80` (HTTP — needed for Let's Encrypt ACME & HTTP→HTTPS redirect)
   - Allow TCP `443` (HTTPS)
   - **Do NOT open** `5432` (PostgreSQL), `8080` (Backend), or `8082` (Actuator).
4. **Connect via SSH:**
   ```bash
   ssh -i ~/.ssh/id_ed25519 ubuntu@<PUBLIC_IP>
   ```
5. **Open Ubuntu Host Firewall (`iptables` gotcha on OCI Ubuntu):**
   Oracle Ubuntu images block ports `80`/`443` in host `iptables` even when VCN Security Lists allow them:
   ```bash
   sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
   sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
   sudo netfilter-persistent save
   ```

---

## Phase 5 — Handling `Out of host capacity` (Safe OCI CLI Retry)

If the Console reports `Out of host capacity for shape VM.Standard.A1.Flex`, your account is fine — the Availability Domain is temporarily full.

1. **Install Official OCI CLI** (on your local machine or a micro `VM.Standard.E2.1.Micro` jump box):
   ```bash
   bash -c "$(curl -L https://raw.githubusercontent.com/oracle/oci-cli/master/scripts/install/install.sh)"
   oci setup config
   ```
   Upload the generated public API key (`~/.oci/oci_api_key_public.pem`) in **OCI Console → Profile → My Profile → API Keys**.
2. **Discover Your OCIDs (in your Home Region):**
   ```bash
   oci iam availability-domain list --query "data[].name"
   oci compute image list --compartment-id <TENANCY_OCID> --operating-system "Canonical Ubuntu" --operating-system-version "22.04" --shape "VM.Standard.A1.Flex" --query "data[0].id"
   ```
3. **Safe Retry Script (`~/oci-retry.sh`):**
   - Uses `flock -n 9` to prevent overlapping runs, `--no-retry` so rate limits are respected, stops immediately on `LimitExceeded` or once a VM named `futane-erp-prod` exists, and sleeps `300s` on `429 TooManyRequests`.
   ```bash
   #!/usr/bin/env bash
   set -euo pipefail
   LOCK="/tmp/oci-a1-retry.lock"
   DONE="$HOME/.oci-a1-done"
   [ -f "$DONE" ] && exit 0
   exec 9>"$LOCK"
   flock -n 9 || exit 0

   COMPARTMENT_ID="<YOUR_TENANCY_OR_COMPARTMENT_OCID>"
   SUBNET_ID="<YOUR_PUBLIC_SUBNET_OCID>"
   IMAGE_ID="<YOUR_UBUNTU_22_04_ARM64_IMAGE_OCID>"
   AD_NAME="<YOUR_AD_NAME>"
   SSH_PUB_KEY="$HOME/.ssh/id_ed25519.pub"

   # Abort if VM already exists
   EXISTING=$(oci compute instance list --compartment-id "$COMPARTMENT_ID" --display-name "futane-erp-prod" --lifecycle-state RUNNING --query "length(data)" --raw-output)
   if [ "${EXISTING:-0}" -gt 0 ]; then
     touch "$DONE"
     exit 0
   fi

   OUT=$(oci compute instance launch \
     --no-retry \
     --availability-domain "$AD_NAME" \
     --compartment-id "$COMPARTMENT_ID" \
     --shape "VM.Standard.A1.Flex" \
     --shape-config '{"ocpus":2,"memoryInGBs":12}' \
     --image-id "$IMAGE_ID" \
     --subnet-id "$SUBNET_ID" \
     --assign-public-ip true \
     --display-name "futane-erp-prod" \
     --ssh-authorized-keys-file "$SSH_PUB_KEY" 2>&1) || {
       echo "$OUT"
       if echo "$OUT" | grep -q "LimitExceeded"; then
         touch "$DONE"
       elif echo "$OUT" | grep -q "TooManyRequests"; then
         sleep 300
       fi
       exit 0
     }

   echo "Instance launched!"
   touch "$DONE"
   ```
   Schedule via `crontab -e`:
   ```cron
   * * * * * $HOME/oci-retry.sh >> $HOME/oci-retry.log 2>&1
   ```

---

## Deploying Futane Agro ERP on the OCI VM

1. **Install Docker & Docker Compose Plugin on Ubuntu 22.04 ARM64:**
   ```bash
   curl -fsSL https://get.docker.com | sudo sh
   sudo usermod -aG docker $USER
   newgrp docker
   ```
2. **Clone Repo & Configure `.env`:**
   ```bash
   cp .env.example .env
   # Fill DB_PASSWORD, JWT_SECRET, APP_ENCRYPTION_KEY, CORS_ALLOWED_ORIGINS, APP_DOMAIN
   ```
3. **Start Stack (HTTP Bootstrap Mode):**
   ```bash
   chmod +x scripts/deploy/oci-deploy.sh scripts/deploy/oci-backup.sh
   ./scripts/deploy/oci-deploy.sh
   ```
4. **Issue Let's Encrypt TLS Certificate & Enable HTTPS:**
   ```bash
   sudo apt-get update && sudo apt-get install -y certbot
   sudo certbot certonly --webroot -w ./certbot/www -d <APP_DOMAIN> --email <ADMIN_EMAIL> --agree-tos --non-interactive
   docker compose -f docker-compose.prod.yml restart gateway
   ```
   On restart, `gateway/docker-entrypoint.sh` detects `/etc/letsencrypt/live/<APP_DOMAIN>/fullchain.pem` and automatically switches Nginx to TLS 1.2/1.3 + HTTP→HTTPS redirect.
5. **Schedule Nightly PostgreSQL Backups (`crontab -e`):**
   ```cron
   0 2 * * * /home/ubuntu/futane-agro-app/scripts/deploy/oci-backup.sh >> /home/ubuntu/oci-backup.log 2>&1
   ```
