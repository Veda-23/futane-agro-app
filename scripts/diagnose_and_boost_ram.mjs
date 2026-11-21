import { execSync } from 'child_process';
import os from 'os';

console.log('=== SYSTEM RESOURCE & PERFORMANCE AUDIT ===');
const totalRAM = os.totalmem() / 1024 / 1024;
const freeRAM = os.freemem() / 1024 / 1024;
const usedRAM = totalRAM - freeRAM;
const pct = ((usedRAM / totalRAM) * 100).toFixed(1);

console.log(`Total RAM: ${totalRAM.toFixed(0)} MB (~${(totalRAM/1024).toFixed(1)} GB)`);
console.log(`Used RAM:  ${usedRAM.toFixed(0)} MB (${pct}%)`);
console.log(`Free RAM:  ${freeRAM.toFixed(0)} MB (~${(freeRAM/1024).toFixed(2)} GB)`);

// Check running processes
try {
  const psOutput = execSync('powershell -NoProfile -Command "Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 12 | Select-Object Id, ProcessName, @{N=\'Memory_MB\';E={[math]::Round($_.WorkingSet64/1MB,1)}} | ConvertTo-Json"', { encoding: 'utf8' });
  const procs = JSON.parse(psOutput);
  console.log('\nTop Memory-Consuming Processes:');
  console.table(procs);
} catch (e) {
  console.log('Error inspecting processes:', e.message);
}

// Check for heavy background services (Grafana, multiple Java/Node instances, Chrome headless)
try {
  const services = execSync('powershell -NoProfile -Command "Get-Process -Name *grafana*, *chrome*, *java*, *node*, *postgres* -ErrorAction SilentlyContinue | Select-Object Id, ProcessName, @{N=\'Memory_MB\';E={[math]::Round($_.WorkingSet64/1MB,1)}} | ConvertTo-Json"', { encoding: 'utf8' });
  if (services && services.trim().length > 2) {
    const parsed = JSON.parse(services);
    const arr = Array.isArray(parsed) ? parsed : [parsed];
    console.log('\nBackground Services & Dev Runners:');
    console.table(arr);
  }
} catch (e) {}
