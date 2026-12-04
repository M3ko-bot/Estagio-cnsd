<#
.SYNOPSIS
    Instala todas as dependências do projeto no Windows.

.DESCRIPTION
    1. Instala Node.js LTS (winget ou choco) se não existir
    2. Instala o servidor MariaDB JÁ COM O SERVIÇO DO WINDOWS
    3. Liga o serviço e espera a porta 3306
    4. Define a senha do root como "root" (igual ao bancoDAO.js)
    5. Importa o criar-banco.sql (banco `cnsd manutencoes` + tabelas)
    6. Roda o npm install (mysql2)
    7. Sobe o app.js e confere se responde HTTP 200

    PRECISA SER EXECUTADO COMO ADMINISTRADOR.

    Pode ser rodado de dentro da pasta install/ ou da raiz do projeto.

.PARAMETER Force
    Não pergunta nada. Usado para reparar/reinstalar o MariaDB sem confirmação
    (ATENÇÃO: a reinstalação apaga os dados do banco).

.PARAMETER NoTest
    Não sobe o servidor no final.

.EXAMPLE
    powershell -ExecutionPolicy Bypass -File .\instalar.ps1

.EXAMPLE
    powershell -ExecutionPolicy Bypass -File .\instalar.ps1 -Force
#>
#Requires -Version 5.1
[CmdletBinding()]
param(
    [string]$DbPassword = 'root',
    [int]   $DbPort     = 3306,
    [string]$DbService  = 'MariaDB',
    [switch]$NoTest,
    [switch]$Force
)

$ErrorActionPreference = 'Stop'

# ------------------------------------------------------- diretórios --------
# Sobe a partir da pasta do script até achar a raiz do projeto (app.js).
$script:ScriptDir = $PSScriptRoot
$probe = $script:ScriptDir
while ($probe -and -not (Test-Path (Join-Path $probe 'app.js'))) {
    $parent = Split-Path -Parent $probe
    if (-not $parent -or $parent -eq $probe) { break }
    $probe = $parent
}
if ($probe -and (Test-Path (Join-Path $probe 'app.js'))) {
    $script:ProjDir = $probe
} else {
    $script:ProjDir = Split-Path -Parent $script:ScriptDir
}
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

function Get-DbService {
    foreach ($n in @($DbService, 'MariaDB*', 'MySQL*')) {
        $s = Get-Service -Name $n -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($s) { return $s }
    }
    return $null
}

# O pacote MariaDB.Server do winget usa o MSI em modo silencioso SEM passar
# SERVICENAME, e o MSI da MariaDB NAO cria servico quando SERVICENAME esta
# vazio. Por isso instalamos com --override para levar as propriedades certas.
function Install-MariaDB {
    param([switch]$ForceReinstall)

    $props = "SERVICENAME=$DbService PASSWORD=$DbPassword PORT=$DbPort UTF8=1"

    if (Get-Command winget -ErrorAction SilentlyContinue) {
        $wgArgs = @(
            'install', '--id', 'MariaDB.Server', '-e', '--source', 'winget',
            '--accept-source-agreements', '--accept-package-agreements',
            '--override', "/qn $props"
        )
        if ($ForceReinstall) { $wgArgs += '--force' }
        Write-Info "Instalando MariaDB (servico '$DbService', porta $DbPort)..."
        & winget @wgArgs | Out-Host
        return
    }
    if (Get-Command choco -ErrorAction SilentlyContinue) {
        Write-Info "Instalando MariaDB via choco..."
        choco install mariadb -y --no-progress | Out-Host
        return
    }
    Fail "Nem winget nem choco estao disponiveis. Instale o MariaDB manualmente."
}

function Wait-DbService {
    param([int]$TimeoutSeconds = 60)
    $sw = [Diagnostics.Stopwatch]::StartNew()
    while ($sw.Elapsed.TotalSeconds -lt $TimeoutSeconds) {
        $s = Get-DbService
        if ($s) { return $s }
        Start-Sleep -Seconds 1
    }
    return $null
}

Write-Info "Verificando servidor MariaDB/MySQL..."
$script:MySqlExe = Find-MySqlExe
$svc = Get-DbService

if (-not $script:MySqlExe -and -not $svc) {
    Install-MariaDB
    Update-SessionPath
    $script:MySqlExe = Find-MySqlExe
    $svc = Wait-DbService -TimeoutSeconds 30
}

# Instalado, mas sem servico: exatamente o que o winget faz por padrao.
if ($script:MySqlExe -and -not $svc) {
    Write-Warn "O MariaDB esta instalado, mas o servico do Windows nao foi criado."
    Write-Warn "Isso acontece porque o winget instala o MSI sem a propriedade SERVICENAME."
    Write-Warn "Vou reinstalar com o servico correto. ATENCAO: isso apaga os dados do banco."
    if (-not $Force) {
        $ans = Read-Host "Continuar? (s/N)"
        if ($ans -notmatch '^[sSyY]') {
            Fail "Abortado. Rode com -Force para fazer sem perguntar."
        }
    }

    if (Get-Command winget -ErrorAction SilentlyContinue) {
        Write-Info "Removendo a instalacao atual do MariaDB..."
        & winget uninstall --id 'MariaDB.Server' -e --silent --accept-source-agreements 2>$null | Out-Host
        Start-Sleep -Seconds 2
    }
    Install-MariaDB -ForceReinstall
    Update-SessionPath
    $script:MySqlExe = Find-MySqlExe
    $svc = Wait-DbService -TimeoutSeconds 90
}

