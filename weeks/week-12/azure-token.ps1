# azure-token.ps1 — Log in to Azure (if needed) and
# set a fresh AZURE_ACCESS_TOKEN environment variable.
#
# Usage:
#   . ~\bin\azure-token.ps1
#
# IMPORTANT: you must dot-source this script (not just
# run it) so the variable is set in your current session.

$Tenant = "321de069-a143-446d-9a47-e354064fa900"
$Resource = "https://cognitiveservices.azure.com"
$MinRemaining = 300

function Test-TokenValid {
    try {
        $json = az account get-access-token `
            --resource $Resource `
            -o json 2>$null | ConvertFrom-Json
        if (-not $json.accessToken) { return $false }

        $expiresOn = [long]$json.expires_on
        $now = [long](
            [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
        )
        $remaining = $expiresOn - $now

        if ($remaining -gt $MinRemaining) {
            $script:Token = $json.accessToken
            $script:ExpiresOn = $expiresOn
            return $true
        }
        return $false
    }
    catch {
        return $false
    }
}

function Format-Expiry {
    [DateTimeOffset]::FromUnixTimeSeconds(
        $script:ExpiresOn
    ).LocalDateTime.ToString("yyyy-MM-dd HH:mm:ss")
}

# 1. Try cached token
if (Test-TokenValid) {
    $env:AZURE_ACCESS_TOKEN = $script:Token
    Write-Host "✅ Token is current (expires: $(Format-Expiry))"
    return
}

# 2. Force a fresh token (session may still work)
Write-Host "🔄 Token expired or expiring soon. Refreshing..."
az account get-access-token `
    --resource $Resource 2>$null | Out-Null

if (Test-TokenValid) {
    $env:AZURE_ACCESS_TOKEN = $script:Token
    Write-Host "✅ Token refreshed (expires: $(Format-Expiry))"
    return
}

# 3. Session is dead — interactive login
Write-Host "🔑 Session expired. Logging in..."
az login --tenant $Tenant

if (Test-TokenValid) {
    $env:AZURE_ACCESS_TOKEN = $script:Token
    Write-Host "✅ Logged in, token set (expires: $(Format-Expiry))"
    return
}

Write-Host "❌ Login OK but could not get a valid token."
Write-Host "   Check your subscription/tenant access."
