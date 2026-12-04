#!/usr/bin/env bash
#
# Instala todas as dependências do projeto (Linux).
#
#   sudo ./instalar.sh          # instala tudo e prepara o banco
#   sudo ./instalar.sh --testar # instala e ainda sobe o app para conferir
#
# O que faz:
#   1. Instala Node.js, npm e o servidor MariaDB (via apt/dnf/yum/pacman/zypper)
#   2. Liga o serviço do banco e espera a porta 3306
#   3. Define a senha do root como "root" (igual ao bancoDAO.js)
#   4. Importa o criar-banco.sql (banco `cnsd manutencoes` + tabelas)
#   5. Roda o npm install (mysql2)
#
set -u
set -o pipefail

# Binários do banco (mariadbd, mysqld) moram em /usr/sbin, que normalmente
# não está no PATH de usuários comuns.
export PATH="$PATH:/usr/local/sbin:/usr/sbin:/sbin"

PROJ_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# Sobe até achar a raiz do projeto (app.js), funcionando tanto na raiz
# quanto dentro da pasta install/.
while [ "$PROJ_DIR" != "/" ] && [ ! -f "$PROJ_DIR/app.js" ]; do
  PROJ_DIR="$(dirname "$PROJ_DIR")"
done
[ -f "$PROJ_DIR/app.js" ] || PROJ_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DB_USER="root"
DB_PASS="root"
DB_PORT="3306"
LOG_FILE="${TMPDIR:-/tmp}/estagio-instalacao.log"
RUN_TEST=0

for arg in "$@"; do
  case "$arg" in
    --testar|--test) RUN_TEST=1 ;;
    -h|--help)
      sed -n '2,16p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'
      exit 0
      ;;
    *) echo "Opção desconhecida: $arg (use --help)"; exit 2 ;;
  esac
done

# ---------------------------------------------------------------- saída -----
if [ -t 1 ]; then
  C_RED=$'\033[31m'; C_GRN=$'\033[32m'; C_YEL=$'\033[33m'
  C_BLU=$'\033[34m'; C_RST=$'\033[0m'
else
  C_RED=""; C_GRN=""; C_YEL=""; C_BLU=""; C_RST=""
fi

info() { echo "${C_BLU}[info]${C_RST} $*"; }
ok()   { echo "${C_GRN}[ ok ]${C_RST} $*"; }
warn() { echo "${C_YEL}[aviso]${C_RST} $*"; }
die()  { echo "${C_RED}[erro]${C_RST} $*" >&2; exit 1; }

# ---------------------------------------------------------------- sudo ------
SUDO=""
if [ "$(id -u)" -ne 0 ]; then
  command -v sudo >/dev/null 2>&1 || die "Rode como root ou instale o sudo."
  SUDO="sudo"
  info "Será pedida a senha do sudo."
fi

# Se o script foi chamado com sudo, o npm deve rodar como o usuário real.
NPM_USER=""
if [ "$(id -u)" -eq 0 ] && [ -n "${SUDO_USER:-}" ] && [ "$SUDO_USER" != "root" ]; then
  NPM_USER="$SUDO_USER"
fi

# ------------------------------------------------------- gerenciador -------
PM=""
detect_pm() {
  if command -v apt-get >/dev/null 2>&1; then PM="apt"
  elif command -v dnf     >/dev/null 2>&1; then PM="dnf"
  elif command -v yum     >/dev/null 2>&1; then PM="yum"
  elif command -v pacman  >/dev/null 2>&1; then PM="pacman"
  elif command -v zypper  >/dev/null 2>&1; then PM="zypper"
  else PM=""
  fi
}

pkg_install() {
  # $1 = pacotes
  case "$PM" in
    apt)
      $SUDO apt-get update -y
      DEBIAN_FRONTEND=noninteractive $SUDO apt-get install -y "$@"
      ;;
    dnf)    $SUDO dnf install -y "$@" ;;
    yum)    $SUDO yum install -y "$@" ;;
    pacman) $SUDO pacman -Sy --noconfirm --needed "$@" ;;
    zypper) $SUDO zypper --non-interactive install "$@" ;;
    *)      die "Nenhum gerenciador de pacotes suportado encontrado." ;;
  esac
}

# ------------------------------------------------------------ node/npm -----
info "Verificando Node.js e npm..."
NEED_NODE=0
command -v node >/dev/null 2>&1 || NEED_NODE=1
command -v npm  >/dev/null 2>&1 || NEED_NODE=1

if [ "$NEED_NODE" -eq 1 ]; then
  detect_pm
  info "Instalando Node.js e npm (gerenciador: ${PM:-desconhecido})..."
  pkg_install nodejs npm || die "Falha ao instalar Node.js/npm."
fi
command -v node >/dev/null 2>&1 || die "Node.js não encontrado após a instalação."
command -v npm  >/dev/null 2>&1 || die "npm não encontrado após a instalação."
ok "Node $(node -v) / npm $(npm -v)"

