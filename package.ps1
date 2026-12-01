<#
.SYNOPSIS
  Packages the Zoho Creator Sample Data Filler extension for:
  - Firefox (AMO .zip)
  - Chromium browsers: Chrome, Edge, Brave, Opera, Vivaldi (.zip + unpacked dist/chrome/)
#>
param(
  [ValidateSet("all", "firefox", "chrome")]
  [string]$Target = "all",
  [string]$OutDir = "dist"
)

$ErrorActionPreference = "Stop"
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

$manifestRaw = Get-Content "manifest.json" -Raw
$manifest = $manifestRaw | ConvertFrom-Json
$version = $manifest.version

$commonItems = @(
  "popup.html",
  "popup.css",
  "popup.js",
  "README.md",
  "LICENSE",
  "icons",
  "src"
)

if ($Target -eq "all" -or $Target -eq "firefox") {
  $ffZip = Join-Path $OutDir "zc-sample-filler-firefox-v$version.zip"
  if (Test-Path $ffZip) { Remove-Item $ffZip -Force }
  Compress-Archive -Path (@("manifest.json") + $commonItems) -DestinationPath $ffZip -CompressionLevel Optimal
  Write-Host "Packaged Firefox extension: $ffZip"
}

if ($Target -eq "all" -or $Target -eq "chrome") {
  $chromeDir = Join-Path $OutDir "chrome"
  if (Test-Path $chromeDir) { Remove-Item $chromeDir -Recurse -Force }
  New-Item -ItemType Directory -Force -Path $chromeDir | Out-Null

  foreach ($item in $commonItems) {
    Copy-Item -Path $item -Destination (Join-Path $chromeDir $item) -Recurse -Force
  }

  # Transform manifest.json for Chromium MV3 (service_worker, no gecko block)
  $chromeManifest = $manifestRaw | ConvertFrom-Json
  $chromeManifest.PSObject.Properties.Remove("browser_specific_settings")
  $chromeManifest.background = [PSCustomObject]@{
    service_worker = "src/background.js"
  }
  $chromeJson = $chromeManifest | ConvertTo-Json -Depth 10
  [System.IO.File]::WriteAllText((Join-Path (Resolve-Path $chromeDir) "manifest.json"), $chromeJson, [System.Text.UTF8Encoding]::new($false))

  $chromeZip = Join-Path $OutDir "zc-sample-filler-chrome-v$version.zip"
  if (Test-Path $chromeZip) { Remove-Item $chromeZip -Force }
  Compress-Archive -Path (Join-Path $chromeDir "*") -DestinationPath $chromeZip -CompressionLevel Optimal
  Write-Host "Packaged Chromium (Chrome/Edge/Brave/Opera) extension: $chromeZip (and unpacked at $chromeDir)"
}
