<#
.SYNOPSIS
  Packages the Zoho Creator Sample Data Filler extension into a clean .zip bundle
  ready for Firefox Add-ons (AMO) submission or local distribution.
#>
param(
  [string]$OutDir = "dist"
)

$ErrorActionPreference = "Stop"
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

$manifest = Get-Content "manifest.json" -Raw | ConvertFrom-Json
$version = $manifest.version
$zipPath = Join-Path $OutDir "zc-sample-filler-firefox-v$version.zip"

if (Test-Path $zipPath) {
  Remove-Item $zipPath -Force
}

$items = @(
  "manifest.json",
  "popup.html",
  "popup.css",
  "popup.js",
  "README.md",
  "icons",
  "src"
)

Compress-Archive -Path $items -DestinationPath $zipPath -CompressionLevel Optimal
Write-Host "Packaged Firefox extension: $zipPath"
