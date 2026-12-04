# Instalação

Scripts que instalam **tudo** que o projeto precisa e deixam o banco pronto.
Ficam em `install/` e funcionam a partir de lá ou da raiz do projeto.

| Dependência | Linux | Windows |
|---|---|---|
| Node.js + npm | `nodejs`, `npm` (apt/dnf/yum/pacman/zypper) | `OpenJS.NodeJS.LTS` (winget/choco) |
| Servidor de banco | `mariadb-server` (fallback `mysql-server`) | `MariaDB.Server` (winget/choco) |
| Serviço do Windows | systemd (automático) | criado via `SERVICENAME` no MSI |
| Driver Node | `npm install` → `mysql2` | `npm install` → `mysql2` |
| Banco `cnsd manutencoes` + tabelas | `criar-banco.sql` | `criar-banco.sql` |

Os scripts são **idempotentes**: podem ser rodados de novo sem quebrar nada.

---

## Linux

```bash
cd install
chmod +x instalar.sh
sudo ./instalar.sh
```

Para instalar e já testar se o servidor sobe:

```bash
sudo ./instalar.sh --testar
```

## Windows

Dê duplo clique em **`install\instalar.cmd`** (ele mesmo pede elevação), ou abra
o PowerShell **como Administrador** e rode:

```powershell
powershell -ExecutionPolicy Bypass -File .\install\instalar.ps1
```

Opções:

```powershell
# não subir o servidor no final
... -NoTest

# não perguntar nada ao reparar/reinstalar o MariaDB
... -Force

# outra senha/porta/serviço para o root (lembre de ajustar controle/bancoDAO.js)
... -DbPassword "minhaSenha" -DbPort 3307 -DbService "MariaDB"
```

Requisito: `winget` (Windows 10 1809+/11) ou `choco`. Se nenhum existir, o
script avisa e pede a instalação manual.

### Problema conhecido: winget não cria o serviço do MariaDB

O pacote `MariaDB.Server` do winget instala o MSI em modo silencioso **sem**
passar a propriedade `SERVICENAME`. A documentação da MariaDB é explícita:

> `SERVICENAME` — Name of the Windows service. **A service is not created if
> this value is empty.**

Resultado: o MariaDB fica instalado, mas não existe serviço nenhum, e qualquer
tentativa de ligar/esperar a porta 3306 falha. O script já contorna isso:

1. Instala o MSI com `--override "/qn SERVICENAME=MariaDB PASSWORD=... PORT=..."`
   para que o serviço seja criado corretamente.
2. Se detectar que o MariaDB já está instalado **sem** serviço (instalação
   anterior feita pelo winget), oferece reinstalar com as propriedades certas.
   Com `-Force` ele faz isso sem perguntar.

**Atenção:** essa reinstalação apaga os dados do banco (o MSI roda com
`CLEANUPDATA=1` por padrão). Em máquina de desenvolvimento é o esperado.

Para conferir manualmente:

```powershell
Get-Service MariaDB
sc.exe qc MariaDB
```

---

## Depois de instalar

```bash
npm start          # sobe o app em http://localhost:3000
```

Credenciais usadas por `controle/bancoDAO.js`:

```
host: localhost   porta: 3306
user: root        senha: root
banco: cnsd manutencoes
```

Se quiser outra senha, mude no banco **e** em `controle/bancoDAO.js`.

## Problemas comuns

- **`ECONNREFUSED` / HTTP 500** → o banco não está rodando. Linux:
  `sudo systemctl start mariadb`. Windows: `Start-Service MariaDB`.
- **"serviço não encontrado" no Windows** → é o problema do winget descrito
  acima; rode o script de novo com `-Force`.
- **`Access denied for user 'root'`** → a senha do root é diferente de `root`.
  Rode de novo com `-DbPassword` (Windows) ou ajuste `DB_PASS` no `instalar.sh`.
- **Porta 3306 ocupada** → já existe outro MySQL/MariaDB na máquina; aponte o
  `bancoDAO.js` para ele em vez de instalar outro.
