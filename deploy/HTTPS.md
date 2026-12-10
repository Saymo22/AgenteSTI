# HTTPS com nginx na frente do Waitress — STI Command Center

Este guia explica como colocar o servidor STI atrás de um nginx com TLS, mantendo
agentes antigos funcionando em HTTP na porta 5000.

## Visão geral da arquitetura

```
                          HTTPS (443)          HTTP (5000)
   Navegador / Agente novo  ============>  nginx  ============>  Waitress 127.0.0.1:5001
   Agente antigo (HTTP)  ============================>  Waitress 0.0.0.0:5000
```

- **Porta 443 (HTTPS):** painel web e agentes novos. Atendida pelo nginx.
- **Porta 5000 (HTTP):** agentes antigos que não suportam HTTPS. Atendida direto pelo Waitress.
- **Porta 5001 (HTTP, localhost):** apenas para o nginx. Configurável via `STI_SECONDARY_PORT`.

## Pré-requisitos

- Debian 12 (ou similar) com `nginx` instalado:
  ```
  apt-get update && apt-get install -y nginx
  ```
- Certificado TLS para o domínio/IP do servidor (CA interna ou autoassinado).
- Variável `STI_TRUSTED_PROXIES` configurada com o IP do nginx (ex.: `127.0.0.1`).

## 1. Gerar o certificado

### Opção A — Autoassinado (testes / piloto)

```
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout /etc/ssl/private/agente-sti.key \
  -out /etc/ssl/certs/agente-sti.pem \
  -subj "/CN=agente-sti.local"
```

### Opção B — CA interna

Use o certificado e a chave emitidos pela sua CA interna. Ajuste os caminhos em
`deploy/nginx/agente-sti.conf`.

## 2. Instalar o nginx

Copie o exemplo de configuração:

```
cp deploy/nginx/agente-sti.conf /etc/nginx/sites-available/agente-sti
ln -sf /etc/nginx/sites-available/agente-sti /etc/nginx/sites-enabled/
```

Ajuste:
- `server_name` para o DNS/IP real do servidor.
- Caminhos de `ssl_certificate` e `ssl_certificate_key`.

Remova o site default do nginx se houver conflito na porta 443:

```
rm -f /etc/nginx/sites-enabled/default
```

Teste e recarregue:

```
nginx -t
systemctl reload nginx
```

## 3. Configurar variáveis de ambiente do servidor

Crie/edite `sti-config.json` (ou exporte as variáveis):

```json
{
  "STI_HOST": "0.0.0.0",
  "STI_TRUSTED_PROXIES": "127.0.0.1",
  "STI_SECONDARY_PORT": "5001",
  "STI_HTTPS": "true",
  "STI_ADMIN_PASSWORD": "...",
  "STI_AGENT_TOKEN": "...",
  "STI_SECRET_KEY": "..."
}
```

- `STI_HOST`: interface da porta legada do Waitress. Use `0.0.0.0` para que os agentes antigos alcancem diretamente a porta 5000; a porta secundária do nginx continua limitada a `127.0.0.1`.
- `STI_TRUSTED_PROXIES`: IP(s) do nginx. O Waitress só aceita `X-Forwarded-For` vindo desses IPs.
- `STI_SECONDARY_PORT`: porta secundária do Waitress (padrão `5001`), usada apenas pelo nginx.
- `STI_HTTPS`: quando `true`, o cookie de sessão fica `Secure` e o servidor adiciona `Strict-Transport-Security`.

**Aviso:** com `STI_HTTPS=true`, o login pela porta 5000 em HTTP deixa de funcionar
(cookie `Secure` não é enviado sobre HTTP). Acesse o painel sempre via HTTPS.

## 4. Reiniciar o servidor STI

Reinicie o processo do servidor (Waitress) para ler as novas variáveis.

## 5. Teste com curl

```
curl -k https://localhost/healthz
# esperado: ok

curl -k -c cookies.txt -d "password=SUA_SENHA" https://localhost/login
# esperado: redirecionamento 302 para /

curl -k -b cookies.txt https://localhost/
# esperado: página do painel (200)
```

## 6. Migração dos agentes (sem alterar código do agente)

No `sti-config.json` de cada estação, troque:

- `STI_SERVER_PORT` para `443`
- `STI_USE_HTTPS` para `true`

**Importante:** o agente usa a biblioteca Python `requests`, que confia no pacote
`certifi` e **não** no repositório de certificados do Windows. Com uma CA
interna/autoassinada, o agente vai recusar o certificado do servidor.

Alternativa sem mexer no agente: defina a variável de ambiente de sistema
`REQUESTS_CA_BUNDLE` apontando para o `.pem` da sua CA e reinicie o serviço
`STIAgente`:

```
setx REQUESTS_CA_BUNDLE "C:\caminho\para\ca-bundle.pem"
# depois reinicie o serviço STIAgente
```

Recomendação: teste primeiro em **1 estação piloto** e só então distribua para o
restante da frota.

## 7. Reverter (remover HTTPS)

1. Remova `STI_TRUSTED_PROXIES`, `STI_SECONDARY_PORT` e `STI_HTTPS` do `sti-config.json`.
2. Desligue o nginx (`systemctl stop nginx`).
3. Reinicie o servidor STI. Ele volta a escutar apenas na porta 5000 (HTTP).

## Arquivos relacionados

- `deploy/nginx/agente-sti.conf` — exemplo de configuração do nginx.
- `sti/servidor/app.py` — `main()` com `trusted_proxy` e porta secundária; `security_headers()` com HSTS condicional.
- `sti/comum/releases.py` — `MAX_BUNDLE` (220 MB), usado para `client_max_body_size`.
