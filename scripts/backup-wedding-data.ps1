# ABOUTME: Encrypts an application-data export with Windows user DPAPI and AES-GCM.
param(
  [Parameter(Mandatory = $true)][ValidatePattern('^[a-z0-9]{20}$')][string]$ProjectRef
)
$ErrorActionPreference = 'Stop'
if ($PSVersionTable.PSVersion.Major -lt 7) { throw 'PowerShell 7 is required.' }
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
$destination = Join-Path (Get-Location) '.env.wedding-backups'
New-Item -ItemType Directory -Path $destination -Force | Out-Null
try {
  $cli = Join-Path (Get-Location) 'node_modules/.bin/supabase.cmd'
  if (!(Test-Path -LiteralPath $cli)) { throw 'Install the pinned dependencies before running backups.' }
  $raw = & $cli projects api-keys --remote=$ProjectRef --reveal --output json 2>$null
  if ($LASTEXITCODE -ne 0) { throw 'Could not retrieve backup credentials.' }
  $keys = ($raw -join "`n") | ConvertFrom-Json
  $env:SUPABASE_SERVICE_ROLE_KEY = ($keys | Where-Object name -eq 'service_role').api_key
  $env:WEDDING_BACKUP_PROJECT_REF = $ProjectRef
  $export = node scripts/export-wedding-data.mjs 2>$null
  if ($LASTEXITCODE -ne 0) { throw 'Application export failed.' }
  $plain = [Text.Encoding]::UTF8.GetBytes(($export -join "`n"))
  $key = [Security.Cryptography.RandomNumberGenerator]::GetBytes(32)
  $nonce = [Security.Cryptography.RandomNumberGenerator]::GetBytes(12)
  $cipher = [byte[]]::new($plain.Length)
  $tag = [byte[]]::new(16)
  $aes = [Security.Cryptography.AesGcm]::new($key, 16)
  try { $aes.Encrypt($nonce, $plain, $cipher, $tag) } finally { $aes.Dispose() }
  $protectedKey = ConvertFrom-SecureString (ConvertTo-SecureString ([Convert]::ToBase64String($key)) -AsPlainText -Force)
  $envelope = @{
    version = 1; project = $ProjectRef; protectedKey = $protectedKey
    nonce = [Convert]::ToBase64String($nonce); tag = [Convert]::ToBase64String($tag)
    ciphertext = [Convert]::ToBase64String($cipher)
  } | ConvertTo-Json -Compress
  $name = "$ProjectRef-$([DateTime]::UtcNow.ToString('yyyyMMddTHHmmssfffZ')).json"
  [IO.File]::WriteAllText((Join-Path $destination $name), $envelope)
  Write-Output "Encrypted application backup created: $name"
} finally {
  Remove-Item Env:SUPABASE_SERVICE_ROLE_KEY, Env:WEDDING_BACKUP_PROJECT_REF -ErrorAction SilentlyContinue
  if ($plain) { [Array]::Clear($plain, 0, $plain.Length) }
  if ($key) { [Array]::Clear($key, 0, $key.Length) }
  $raw = $null; $keys = $null; $export = $null
}
