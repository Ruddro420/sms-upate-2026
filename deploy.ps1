param(
  [string]$Message = ""
)

$ErrorActionPreference = "Stop"
$prog = "$env:LOCALAPPDATA\Programs"
$env:Path = "$prog\nodejs;$prog\mingit\cmd;$prog\gh;" + $env:Path

Set-Location $PSScriptRoot

if ([string]::IsNullOrWhiteSpace($Message)) {
  $Message = "Deploy update $(Get-Date -Format 'yyyy-MM-dd HH:mm')"
}

Write-Host "1/3 Building frontend to verify no errors..." -ForegroundColor Cyan
Set-Location "$PSScriptRoot\frontend"
& npm.cmd run build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Set-Location $PSScriptRoot
Write-Host "2/3 Committing changes to Git..." -ForegroundColor Cyan
git add .
$changes = git status --porcelain
if ([string]::IsNullOrWhiteSpace($changes)) {
  Write-Host "No new file changes to commit. Pushing existing commits..." -ForegroundColor Yellow
} else {
  git commit -m $Message
}

Write-Host "3/3 Pushing to GitHub (triggers Spaceship & Vercel auto-deploy)..." -ForegroundColor Cyan
git push origin main
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "`nDone! GitHub updated. GitHub Actions is deploying Backend -> Spaceship, and Vercel is deploying Frontend -> Vercel." -ForegroundColor Green
