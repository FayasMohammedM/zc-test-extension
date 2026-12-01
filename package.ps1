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
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

function New-ForwardSlashZip {
  param(
    [string]$SourceRoot,
    [string[]]$RelativePaths,
    [string]$DestinationZip
  )
  if (Test-Path $DestinationZip) { Remove-Item $DestinationZip -Force }
  $absRoot = (Resolve-Path $SourceRoot).Path
  $absZip = Join-Path (Resolve-Path (Split-Path $DestinationZip -Parent)).Path (Split-Path $DestinationZip -Leaf)
  $zip = [System.IO.Compression.ZipFile]::Open($absZip, [System.IO.Compression.ZipArchiveMode]::Create)
  try {
    foreach ($rel in $RelativePaths) {
      $full = Join-Path $absRoot $rel
      if (Test-Path $full -PathType Container) {
        Get-ChildItem -Path $full -Recurse -File | ForEach-Object {
          $entryName = $_.FullName.Substring($absRoot.Length).TrimStart('\', '/').Replace('\', '/')
          [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $_.FullName, $entryName, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
        }
      } elseif (Test-Path $full -PathType Leaf) {
        $entryName = $rel.TrimStart('\', '/').Replace('\', '/')
        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $full, $entryName, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
      }
    }
  } finally {
    $zip.Dispose()
  }
}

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
  New-ForwardSlashZip -SourceRoot "." -RelativePaths (@("manifest.json") + $commonItems) -DestinationZip $ffZip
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
  New-ForwardSlashZip -SourceRoot $chromeDir -RelativePaths (@("manifest.json") + $commonItems) -DestinationZip $chromeZip
  Write-Host "Packaged Chromium (Chrome/Edge/Brave/Opera) extension: $chromeZip (and unpacked at $chromeDir)"
}
