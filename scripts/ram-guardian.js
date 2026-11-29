const cp = require('child_process');
const os = require('os');

console.log('[RAM Guardian] Started background RAM guardian daemon.');

const flushScript = `
$code = @"
using System;
using System.Runtime.InteropServices;
public class WinRam {
    [DllImport("psapi.dll")]
    public static extern int EmptyWorkingSet(IntPtr hwProc);
}
"@
Add-Type -TypeDefinition $code -ErrorAction SilentlyContinue

$procs = Get-Process
foreach ($p in $procs) {
    try {
        if ($p.Id -gt 4 -and $p.ProcessName -ne "System") {
            [WinRam]::EmptyWorkingSet($p.Handle) | Out-Null
        }
    } catch {}
}
`;

function checkAndTrim() {
  const freeGB = os.freemem() / 1024 / 1024 / 1024;
  if (freeGB < 1.8) {
    try {
      cp.execSync(`powershell -NoProfile -ExecutionPolicy Bypass -Command "${flushScript.replace(/\r?\n/g, ' ')}"`, { stdio: 'ignore' });
      const newFree = (os.freemem() / 1024 / 1024 / 1024).toFixed(2);
      console.log(`[RAM Guardian] Auto-flushed working sets. Free RAM reclaimed to ${newFree} GB.`);
    } catch (e) {}
  }
}

// Initial check
checkAndTrim();

// Check every 20 seconds
setInterval(checkAndTrim, 20000);
