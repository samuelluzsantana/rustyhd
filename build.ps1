$ErrorActionPreference = "Stop"

$env:PATH = "$env:USERPROFILE\.cargo\bin;$env:PATH"
$env:CARGO_TARGET_DIR = "$env:LOCALAPPDATA\rustyhd-target"

$ProjectDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$HdRoot = Split-Path -Qualifier $ProjectDir
if (-not $HdRoot.EndsWith("\")) { $HdRoot = "$HdRoot\" }

Write-Host "==> Build RustyHD em $ProjectDir (target NTFS: $env:CARGO_TARGET_DIR)" -ForegroundColor Cyan

Push-Location $ProjectDir
try {
    npx tauri build --no-bundle
    if ($LASTEXITCODE -ne 0) {
        throw "Falha no build do Tauri (exit $LASTEXITCODE)"
    }

    $BuiltExe = Join-Path $env:CARGO_TARGET_DIR "release\rustyhd.exe"
    if (-not (Test-Path $BuiltExe)) {
        throw "Executavel nao encontrado em $BuiltExe"
    }

    $DestExe = Join-Path $HdRoot "RustyHD.exe"
    $Running = Get-Process -Name "RustyHD", "rustyhd" -ErrorAction SilentlyContinue
    if ($Running) {
        Write-Host "==> Encerrando instancia em execucao do RustyHD..." -ForegroundColor Yellow
        $Running | Stop-Process -Force
        Start-Sleep -Milliseconds 600
    }
    Copy-Item -LiteralPath $BuiltExe -Destination $DestExe -Force
    $SizeMB = [math]::Round((Get-Item -LiteralPath $DestExe).Length / 1MB, 2)
    Write-Host "==> Sucesso! Copiado para $DestExe ($SizeMB MB)" -ForegroundColor Green
}
finally {
    Pop-Location
}
