# ABOUTME: Verifies or decrypts a local Windows-user-encrypted application export.
param(
  [Parameter(Mandatory = $true)][string]$BackupPath,
  [string]$OutputPath,
  [switch]$VerifyOnly
)
$ErrorActionPreference = 'Stop'
if ($PSVersionTable.PSVersion.Major -lt 7) { throw 'PowerShell 7 is required.' }
if (!$VerifyOnly -and [string]::IsNullOrWhiteSpace($OutputPath)) { throw 'Specify an output path or -VerifyOnly.' }
if ($OutputPath -and (Test-Path -LiteralPath $OutputPath)) { throw 'Refusing to overwrite an existing file.' }
$envelope = Get-Content -LiteralPath $BackupPath -Raw | ConvertFrom-Json
if ($envelope.version -ne 1) { throw 'Unsupported backup format.' }
$secure = ConvertTo-SecureString $envelope.protectedKey
$key = [Convert]::FromBase64String([System.Net.NetworkCredential]::new('', $secure).Password)
$cipher = [Convert]::FromBase64String($envelope.ciphertext)
$plain = [byte[]]::new($cipher.Length)
$aes = [Security.Cryptography.AesGcm]::new($key, 16)
try {
  $aes.Decrypt([Convert]::FromBase64String($envelope.nonce), $cipher, [Convert]::FromBase64String($envelope.tag), $plain)
  $data = [Text.Encoding]::UTF8.GetString($plain) | ConvertFrom-Json
  if ($data.version -ne 1 -or $data.project -ne $envelope.project -or !$data.tables) { throw 'Invalid backup contents.' }
  if (!$VerifyOnly) { [IO.File]::WriteAllBytes($OutputPath, $plain) }
  Write-Output 'Backup authentication and structure verified.'
} finally {
  $aes.Dispose()
  [Array]::Clear($key, 0, $key.Length)
  [Array]::Clear($plain, 0, $plain.Length)
}
