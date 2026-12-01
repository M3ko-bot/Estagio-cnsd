<#
.SYNOPSIS
    Instala todas as dependências do projeto no Windows.

.DESCRIPTION
    1. Instala Node.js LTS (winget ou choco) se não existir
    2. Instala o servidor MariaDB se não existir
    3. Liga o serviço e espera a porta 3306
    4. Define a senha do root como "root" (igual ao bancoDAO.js)
    5. Importa o criar-banco.sql (banco tdsppi + tabelas)
    6. Roda o npm install (mysql2)
    7. Sobe o app.js e confere se responde HTTP 200

    PRECISA SER EXECUTADO COMO ADMINISTRADOR.

.EXAMPLE
    powershell -ExecutionPolicy Bypass -File .\instalar.ps1

.EXAMPLE
    powershell -ExecutionPolicy Bypass -File .\instalar.ps1 -NoTest
#>
#Requires -Version 5.1
[CmdletBinding()]
param(
    [string]$DbPassword = 'root',
    [switch]$NoTest
)

$ErrorActionPreference = 'Stop'
$script:ProjDir  = $PSScriptRoot
$script:MySqlExe = $null

function Write-Info { param($m) Write-Host "[info]  $m" -ForegroundColor Cyan }
function Write-Ok   { param($m) Write-Host "[ ok ]  $m" -ForegroundColor Green }
function Write-Warn { param($m) Write-Host "[aviso] $m" -ForegroundColor Yellow }
function Fail       { param($m) Write-Host "[erro]  $m" -ForegroundColor Red; exit 1 }

