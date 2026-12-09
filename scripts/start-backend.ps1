# Load environment variables from .env
$envFile = Join-Path $PSScriptRoot "..\.env"
if (Test-Path $envFile) {
    Get-Content $envFile | ForEach-Object {
        $line = $_.Trim()
        if ($line -and -not $line.StartsWith('#') -and $line.Contains('=')) {
            $parts = $line.Split('=', 2)
            $k = $parts[0].Trim()
            $v = $parts[1].Trim().Trim('"').Trim("'")
            [System.Environment]::SetEnvironmentVariable($k, $v, 'Process')
        }
    }
}

if (-not $env:SPRING_PROFILES_ACTIVE) {
    $env:SPRING_PROFILES_ACTIVE = "lite"
}

Write-Host "Starting Futane Agro Spring Boot Backend on Port 8081 (Profile: $env:SPRING_PROFILES_ACTIVE)..."
java -Xms192m -Xmx512m -XX:+UseG1GC -XX:MaxGCPauseMillis=100 -XX:MaxMetaspaceSize=192m -Xss256k -jar (Join-Path $PSScriptRoot "..\backend\target\futane-agro-app-6.1.0.jar") --spring.profiles.active=$env:SPRING_PROFILES_ACTIVE --server.port=8081
