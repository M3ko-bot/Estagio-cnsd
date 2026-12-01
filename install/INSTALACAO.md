# Instalação

Scripts que instalam **tudo** que o projeto precisa e deixam o banco pronto:

| Dependência | Linux | Windows |
|---|---|---|
| Node.js + npm | `nodejs`, `npm` (apt/dnf/yum/pacman/zypper) | `OpenJS.NodeJS.LTS` (winget/choco) |
| Servidor de banco | `mariadb-server` (fallback `mysql-server`) | `MariaDB.Server` (winget/choco) |
| Driver Node | `npm install` → `mysql2` | `npm install` → `mysql2` |
| Banco `tdsppi` + tabelas | `criar-banco.sql` | `criar-banco.sql` |

Os scripts são **idempotentes**: podem ser rodados de novo sem quebrar nada.

---

## Linux

```bash
chmod +x instalar.sh
sudo ./instalar.sh
```

Para instalar e já testar se o servidor sobe:

```bash
sudo ./instalar.sh --testar
```

O script detecta o gerenciador de pacotes (apt, dnf, yum, pacman, zypper), liga o
serviço do banco, espera a porta 3306, define a senha do root como `root`,
importa o SQL e roda o `npm install`.

## Windows

Dê duplo clique em **`instalar.cmd`** (ele mesmo pede elevação), ou abra o
PowerShell **como Administrador** e rode:

```powershell
powershell -ExecutionPolicy Bypass -File .\instalar.ps1
```

Opções:

```powershell
# não subir o servidor no final
powershell -ExecutionPolicy Bypass -File .\instalar.ps1 -NoTest

# outra senha para o root (lembre de ajustar controle/bancoDAO.js)
powershell -ExecutionPolicy Bypass -File .\instalar.ps1 -DbPassword "minhaSenha"
```

Requisito: `winget` (Windows 10 1809+/11) ou `choco`. Se nenhum existir, o
script avisa e pede a instalação manual.

---

## Depois de instalar

```bash
npm start          # sobe o app em http://localhost:3000
```

Credenciais usadas por `controle/bancoDAO.js`:

```
host: localhost   porta: 3306
user: root        senha: root
banco: tdsppi
```

Se quiser outra senha, mude no banco **e** em `controle/bancoDAO.js`.

## Problemas comuns

- **`ECONNREFUSED` / HTTP 500** → o banco não está rodando. Linux:
  `sudo systemctl start mariadb`. Windows: `Start-Service MariaDB`.
- **`Access denied for user 'root'`** → a senha do root é diferente de `root`.
  Rode de novo com `-DbPassword` (Windows) ou ajuste `DB_PASS` no `instalar.sh`.
- **Porta 3306 ocupada** → já existe outro MySQL/MariaDB na máquina; aponte o
  `bancoDAO.js` para ele em vez de instalar outro.