# ------------------------------------------------------------- admin -------
$identity  = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal = New-Object Security.Principal.WindowsPrincipal($identity)
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Write-Host ""
    Write-Host "Este script precisa de privilegios de Administrador." -ForegroundColor Red
    Write-Host "Abra o PowerShell com 'Executar como administrador' e rode de novo:" -ForegroundColor Yellow
    Write-Host "  powershell -ExecutionPolicy Bypass -File `"$PSCommandPath`"" -ForegroundColor Yellow
    Write-Host ""
    exit 1
}
Write-Ok "Executando como Administrador."

# --------------------------------------------------------------- PATH ------
function Update-SessionPath {
    $machine = [Environment]::GetEnvironmentVariable('Path', 'Machine')
    $user    = [Environment]::GetEnvironmentVariable('Path', 'User')
    $env:Path = (@($machine, $user, $env:Path) -join ';')
}

# ------------------------------------------------------------- pacotes -----
function Install-Software {
    param([string]$Id, [string]$ChocoName, [string]$Name)

    if (Get-Command winget -ErrorAction SilentlyContinue) {
        Write-Info "Instalando $Name via winget ($Id)..."
        winget install --id $Id -e --source winget --accept-source-agreements --accept-package-agreements --silent | Out-Host
        return
    }
    if (Get-Command choco -ErrorAction SilentlyContinue) {
        Write-Info "winget nao encontrado. Instalando $Name via choco ($ChocoName)..."
        choco install $ChocoName -y --no-progress | Out-Host
        return
    }
    Fail "Nem winget nem choco estao disponiveis. Instale '$Name' manualmente e rode o script de novo."
}

# ---------------------------------------------------------- node / npm -----
Write-Info "Verificando Node.js e npm..."
if (-not (Get-Command node -ErrorAction SilentlyContinue) -or
    -not (Get-Command npm  -ErrorAction SilentlyContinue)) {
    Install-Software -Id 'OpenJS.NodeJS.LTS' -ChocoName 'nodejs-lts' -Name 'Node.js LTS'
    Update-SessionPath
}
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Fail "Node.js nao encontrado apos a instalacao. Abra um novo terminal e rode de novo." }
if (-not (Get-Command npm  -ErrorAction SilentlyContinue)) { Fail "npm nao encontrado apos a instalacao." }
$nodeVer = (& node -v)
$npmVer  = (& npm -v)
Write-Ok "Node $nodeVer / npm $npmVer"

# ------------------------------------------------------------- mariadb -----
function Find-MySqlExe {
    $roots = @($env:ProgramFiles, ${env:ProgramFiles(x86)})
    foreach ($root in $roots) {
        if (-not $root) { continue }
        foreach ($exe in @('mariadb.exe', 'mysql.exe')) {
            $found = Get-ChildItem -Path (Join-Path $root "MariaDB*\bin\$exe") -ErrorAction SilentlyContinue |
                     Select-Object -First 1
            if ($found) { return $found.FullName }
        }
    }
    $cmd = Get-Command mysql.exe -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    return $null
}

Write-Info "Verificando servidor MariaDB/MySQL..."
$script:MySqlExe = Find-MySqlExe
if (-not $script:MySqlExe) {
    Install-Software -Id 'MariaDB.Server' -ChocoName 'mariadb' -Name 'MariaDB Server'
    Update-SessionPath
    $script:MySqlExe = Find-MySqlExe
}
if (-not $script:MySqlExe) {
    Fail "Cliente mariadb/mysql nao encontrado. Instale o MariaDB manualmente e rode o script de novo."
}
Write-Ok "Cliente do banco: $script:MySqlExe"

# ------------------------------------------------------------- servico -----
Write-Info "Ligando o servico do banco..."
$svc = Get-Service -Name 'MariaDB*', 'MySQL*' -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $svc) { Fail "Servico do MariaDB/MySQL nao encontrado." }

try { Set-Service -Name $svc.Name -StartupType Automatic }
catch { Write-Warn "Nao consegui marcar o servico como automatico: $_" }
if ($svc.Status -ne 'Running') {
    Start-Service -Name $svc.Name
    (Get-Service -Name $svc.Name).WaitForStatus('Running', [TimeSpan]::FromSeconds(30))
}
Write-Ok "Servico '$($svc.Name)' rodando."

Write-Info "Aguardando a porta 3306..."
$sw = [Diagnostics.Stopwatch]::StartNew()
$up = $false
while ($sw.Elapsed.TotalSeconds -lt 60) {
    try {
        $tcp = New-Object Net.Sockets.TcpClient
        $tcp.Connect('127.0.0.1', 3306)
        $tcp.Close()
        $up = $true
        break
    } catch {
        Start-Sleep -Milliseconds 500
    }
}
if (-not $up) { Fail "A porta 3306 nao abriu. Verifique o servico '$($svc.Name)' no services.msc." }
Write-Ok "Banco ouvindo em 127.0.0.1:3306"

# --------------------------------------------------------------- senha -----
Write-Info "Configurando a senha do root..."
& $script:MySqlExe -u root -e "SELECT 1" 2>$null | Out-Null
if ($LASTEXITCODE -eq 0) {
    & $script:MySqlExe -u root -e "ALTER USER 'root'@'localhost' IDENTIFIED BY '$DbPassword'; FLUSH PRIVILEGES;" 2>$null | Out-Null
    if ($LASTEXITCODE -ne 0) { Fail "Falha ao definir a senha do root." }
    Write-Ok "Senha do root definida."
} else {
    & $script:MySqlExe -u root "-p$DbPassword" -e "SELECT 1" 2>$null | Out-Null
    if ($LASTEXITCODE -eq 0) {
        Write-Ok "Senha do root ja estava configurada."
    } else {
        Fail "Nao consegui autenticar como root. Defina a senha manualmente para '$DbPassword' e rode de novo."
    }
}

# ----------------------------------------------------------------- banco ---
$sqlFile = Join-Path $script:ProjDir 'criar-banco.sql'
if (-not (Test-Path $sqlFile)) { Fail "Arquivo criar-banco.sql nao encontrado em $($script:ProjDir)." }

Write-Info "Importando criar-banco.sql..."
$OutputEncoding = [System.Text.Encoding]::UTF8
Get-Content -Raw -Encoding UTF8 -Path $sqlFile | & $script:MySqlExe -u root "-p$DbPassword" 2>$null | Out-Null
if ($LASTEXITCODE -ne 0) { Fail "Falha ao importar o SQL." }
Write-Ok "Banco tdsppi e tabelas prontos."

# ------------------------------------------------------------------- npm ---
Write-Info "Instalando dependencias do Node (mysql2)..."
Push-Location $script:ProjDir
try {
    if (-not (Test-Path 'package.json')) { npm init -y | Out-Null }
    npm install --no-fund --no-audit | Out-Host
    if ($LASTEXITCODE -ne 0) { throw "npm install retornou codigo $LASTEXITCODE" }
    node -e "require.resolve('mysql2/promise')" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "mysql2 nao resolve" }
} catch {
    Pop-Location
    Fail "Falha no npm install: $_"
}
Pop-Location
Write-Ok "Dependencias do Node instaladas."

# ---------------------------------------------------------------- teste ----
if (-not $NoTest) {
    Write-Info "Subindo o app.js para teste..."
    $outLog = Join-Path $env:TEMP 'estagio-app-out.log'
    $errLog = Join-Path $env:TEMP 'estagio-app-err.log'
    $proc = Start-Process -FilePath 'node' -ArgumentList 'app.js' `
                -WorkingDirectory $script:ProjDir `
                -RedirectStandardOutput $outLog -RedirectStandardError $errLog `
                -PassThru -WindowStyle Hidden
    Start-Sleep -Seconds 2

    $failed = $false
    try {
        $resp = Invoke-WebRequest -Uri 'http://localhost:3000/' -UseBasicParsing -TimeoutSec 10
        Write-Ok "Servidor respondeu HTTP $($resp.StatusCode) em http://localhost:3000/"
    } catch {
        $failed = $true
        Write-Warn "Servidor nao respondeu: $($_.Exception.Message)"
        if (Test-Path $errLog) { Get-Content $errLog -Tail 15 | Out-Host }
        if (Test-Path $outLog) { Get-Content $outLog -Tail 15 | Out-Host }
    } finally {
        if ($proc -and -not $proc.HasExited) { Stop-Process -Id $proc.Id -Force }
    }
    if ($failed) { Fail "O servidor nao abriu corretamente." }
}

Write-Host ""
Write-Ok "Tudo pronto."
Write-Host "  Iniciar o servidor:  cd `"$($script:ProjDir)`"; npm start"
Write-Host "  Endereco:            http://localhost:3000"
