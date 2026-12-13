# Runbook 01: App Will Not Start / Port in Use

## Symptoms
- `Port 8081 was already in use` or `EADDRINUSE: address already in use 0.0.0.0:4300`.

## Steps (Windows `lite`)
1. Terminate orphaned Java/Node processes:
   ```powershell
   .\clean-processes.bat
   ```
   Expected output: `Cleaned orphaned java/node processes.` (or no active listeners).
2. Verify ports `8081` and `4300` are free:
   ```powershell
   Get-NetTCPConnection -LocalPort 8081,4300 -State Listen -ErrorAction SilentlyContinue
   ```
   Expected output: empty (0 rows).
3. Restart via `quick-start.bat` or release JAR:
   ```powershell
   java -Xms256m -Xmx512m -jar releases\v6.1.0\futane-agro-app-6.1.0.jar --spring.profiles.active=lite --server.port=8081
   ```
   Expected output: `Started FutaneAgroApplication in ... seconds` and `/actuator/health` -> `{"status":"UP"}`.