# ------------------------------------------------------------- mariadb -----
info "Verificando servidor MariaDB/MySQL..."
NEED_DB=0
db_installed() {
  command -v mariadbd >/dev/null 2>&1 || command -v mysqld >/dev/null 2>&1 \
    || [ -x /usr/sbin/mariadbd ] || [ -x /usr/sbin/mysqld ] \
    || systemctl list-unit-files 2>/dev/null | grep -qiE '^(mariadb|mysql)\.service' \
    || dpkg -l 2>/dev/null | grep -qE '^ii +(mariadb-server|mysql-server)' \
    || rpm -q mariadb-server >/dev/null 2>&1 || rpm -q mysql-server >/dev/null 2>&1
}
db_installed || NEED_DB=1
if [ "$NEED_DB" -eq 1 ]; then
  detect_pm
  info "Instalando servidor de banco de dados (gerenciador: ${PM:-desconhecido})..."
  if [ "$PM" = "apt" ]; then
    # MariaDB é o alvo; se não existir no repositório, tenta MySQL.
    if ! pkg_install mariadb-server; then
      warn "mariadb-server indisponível, tentando mysql-server..."
      pkg_install mysql-server || die "Falha ao instalar o servidor de banco."
    fi
  else
    pkg_install mariadb-server || die "Falha ao instalar o servidor de banco."
  fi
fi

# -------------------------------------------------------------- serviço ----
info "Ligando o serviço do banco..."
if command -v systemctl >/dev/null 2>&1; then
  $SUDO systemctl enable --now mariadb >/dev/null 2>&1 \
    || $SUDO systemctl enable --now mysql   >/dev/null 2>&1 \
    || warn "Não consegui habilitar via systemctl; tentando service..."
fi
if ! { command -v systemctl >/dev/null 2>&1 && $SUDO systemctl is-active --quiet mariadb; } \
   && ! { command -v systemctl >/dev/null 2>&1 && $SUDO systemctl is-active --quiet mysql; }; then
  $SUDO service mariadb start >/dev/null 2>&1 \
    || $SUDO service mysql start >/dev/null 2>&1 \
    || warn "Serviço não iniciou automaticamente."
fi

info "Aguardando a porta ${DB_PORT}..."
for _ in $(seq 1 30); do
  if (exec 3<>"/dev/tcp/127.0.0.1/${DB_PORT}") 2>/dev/null; then
    exec 3<&- 2>/dev/null
    break
  fi
  sleep 1
done
if ! (exec 3<>"/dev/tcp/127.0.0.1/${DB_PORT}") 2>/dev/null; then
  die "A porta ${DB_PORT} não abriu. Veja: journalctl -u mariadb"
fi
exec 3<&- 2>/dev/null
ok "Banco ouvindo em 127.0.0.1:${DB_PORT}"

# --------------------------------------------------------------- cliente ---
if command -v mariadb >/dev/null 2>&1; then
  MYSQL="mariadb"
elif command -v mysql >/dev/null 2>&1; then
  MYSQL="mysql"
else
  die "Cliente mariadb/mysql não encontrado."
fi

# --------------------------------------------------------------- senha -----
info "Configurando a senha do root..."
if $MYSQL -u "$DB_USER" -e "SELECT 1" >/dev/null 2>&1; then
  $MYSQL -u "$DB_USER" <<SQL || die "Falha ao definir a senha do root."
ALTER USER 'root'@'localhost' IDENTIFIED BY '${DB_PASS}';
FLUSH PRIVILEGES;
SQL
  ok "Senha do root definida."
elif $MYSQL -u "$DB_USER" -p"$DB_PASS" -e "SELECT 1" >/dev/null 2>&1; then
  ok "Senha do root já estava configurada."
else
  die "Não consegui autenticar como root (nem sem senha, nem com '${DB_PASS}')."
fi

# ----------------------------------------------------------------- banco ---
[ -f "$PROJ_DIR/criar-banco.sql" ] || die "Arquivo criar-banco.sql não encontrado em $PROJ_DIR."
info "Importando criar-banco.sql..."
$MYSQL -u "$DB_USER" -p"$DB_PASS" < "$PROJ_DIR/criar-banco.sql" \
  || die "Falha ao importar o SQL."
ok "Banco `cnsd manutencoes` e tabelas prontos."

# ------------------------------------------------------------------- npm ---
info "Instalando dependências do Node (mysql2)..."
cd "$PROJ_DIR" || die "Não consegui entrar em $PROJ_DIR."
[ -f package.json ] || npm init -y >/dev/null 2>&1

if [ -n "$NPM_USER" ]; then
  # Evita node_modules com dono root.
  $SUDO -u "$NPM_USER" bash -lc "cd \"$PROJ_DIR\" && npm install --no-fund --no-audit" \
    || die "npm install falhou."
else
  npm install --no-fund --no-audit || die "npm install falhou."
fi
node -e "require.resolve('mysql2/promise')" >/dev/null 2>&1 \
  || die "mysql2 não foi instalado corretamente."
ok "Dependências do Node instaladas."

# ---------------------------------------------------------------- teste ----
if [ "$RUN_TEST" -eq 1 ]; then
  info "Subindo o app.js para teste..."
  node "$PROJ_DIR/app.js" >"$LOG_FILE" 2>&1 &
  SRV_PID=$!
  sleep 2

  CODE=$(node -e "
    const http = require('http');
    http.get('http://localhost:3000/', r => { console.log(r.statusCode); process.exit(0); })
        .on('error', () => { console.log('000'); process.exit(0); });
  " 2>/dev/null)

  kill "$SRV_PID" >/dev/null 2>&1
  wait "$SRV_PID" 2>/dev/null

  if [ "$CODE" = "200" ]; then
    ok "Servidor respondeu HTTP 200 em http://localhost:3000/"
  else
    warn "Servidor respondeu HTTP ${CODE}. Log: $LOG_FILE"
    tail -n 15 "$LOG_FILE" 2>/dev/null
    exit 1
  fi
fi

echo
ok "Tudo pronto."
echo "  Iniciar o servidor:  cd \"$PROJ_DIR\" && npm start"
echo "  Endereço:            http://localhost:3000"
