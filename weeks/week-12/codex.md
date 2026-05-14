# Using Coding Agents with Azure Foundry Models and Seneca Access

## Overview

We are going to experiment with coding agents by using [OpenAI's codex](https://developers.openai.com/codex/cli), which allows an LLM to participate in software development lifecycle.

In order to do this in a way that allows us to access a state-of-the-art model, protects our private data, and lets us to budget our usage more reliably, we will use a privately hosted model run by Seneca on Microsoft Azure.

Your Seneca student account, and membership in this course, are both required to access the model.

## Background: Azure AI Foundry

In order to use LLMs in the course, we've been working with OpenRouter.ai as our provider. Doing so required us to use an API Key (`sk-or-v1...`) and API URL endpoint (`https://openrouter.ai/api/v1`) for chat completions. We were then billed on a per-token basis, which has worked well for all the previous labs and assignment and let us experiment with dozens of models.

However, using coding agents gets expensive quickly, since agents run in loops and require lots of context. You'll use millions of tokens per session with an agent, and paying on a per-token basis is really expensive and difficult to budget. Another option is to host our own LLM in a cloud provider like AWS or Microsoft Azure. Here, we pay the cost of running the model vs. the tokens.

We are going to use [Microsoft Azure](https://azure.microsoft.com/en-ca), and the [Azure AI Foundry](https://ai.azure.com/) to host one of OpenAI's coding models. Accessing this model works differently to OpenRouter. Instead of a static API key, you will authenticate with your **Seneca Microsoft account** and receive a short-lived **access token** (~1 hour). Your identity and permissions are managed centrally by Seneca ITS, and there are no API keys to distribute, leak, or rotate.

From a coding perspective, very little changes: you still send requests to a model via an OpenAI-compatible endpoint with an `Authorization: Bearer <token>` header. The difference is that the token comes from Azure rather than from OpenRouter, and it expires frequently.

```mermaid
sequenceDiagram
    participant S as Student
    participant CLI as Azure CLI
    participant Entra as Microsoft Entra ID
    participant F as Azure AI Foundry

    S->>CLI: az login --tenant ...
    CLI->>Entra: Browser-based SSO / MFA
    Entra-->>CLI: Session established
    S->>CLI: az account get-access-token
    CLI->>Entra: Use cached session
    Entra-->>CLI: Short-lived access token (~1 hour)
    S->>S: export AZURE_ACCESS_TOKEN=<token>
    S->>F: API request + Authorization: Bearer <token>
    F->>Entra: Validate token, check permissions
    Entra-->>F: ✅ Student authorized
    F-->>S: Model response
```

**Why no API keys?** This is a deliberate security design:

- **No secrets to leak.** There are no long-lived keys that could be committed to a repo or shared accidentally.
- **Per-student identity.** Every request is tied to your Seneca account, enabling full audit trails.
- **Automatic access control.** Removing you from a security group instantly revokes access (i.e., no keys to rotate).
- **Limited blast radius.** If a token is exposed, it expires in ~1 hour.

The trade-off is that you need to **refresh your token** periodically. In practice this is a single command that takes a few seconds and usually doesn't require re-entering your password.

---

## Setup Guide

### Choose Your Environment

The instructions below provide commands for both **Unix-like environments** (Linux, macOS, WSL2, Dev Containers) and **Windows PowerShell**.

> [!NOTE]
> Coding agents like `codex` generally expect `bash` and a POSIX filesystem. If you're on Windows and plan to use `codex`, you should consider using [WSL2](https://learn.microsoft.com/en-us/windows/wsl/install) rather than PowerShell. The PowerShell instructions below are useful for authentication and token management, but the agent itself will run best under a Unix like environment.

### Install the Azure CLI

Install the Azure CLI for your platform by following the [official installation instructions](https://learn.microsoft.com/en-us/cli/azure/install-azure-cli).

Verify the installation:

```sh
az --version
```

You should see version information for `azure-cli` (2.x or later).

### Authenticate with the Azure CLI

> [!NOTE]
> Not all Seneca accounts have the permissions required for this workflow. Your student account has been specifically granted access to the course's Azure AI Foundry project through a security group.

Using the Azure CLI, authenticate with your Seneca account against Seneca's Azure **tenant** (see Glossary below for more info about the Azure terms used):

```sh
az login --tenant 321de069-a143-446d-9a47-e354064fa900
```

This will open a browser and allow you to complete the normal Seneca login flow (username, password, MFA). After you have completed the browser authentication, you can close the tab:

```text
You have logged into Microsoft Azure!

You can close this window, or we will redirect you to
the Azure CLI documentation in 1 minute.
```

Back in your terminal (where you typed `az login...`), you will see something like the following, which asks you to pick the correct **Subscription** to use:

```text
Retrieving subscriptions for the selection...

[Tenant and subscription selection]

No     Subscription name    Subscription ID                       Tenant
-----  -------------------  ------------------------------------  --------
[1] *  AIP444               e8197ad8-653a-413d-9ee9-a789adf5f88f  321de...

The default is marked with an *; the default tenant is
'321de069-a143-446d-9a47-e354064fa900' and subscription is
'AIP444' (e8197ad8-653a-413d-9ee9-a789adf5f88f).

Select a subscription and tenant
(Type a number or Enter for no changes):
```

Choose the `AIP444` subscription by entering its number (`1` in the example above) and pressing Enter.

> [!TIP]
> You can avoid having to select the subscription every time you log in by setting the `AZURE_DEFAULTS_SUBSCRIPTION` environment variable:
>
> ```sh
> # Bash
> export AZURE_DEFAULTS_SUBSCRIPTION="e8197ad8-653a-413d-9ee9-a789adf5f88f"
> ```
>
> ```powershell
> # PowerShell
> $env:AZURE_DEFAULTS_SUBSCRIPTION = "e8197ad8-653a-413d-9ee9-a789adf5f88f"
> ```

### Obtain an Access Token

In order to access the Foundry model, your coding agent needs a valid **access token** included as a `Bearer` token in the `Authorization` header of every request. This is conceptually similar to an API key, but it's tied to your identity and expires quickly (~1 hour).

After successfully logging in with `az login`, obtain an access token:

```sh
az account get-access-token --resource https://cognitiveservices.azure.com
```

```json
{
  "accessToken": "eyJ...<truncated>",
  "expiresOn": "2026-03-23 13:41:22.000000",
  "expires_on": 1774287682,
  "subscription": "e8197ad8-653a-413d-9ee9-a789adf5f88f",
  "tenant": "321de069-a143-446d-9a47-e354064fa900",
  "tokenType": "Bearer"
}
```

The response includes:

| Field                     | Description                                                                                       |
| ------------------------- | ------------------------------------------------------------------------------------------------- |
| `accessToken`             | The token for API requests. **Treat this like a password—never share it or commit it to a repo.** |
| `expiresOn`               | When the token expires (typically ~1 hour from now).                                              |
| `subscription` / `tenant` | The Azure account context used during login.                                                      |
| `tokenType`               | How the token is used—as a `Bearer` token.                                                        |

To extract **only** the access token value:

```sh
# Bash
az account get-access-token \
  --resource https://cognitiveservices.azure.com \
  --query accessToken -o tsv
```

```powershell
# PowerShell
az account get-access-token `
  --resource https://cognitiveservices.azure.com `
  --query accessToken -o tsv
```

To capture it directly into an environment variable, `AZURE_ACCESS_TOKEN`:

```sh
# Bash
export AZURE_ACCESS_TOKEN=$(
  az account get-access-token \
    --resource https://cognitiveservices.azure.com \
    --query accessToken -o tsv
)
```

```powershell
# PowerShell
$env:AZURE_ACCESS_TOKEN = $(
  az account get-access-token `
    --resource https://cognitiveservices.azure.com `
    --query accessToken -o tsv
)
```

> [!TIP]
> PowerShell uses the backtick `` ` `` for line continuation instead of `\`, and `$env:VAR` instead of `export VAR=`.

### Handling Expired Access Tokens

The access token stored in `AZURE_ACCESS_TOKEN` is valid for approximately **1 hour**. When it expires, API requests will fail with a `401 Unauthorized` error:

```text
401 Unauthorized: {
  "statusCode": 401,
  "message": "Unauthorized. Access token is missing,
    invalid, audience is incorrect
    (https://cognitiveservices.azure.com), or have expired."
}
```

**To fix this, refresh your token.** In most cases you do **not** need to re-enter your password or complete MFA again. Your login session persists in the background. _See the helper scripts below._

### Bash Helper Script: `azure-token.sh`

In Bash, rather than remembering the individual commands, save the [following script](./azure-token.sh) to `~/bin/azure-token.sh` or somewhere on your `PATH` and `chmod +x` it. The script handles login, token refresh, and only prompts for interactive login when necessary.

```sh
mkdir -p ~/bin
cd ~/bin
touch azure-token.sh
chmod +x azure-token.sh
```

Here are the [contents of the script](./azure-token.sh):

```sh
#!/usr/bin/env bash
# azure-token.sh — Log in to Azure (if needed) and
# export a fresh AZURE_ACCESS_TOKEN.
#
# Usage:
#   source azure-token.sh
#
# IMPORTANT: you must "source" this script (not execute it)
# so the exported variable is available in your current shell.

# ── Must be sourced, not executed ────────────────────
if [ "${BASH_SOURCE[0]}" = "$0" ]; then
  echo "❌ Don't run this script directly. Source it:"
  echo ""
  echo "   source $0"
  echo ""
  exit 1
fi

TENANT="321de069-a143-446d-9a47-e354064fa900"
RESOURCE="https://cognitiveservices.azure.com"
MIN_REMAINING=300

# ── Helper: check if token is still usable ───────────
_token_is_valid() {
  local info expires_on now remaining
  info=$(
    az account get-access-token \
      --resource "$RESOURCE" \
      --query "{token:accessToken, expires_on:expires_on}" \
      -o tsv 2>/dev/null
  ) || return 1
  [ -z "$info" ] && return 1

  expires_on=$(echo "$info" | cut -f2)
  now=$(date +%s)
  remaining=$((expires_on - now))

  if [ "$remaining" -gt "$MIN_REMAINING" ]; then
    TOKEN=$(echo "$info" | cut -f1)
    EXPIRES_ON="$expires_on"
    return 0
  fi
  return 1
}

# ── Helper: format expiry for display ────────────────
_fmt_expires() {
  date -d "@$EXPIRES_ON" 2>/dev/null \
    || date -r "$EXPIRES_ON" 2>/dev/null \
    || echo "$EXPIRES_ON"
}

# ── 1. Try cached token (with expiry check) ─────────
if _token_is_valid; then
  export AZURE_ACCESS_TOKEN="$TOKEN"
  echo "✅ Token is current (expires: $(_fmt_expires))"
  return 0
fi

# ── 2. Force a fresh token (session may still work) ──
echo "🔄 Token expired or expiring soon. Refreshing..."
az account get-access-token \
  --resource "$RESOURCE" > /dev/null 2>&1

if _token_is_valid; then
  export AZURE_ACCESS_TOKEN="$TOKEN"
  echo "✅ Token refreshed (expires: $(_fmt_expires))"
  return 0
fi

# ── 3. Session is dead — interactive login ───────────
echo "🔑 Session expired. Logging in..."
az login --tenant "$TENANT"

if _token_is_valid; then
  export AZURE_ACCESS_TOKEN="$TOKEN"
  echo "✅ Logged in, token set (expires: $(_fmt_expires))"
  return 0
fi

echo "❌ Login OK but could not get a valid token."
echo "   Check your subscription/tenant access."
return 1
```

**Usage:**

```sh
# NOTE: you have to `source` the script, you don't run it directly
source ~/bin/azure-token.sh
```

- If your session is still valid, it silently refreshes the token in a few seconds.
- If your session has expired, it opens a browser for interactive login, then sets the token.
- Either way, `AZURE_ACCESS_TOKEN` is exported and ready to use.

> [!TIP]
> Add a shell alias for convenience in your `.bashrc` or `.zshrc`:
>
> ```sh
> alias azure-token='source ~/bin/azure-token.sh'
> ```
>
> Then just type `azure-token` whenever you get a 401.

### PowerShell Helper Script: `azure-token.ps1`

If you are working in PowerShell rather than Bash, save the [following script](./azure-token.ps1) to a convenient location (e.g., `~\bin\azure-token.ps1`).

```powershell
mkdir -Force ~\bin | Out-Null
New-Item -Force ~\bin\azure-token.ps1 | Out-Null
```

Here are the [contents of the script](./azure-token.ps1):

```powershell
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
```

**Usage:**

```powershell
. ~\bin\azure-token.ps1
```

> [!NOTE]
> The leading dot (`.`) is required—this is PowerShell's > equivalent of Bash's `source`. Running the script without the dot will execute it in a child scope and the environment variable won't persist in your session.
> [!TIP]
> Add a function to your
> [PowerShell profile](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_profiles) for convenience:
>
> ```powershell
> # Add to $PROFILE
> function azure-token { . ~\bin\azure-token.ps1 }
> ```
>
> Then just type `azure-token` whenever you get a 401.

---

## Configure the `codex` Coding Agent

The [OpenAI Codex CLI](https://github.com/openai/codex) is a powerful terminal-based coding agent. We'll configure it to use the Azure Foundry model endpoint and your `AZURE_ACCESS_TOKEN`.

### 1. Install `codex`

Follow the [official installation instructions](https://developers.openai.com/codex/cli#cli-setup) for your platform.

### 2. Create a Project Configuration

Create a default configuration file for codex in your home directory, at `~/.codex/config.toml`:

```sh
# Bash
mkdir -p ~/.codex
touch ~/.codex/config.toml
```

Add the following to `~/.codex/config.toml`:

```toml
# ~/.codex/config.toml
model = "gpt-5.2-codex"
model_provider = "azure"
model_reasoning_effort = "medium"

[model_providers.azure]
name = "Azure OpenAI"
base_url = "https://aip444ce-foundry-resource.cognitiveservices.azure.com/openai"
query_params = { api-version = "2025-04-01-preview" }
env_key = "AZURE_ACCESS_TOKEN"
```

> [!NOTE]
> Confirm the model resource name (i.e., `aip444ce-foundry-resource`) and the `api-version` with your instructor. These may change between semesters or courses.
> [!TIP]
> On Windows, you should also [set the `sandbox` mode to `elevated`](https://developers.openai.com/codex/config-basic#windows-sandbox-mode).

### 3. Run `codex`

Make sure your token is current, then launch:

```sh
# Bash
source ~/bin/azure-token.sh
cd ~/my-project
codex
```

```powershell
# Powershell
. ~\bin\azure-token.ps1
cd ~/my-project
codex
```

You can interact with the model until your access token expires. When it does, exit `codex`, run `source ~/bin/azure-token.sh` to refresh, and restart from where it left off (`codex resume --last`).

---

## Quick Reference

| Task                         | Bash                                                | PowerShell                                          |
| ---------------------------- | --------------------------------------------------- | --------------------------------------------------- |
| **Log in and get token**     | `source ~/bin/azure-token.sh`                       | `. ~\bin\azure-token.ps1`                           |
| **Set default subscription** | `export AZURE_DEFAULTS_SUBSCRIPTION="e8197ad8-..."` | `$env:AZURE_DEFAULTS_SUBSCRIPTION = "e8197ad8-..."` |
| **Run codex**                | `cd ~/my-project && codex`                          | Use WSL (see note above)                            |

---

## Troubleshooting

| Symptom                                                                      | Likely Cause                                                                           | Fix                                                                                         |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `401 Unauthorized` — "Access token is missing, invalid, ... or have expired" | Token has expired                                                                      | Run `source ~/bin/azure-token.sh` to refresh.                                               |
| `403 Forbidden`                                                              | Your account isn't in the course security group, or permissions haven't propagated yet | Contact your instructor. RBAC changes can take up to 10 minutes.                            |
| `az login` opens a browser but authentication fails                          | Wrong tenant, or account doesn't have access                                           | Make sure you're using your **Seneca** account and the correct `--tenant` GUID.             |
| Subscription selection shows no subscriptions                                | Your account hasn't been granted access to the `AIP444` subscription                   | Contact your instructor.                                                                    |
| `codex` starts but model requests fail with connection errors                | Incorrect `base_url` in `config.toml`                                                  | Verify the resource name and URL with your instructor.                                      |
| Token refresh prompts for password/MFA unexpectedly                          | Login session has expired (long idle, policy timeout)                                  | This is normal after extended idle periods. Complete the login and refresh.                 |
| `azure-token.ps1` runs but `$env:AZURE_ACCESS_TOKEN` is empty afterward      | Script was run without dot-sourcing                                                    | Use `. ~\bin\azure-token.ps1` (note the leading dot and space), not `~\bin\azure-token.ps1` |

---

## Glossary

| Term                                  | Definition                                                                                                                                                                                                                     |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Microsoft Entra ID**                | Microsoft's identity and access management service (formerly Azure Active Directory). Handles authentication (who are you?) and authorization (what can you do?). Think of it as an OAuth provider for an entire organization. |
| **Tenant**                            | A dedicated Entra ID instance for an organization. Seneca has one tenant, identified by a GUID (`321de069-...`). Every Seneca account lives inside this tenant.                                                                |
| **Subscription**                      | A billing and resource container within a tenant. All Azure resources (VMs, databases, AI models) live inside a subscription. Our course uses the `AIP444` subscription.                                                       |
| **Resource Group**                    | A logical container inside a subscription that holds related Azure resources—like a folder for organizing cloud services.                                                                                                      |
| **Azure AI Foundry**                  | Microsoft's platform for deploying and managing AI models. A Foundry **project** contains one or more model **deployments**. Similar to an OpenAI organization/project, but hosted in your own Azure subscription.             |
| **Model Deployment**                  | A specific model (e.g., `gpt-5.2-codex`) made available at an HTTPS endpoint inside a Foundry project, backed by reserved compute capacity (PTUs). The equivalent of selecting a model when calling the OpenAI API.            |
| **PTU (Provisioned Throughput Unit)** | Reserved compute capacity for a model deployment. Guarantees consistent performance regardless of demand.                                                                                                                      |
| **RBAC (Role-Based Access Control)**  | Azure's permission system. Your Seneca account is added to a **security group**, and that group is granted a **role** (like `Azure AI User`) on the Foundry project—no API keys involved.                                      |
| **Bearer Token**                      | A short-lived credential included in the `Authorization` header of HTTP requests. Azure AI Foundry validates this token on every request to confirm your identity and permissions.                                             |
| **Azure CLI (`az`)**                  | The command-line tool for interacting with Azure services, including authentication and token retrieval.                                                                                                                       |
