# Runbook: Ransomware / Security Compromise Response
1. **Isolate immediately:** Disconnect LAN/Wi-Fi on the affected server (do NOT wipe yet; preserve logs if safe).
2. **Verify clean offline backup:** Retrieve the offline USB / immutable cloud backup (`.zip.enc`) and `ERP_BACKUP_KEY` from 2-of-2 custody.
3. **Rebuild clean OS:** Provision a clean machine / OS image, install PostgreSQL 16, Java 17, Node 18+.
4. **Rotate all secrets:** Rotate DB passwords, `APP_ENCRYPTION_KEY`, JWT secret, Razorpay/Twilio/SMTP keys.
5. **Restore & Verify:** Decrypt and restore the clean backup using `scripts\restore-drill.ps1` before reconnecting shopfloor clients.