if (-not $svc) {
    Fail "O servico '$DbService' nao existe. Verifique services.msc ou instale o MariaDB pelo instalador grafico (marcando 'Install as service')."
}
if (-not $script:MySqlExe) {
    $script:MySqlExe = Find-MySqlExe
}
if (-not $script:MySqlExe) {
    Fail "Cliente mariadb/mysql nao encontrado. Instale o MariaDB manualmente e rode o script de novo."
}
Write-Ok "Cliente do banco: $script:MySqlExe"
Write-Ok "Servico: $($svc.Name)"

# ------------------------------------------------------------- servico -----
Write-Info "Ligando o servico do banco..."
try { Set-Service -Name $svc.Name -StartupType Automatic }
catch { Write-Warn "Nao consegui marcar o servico como automatico: $($_.Exception.Message)" }

$svc.Refresh()
if ($svc.Status -ne 'Running') {
    try {
        Start-Service -Name $svc.Name -ErrorAction Stop
        (Get-Service -Name $svc.Name).WaitForStatus('Running', [TimeSpan]::FromSeconds(90))
    } catch {
        $cur = (Get-Service -Name $svc.Name -ErrorAction SilentlyContinue)
        Write-Warn "Falha ao iniciar '$($svc.Name)': $($_.Exception.Message)"
        if ($cur) { Write-Warn "Status atual: $($cur.Status)" }

        $installRoot = Split-Path -Parent (Split-Path -Parent $script:MySqlExe)
        $errLog = Get-ChildItem -Path (Join-Path $installRoot 'data') -Filter '*.err' -ErrorAction SilentlyContinue |
                  Sort-Object LastWriteTime -Descending | Select-Object -First 1
        if ($errLog) {
            Write-Warn "Ultimas linhas de $($errLog.FullName):"
            Get-Content $errLog.FullName -Tail 20 | Out-Host
        }
        Fail "O servico do banco nao iniciou."
    }
}
Write-Ok "Servico '$($svc.Name)' rodando."

Write-Info "Aguardando a porta $DbPort..."
$sw = [Diagnostics.Stopwatch]::StartNew()
$up = $false
while ($sw.Elapsed.TotalSeconds -lt 90) {
    try {
        $tcp = New-Object Net.Sockets.TcpClient
        $tcp.Connect('127.0.0.1', $DbPort)
        $tcp.Close()
        $up = $true
        break
    } catch {
        Start-Sleep -Milliseconds 500
    }
}
if (-not $up) {
    Fail "A porta $DbPort nao abriu. Veja o log do servico em services.msc > $($svc.Name)."
}
Write-Ok "Banco ouvindo em 127.0.0.1:$DbPort"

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
        $detail = (& $script:MySqlExe -u root "-p$DbPassword" -e "SELECT 1" 2>&1 | Out-String).Trim()
        Fail "Nao consegui autenticar como root. Detalhe do banco: $detail"
    }
}

# ----------------------------------------------------------------- banco ---
$sqlFile = Join-Path $script:ProjDir 'criar-banco.sql'
if (-not (Test-Path $sqlFile)) { Fail "Arquivo criar-banco.sql nao encontrado em $($script:ProjDir)." }

Write-Info "Importando criar-banco.sql..."
$OutputEncoding = [System.Text.Encoding]::UTF8
Get-Content -Raw -Encoding UTF8 -Path $sqlFile | & $script:MySqlExe -u root "-p$DbPassword" 2>$null | Out-Null
if ($LASTEXITCODE -ne 0) { Fail "Falha ao importar o SQL." }
Write-Ok "Banco `cnsd manutencoes` e tabelas prontos."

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
    $errLogT = Join-Path $env:TEMP 'estagio-app-err.log'
    $proc = Start-Process -FilePath 'node' -ArgumentList 'app.js' `
                -WorkingDirectory $script:ProjDir `
                -RedirectStandardOutput $outLog -RedirectStandardError $errLogT `
                -PassThru -WindowStyle Hidden
    Start-Sleep -Seconds 2

    $failed = $false
    try {
        $resp = Invoke-WebRequest -Uri "http://localhost:3000/" -UseBasicParsing -TimeoutSec 10
        Write-Ok "Servidor respondeu HTTP $($resp.StatusCode) em http://localhost:3000/"
    } catch {
        $failed = $true
        Write-Warn "Servidor nao respondeu: $($_.Exception.Message)"
        if (Test-Path $errLogT) { Get-Content $errLogT -Tail 15 | Out-Host }
        if (Test-Path $outLog)  { Get-Content $outLog  -Tail 15 | Out-Host }
    } finally {
        if ($proc -and -not $proc.HasExited) { Stop-Process -Id $proc.Id -Force }
    }
    if ($failed) { Fail "O servidor nao abriu corretamente." }
}

Write-Host ""
Write-Ok "Tudo pronto."
Write-Host "  Iniciar o servidor:  cd `"$($script:ProjDir)`"; npm start"
Write-Host "  Endereco:            http://localhost:3000"
