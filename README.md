# STI Command Center — V3.5.6

Monitoramento e gerenciamento de máquinas Windows, com servidor Flask/Waitress, banco SQLite e agente para os computadores dos usuários.

A [especificação técnica completa em SPEC.md](SPEC.md) registra arquitetura, organização dos arquivos, contratos, instalação, build, atualizações, testes e o estado da entrega 3.5.6.

A rede padrão foi preservada: **10.2.116.0/22**, com os segmentos **116, 117, 118 e 119** no painel. O endereço padrão do servidor nos agentes continua **10.2.116.121:5000**.

## O que esta versão melhora

- Instalador MSI por máquina, com serviço iniciado antes do login e mantido após logoff.
- Releases assinadas, versões dos agentes no painel, distribuição por grupo piloto ou para todos e janela de horário.
- Atualização automática pela comunicação com o servidor STI, com pacote verificado e instalação gerenciada pelo Windows Installer.
- Telemetria validada: nome, usuário, versão do Windows, CPU, RAM, disco, uptime e impressoras.
- Presença da máquina por ping separada da comunicação recente do agente.
- Comandos condicionados às capacidades e à disponibilidade do agente.
- Reentrega de comandos sem confirmação, expiração e registro local de resultados para evitar execução duplicada após falhas.
- Histórico persistente e pesquisa corrigidos; acompanhamento do resultado dos comandos no painel.
- Cadastro por setor, sala e responsável, com filtros combinados, agrupamento e exportação no inventário.
- Escape seguro de atributos HTML, proteção dos CSVs contra fórmulas, limitação de tentativas de login e cabeçalhos de segurança.
- Configuração externa, sem senha ou token embutido nos fontes ou no executável.
- JavaScript/CSS separados e Chart.js 4.5.1 distribuído localmente para funcionar sem CDN. Fontes externas são opcionais; há fontes de fallback.
- Migração aditiva do SQLite: mantém os registros existentes ao acrescentar os novos campos.

## Estrutura

```text
AgenteSTI/
├── app.py                      # Entrada do servidor no PyCharm / WSGI
├── agente.py                   # Entrada do agente Windows
├── preparar_config.py          # Entrada da preparação inicial
├── requirements.txt            # Dependências de execução
├── sti/
│   ├── servidor/
│   │   ├── app.py              # API, scanner, autenticação e fila
│   │   ├── relatorios.py       # Relatórios e exportação
│   │   ├── organizacao.py      # Cadastro administrativo das máquinas
│   │   ├── releases.py         # Publicação e distribuição das atualizações
│   │   ├── templates/          # Páginas HTML
│   │   └── static/             # CSS, JavaScript, imagens e bibliotecas
│   ├── agente/
│   │   ├── cliente.py          # Telemetria e comandos do agente
│   │   ├── instalacao.py       # Validação e preservação da configuração
│   │   ├── msi.py              # Integração com Windows Installer
│   │   └── atualizacao.py      # Download verificado e atualização por MSI
│   └── comum/
│       ├── configuracao.py     # Configuração compartilhada
│       ├── versao.py           # Versão única do agente
│       └── releases.py         # Assinatura e validação dos pacotes
├── scripts/
│   ├── preparar_config.py      # Geração dos arquivos locais
│   ├── chave_release.py        # Preparação da chave de assinatura
│   ├── gerar_release.py        # Build e release assinada
│   └── msi.py                  # Construção do pacote Windows Installer
├── config/
│   └── sti-config.example.json # Exemplo sem credenciais
├── requirements/
│   ├── dev.txt                 # Dependências para build
│   └── windows-lock.txt        # Versões validadas no Windows
├── packaging/
│   └── agente.spec             # Único perfil atual de build do agente
└── tests/                      # Testes Python e JavaScript
```

Os três arquivos de entrada na raiz são pequenos inicializadores; a implementação fica em `sti/`. Isso mantém os nomes usados nas configurações de execução do PyCharm. Os URLs `/static/...` e as rotas do painel permanecem iguais.

O `monitor.db`, o `sti-config.json` do servidor e o `agent-config.json` continuam na raiz local para preservar a instalação existente. O código resolve esses caminhos a partir da raiz do projeto, mesmo quando iniciado de outro diretório. No executável, o JSON continua sendo lido ao lado do `.exe`.

Banco, configurações com segredos, ambiente virtual, cache, `.idea/`, `build/` e `dist/` são locais e ficam fora do versionamento. Os arquivos antigos continuam existindo no histórico Git; o token anteriormente publicado deve ser substituído em todos os agentes.

## Instalar no PyCharm

Use Python **3.12** para reproduzir o ambiente validado nesta entrega. O agente exige Windows e `pywin32`. O backend também contém suporte a ping em Linux, mas a validação desta versão ocorreu em Windows.

1. Abra a pasta do projeto no PyCharm.
2. Configure o interpretador do projeto para um ambiente virtual. Nesta cópia local, foi preparado `.venv\Scripts\python.exe`.
3. Instale `requirements.txt` com esse interpretador. Para gerar executáveis, use `requirements/dev.txt`.
4. Crie configurações de execução separadas para `preparar_config.py`, `app.py` e `agente.py`, com a pasta do projeto como diretório de trabalho.

Pelo terminal PowerShell, uma instalação nova pode ser feita assim:

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

`requirements/windows-lock.txt` registra as versões exatas usadas nos testes e no build Windows/Python 3.12. Para reproduzir o ambiente completo, instale esse arquivo em um ambiente virtual novo. Ele também inclui as ferramentas de build.

## Preparar a configuração

Execute **uma vez** `preparar_config.py`, pelo PyCharm ou pelo terminal:

```powershell
.\.venv\Scripts\python.exe preparar_config.py
```

Ele cria dois arquivos ignorados pelo Git:

- **`sti-config.json`**: configuração do servidor, incluindo senha administrativa, token dos agentes e chave de sessão, gerados aleatoriamente.
- **`agent-config.json`**: configuração para distribuir aos agentes; inclui somente endereço, token e opções do agente, sem senha administrativa ou chave de sessão.

O script não sobrescreve configurações existentes. Na cópia local desta entrega, os dois arquivos já foram gerados. Abra `sti-config.json` no PyCharm para consultar ou editar a senha de login. Confira se `STI_SERVER_IP` em `agent-config.json` corresponde à máquina que executará o servidor.

**Não distribua o `sti-config.json` do servidor aos usuários.** Na primeira instalação MSI, deixe `agent-config.json` ao lado do pacote ou informe seu caminho na janela. Na execução portátil, renomeie uma cópia dele para `sti-config.json` ao lado do executável.

As variáveis de ambiente têm prioridade sobre o JSON. `STI_CONFIG_FILE` permite apontar para outro arquivo. Sem essa variável, o JSON é procurado na raiz do projeto ou junto ao executável empacotado. Não há leitura automática de `.env`.

## Iniciar o servidor

Execute `app.py` no PyCharm ou:

```powershell
.\.venv\Scripts\python.exe app.py
```

O processo valida os segredos, prepara/migra o banco, carrega o inventário, inicia o scanner e serve a aplicação com Waitress. A configuração gerada escuta em `0.0.0.0:5000` para receber os agentes da rede. Acesse pelo IP real do servidor, por exemplo [10.2.116.121:5000](http://10.2.116.121:5000), ou [localmente](http://127.0.0.1:5000).

Permita a porta necessária no firewall para a rede de trabalho. Para manter os dados existentes, o padrão usa `monitor.db` junto de `app.py`. Faça backup antes da primeira atualização. Se for copiar o banco diretamente, pare o servidor; para backup enquanto ele estiver ativo, use a API de backup do SQLite que considere o modo WAL.

### Configuração do servidor

| Chave | Padrão do código | Finalidade |
| --- | --- | --- |
| `STI_ADMIN_PASSWORD` | vazio | Senha administrativa; obrigatória. |
| `STI_AGENT_TOKEN` | vazio | Token compartilhado com os agentes; obrigatório. |
| `STI_SECRET_KEY` | vazio | Assinatura das sessões; obrigatória. |
| `STI_HOST` | `127.0.0.1` | Interface de escuta; o arquivo gerado usa `0.0.0.0`. |
| `STI_PORT` | `5000` | Porta do servidor. |
| `STI_DB_FILE` | `monitor.db` junto ao código | Caminho do SQLite. |
| `NETWORK` | `10.2.116.0/22` | Rede IPv4 autorizada e varrida; limite de 4096 endereços. |
| `SCAN_INTERVAL` | `30` | Pausa após cada varredura, em segundos; mínimo 10. |
| `OFFLINE_THRESHOLD` | `90` | Prazo de presença da máquina e heartbeat do agente; mínimo 30 segundos. |
| `MAX_WORKERS` | `40` | Concorrência dos pings; de 1 a 100. |
| `COMMAND_TTL` | `300` | Prazo de entrega/aceitação do comando, em segundos; mínimo 60. |
| `COMMAND_RUNNING_TTL` | `3600` | Prazo para resultado após aceitação; nunca menor que `COMMAND_TTL`. |
| `STI_HTTPS` | `false` | Marca cookies como Secure quando o acesso ocorre por HTTPS; não configura TLS. |

Use **um único processo** do servidor: o inventário e o scanner ficam em memória. Para WSGI externo, utilize a factory `app:create_app`, com inicialização, em vez de importar `app:app` diretamente. Exemplo: `waitress-serve --call --host=0.0.0.0 --port=5000 app:create_app`.

A duração do ciclo inclui a varredura mais `SCAN_INTERVAL`. Para que um agente seja considerado disponível, seu intervalo de envio deve ser menor que `OFFLINE_THRESHOLD`, com margem para coleta e conexão.

## Executar nas máquinas dos usuários

O agente pode rodar a partir de `agente.py` com as dependências instaladas, ou pelo executável independente:

```powershell
.\.venv\Scripts\python.exe agente.py
```

Para distribuir, use **`dist/releases/3.5.6/STI_Agente_3.5.6.msi`**, acompanhado do **`agent-config.json`** preparado para o seu servidor. Não é necessário instalar Python nas estações.

O MSI 3.5.6 instala o executável em **`%ProgramFiles%\STI\AgentService`** e registra **STIAgente / STI Agente de Monitoramento**, executado como LocalSystem. Inicia automaticamente com o Windows, antes do login, e continua após logoff. Configuração, identidade, diário de comandos, atualizações e logs ficam em **`%ProgramData%\STIService`**, com acesso restrito a SYSTEM e Administradores. A instalação inicial exige autorização administrativa; não precisa da senha do usuário para funcionar.

Para migrar de 3.5.0/3.5.1, inicie o MSI na sessão do usuário da instalação anterior e autorize a elevação. Confira a pasta anterior mostrada pelo instalador (normalmente `%LOCALAPPDATA%\STI\Agent`). O MSI copia a configuração e o UUID para a pasta protegida; não executa o binário antigo como administrador. Na falta da identidade anterior, a migração falha em vez de criar outro cadastro silenciosamente. Preserve `%ProgramData%\STI` e `%LOCALAPPDATA%\STI` até confirmar a migração. O mesmo cadastro no servidor mantém setor, sala e responsável.

Depois que o serviço inicia e a instalação é confirmada, a migração remove o startup anterior somente se o caminho registrado corresponder à pasta escolhida, e encerra as instâncias dessa pasta. Se o perfil estiver indisponível, a limpeza aguarda o carregamento dele. Outras pastas e tarefas/atalhos portáteis não são removidos: confira outras contas e remova esses inícios separadamente. Arquivos e entrada do MSI por usuário antigo são preservados; após validar o serviço, o MSI antigo pode ser desinstalado. Os produtos usam códigos de upgrade separados para evitar desinstalação entre contextos.

Na instalação nova, deixe a pasta de migração vazia e informe `agent-config.json`, ou deixe-o ao lado do MSI. Em atualizações do serviço, a configuração protegida existente tem prioridade. Desinstale por **Aplicativos instalados**; o MSI para e remove o serviço, preservando os dados para reparo/reinstalação. Não copie a pasta de dados nem o UUID para outra máquina.

A 3.5.3 corrige o tratamento de pastas antigas terminadas em barra no MSI. Se o JSON anterior foi apagado, o instalador procura `agent-config.json` ao lado do MSI. Se apagou toda a instalação, confira o cadastro em **Aplicativos instalados** e desinstale/repare pelo Windows; apagar a pasta não remove o produto MSI. Para uma instalação nova, deixe a migração vazia, preservando qualquer `identity.db` restante. Não reutilize a release 3.5.2 com outro conteúdo. O servidor precisa aceitar o protocolo 3 antes da importação.

A 3.5.4 instala também as bibliotecas do agente em `_internal`, dentro da pasta protegida do programa. O serviço carrega o runtime instalado sem extrair bibliotecas para uma pasta temporária a cada execução. O MSI inclui todos esses arquivos; não copie nem execute apenas o EXE isolado. O build executa `--msi-self-test` no executável empacotado para verificar módulos nativos e chave pública antes de gerar a release; esse teste não instala serviço nem envia dados. Os avisos 1721/1722 mostram a etapa, o programa e o caminho do log do Windows Installer. Uma falha real na estação ainda exige examinar esse log.

Se o servidor mudou para `10.2.116.209`, atualize `STI_SERVER_IP` no JSON usado pelo agente, mantendo a porta `5000` e o token. Configurações existentes do serviço têm prioridade: uma atualização de versão não modifica automaticamente o endereço do servidor. A porta SSH de deploy continua definida fora do agente, no alias `agente-sti`.

A 3.5.5 remove a ação `CommitMigration`, identificada no erro 1721 durante o final da instalação. A limpeza passa a ser executada pelo serviço, sem iniciar outro EXE no commit do MSI. Antes de remover o startup antigo, o serviço consulta o estado do Windows Installer e exige o registro MSI por máquina da versão atual, além do serviço em execução. Se o instalador estiver ocupado, o perfil não estiver disponível ou o processo antigo não puder ser encerrado, a limpeza permanece pendente e o monitoramento continua. A instalação não precisa da execução externa que falhou na 3.5.4. Consulte o [estado de execução do Windows Installer documentado pela Microsoft](https://learn.microsoft.com/en-us/windows/win32/msi/-msiexecute-mutex).

A 3.5.6 remove também `ConfigureRecovery` da transação do MSI. O seu log demonstrou que essa ação opcional iniciava o rollback no `InstallFinalize`. A criação, o início e a remoção de `STIAgente` continuam nativos do Windows Installer. Depois de iniciar, o serviço tenta ajustar sua recuperação automática como melhoria; uma política que não permita esse ajuste gera apenas um aviso no log e não interrompe o monitoramento.

Para instalação silenciosa, execute em terminal administrativo com o JSON ao lado do MSI:

```powershell
msiexec.exe /i ".\STI_Agente_3.5.6.msi" /qn /norestart /l*v ".\instalacao-sti.log"
```

Também é possível informar `STI_CONFIGFILE="C:\caminho\agent-config.json"` e, para migração, `STI_LEGACYDIR="C:\Users\usuario\AppData\Local\STI\Agent"`. Nunca passe o token como argumento. `STI_STARTUP` não se aplica ao serviço. O código 0 indica sucesso; 3010 indica reinicialização pendente. O MSI não força reinício. Confira a comunicação no painel; instalar arquivos não comprova que o Endpoint permitiu executá-los.

Os logs ficam em `%ProgramData%\STIService\logs\instalador.log` e `agente_v3_1.log` (nome histórico preservado). Consulte com administrador. `/l*v` grava o log do Windows Installer. O Windows reinicia o serviço após falhas, com intervalo de 60 segundos; paradas manuais e saídas planejadas para atualização não devem acionar recuperação.

Valide em uma estação piloto com Kaspersky ativo: instalação, reinício do Windows, dados antes do login, logoff, mensagens após login e atualização futura. Suspensão, hibernação e desligamento continuam pausando a execução. O teste de internet reflete a conta do serviço, que pode ter acesso/proxy diferente do navegador do usuário. Impressoras instaladas somente no perfil do usuário também podem não aparecer. Agentes por usuário não obtêm automaticamente a autorização administrativa inicial.

## Mensagens, reinicialização e desligamento

Mensagens são recebidas no próximo heartbeat. O serviço envia para uma sessão ativa e aguarda confirmação por até 30 segundos; sem usuário conectado, rejeita o comando. Não exibe janelas na sessão SYSTEM. O nome de usuário vem das sessões do Windows; SYSTEM não aparece como pessoa conectada.

As ações de energia permanecem **desabilitadas por padrão**. Para habilitá-las em uma máquina, configure `STI_ALLOW_POWER_COMMANDS` como `true` no JSON do agente e reinicie-o. O painel habilita os botões somente após receber essa capacidade de um agente com comunicação recente.

Reiniciar/desligar usa a API nativa do Windows, com aviso e prazo de **60 segundos**, sem forçar o fechamento dos aplicativos. Depende das permissões do usuário. O estado `initiated` significa que o Windows aceitou o agendamento; não comprova que a máquina terminou a ação. Aplicativos com alterações pendentes podem impedir a conclusão, conforme a [documentação da Microsoft](https://learn.microsoft.com/en-us/windows/win32/api/winreg/nf-winreg-initiatesystemshutdownw).

O painel acompanha `queued → delivered → accepted → completed/rejected/failed/initiated`. Entregas não aceitas são reenviadas com o mesmo ID. O agente persiste resultados e tenta confirmar novamente sem repetir a ação. Se reiniciar durante uma execução, informa resultado incerto e não reexecuta automaticamente.

Ao exceder o prazo, o job passa para `expired`, libera a fila e registra que a execução não foi confirmada. Confira a máquina antes de reenviar. Nenhum protocolo de confirmação garante conhecer o efeito de uma ação interrompida exatamente durante sua execução.

## Internet das máquinas — agente 3.5.1

O card de cada equipamento mostra **Com internet**, **Acesso limitado**, **Sem acesso confirmado** ou
**Não verificado**, inclusive no modo TV. Os detalhes mostram o horário do último teste, a resposta do ping
externo e a confirmação de navegação. Esse indicador é independente do ping da rede local.

O agente verifica a cada 60 segundos, em segundo plano: um ping para `8.8.8.8` e um GET de
`http://www.msftconnecttest.com/connecttest.txt`, exigindo HTTP 200 e o conteúdo esperado. Esse é o
[teste de conectividade documentado pela Microsoft](https://learn.microsoft.com/en-us/troubleshoot/windows-server/networking/troubleshoot-ncsi-guidance).
Redirecionamentos e páginas de login não confirmam navegação. Nenhum token STI, inventário ou dado do usuário
é enviado aos destinos externos; eles recebem as informações normais de uma conexão de rede, como o IP de saída.

Uma resposta HTTP válida confirma acesso ao destino de teste, mesmo se o ping estiver bloqueado. Somente ping
com resposta indica acesso limitado; a falha dos dois testes indica acesso não confirmado, pois firewalls,
proxies e bloqueios dos próprios destinos também podem interferir. Isso não identifica autenticação no portal
e não garante acesso a todos os sites. Proxies que exijam autenticação específica do navegador podem impedir
o teste do agente.

Amostras com mais de 180 segundos e máquinas sem comunicação recente com o agente aparecem como **Não
verificado**. Enviar a mesma amostra novamente não renova sua idade. O resultado é persistido no servidor.
Agentes antigos continuam compatíveis e aparecem como **Não verificado** até receberem a versão 3.5.1.

Na 3.5.1 a instalação ainda era por usuário. A partir da 3.5.2, use o MSI de serviço e a migração acima. Atualize primeiro o servidor antes de importar a release correspondente.

## Gerar instalador e release

### Build do MSI e da release

No Windows, com **Python 3.12 de 64 bits** (o autor MSI usa `msilib`, removido no Python 3.13):

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements/dev.txt
.\.venv\Scripts\python.exe scripts/gerar_release.py --notes "Instalador e atualização automática do agente."
```

Nesta cópia, a chave de publicação já foi criada em **`.release-keys/agent-signing-key.pem`**, ignorada pelo Git. Guarde uma cópia segura dessa chave na máquina usada para publicar versões. Ela não deve ir para Git, instaladores, estações ou pacotes de release. A chave pública em `sti/comum/release-public-key.pem` é versionada e embutida no agente e no servidor.

Em um projeto novo, sem chaves anteriores, `python scripts/chave_release.py` cria o par inicial sem sobrescrever arquivos existentes. Em outra máquina de desenvolvimento deste projeto, restaure a **mesma chave privada**; gerar outra chave não permite atualizar os agentes já distribuídos. A rotação da confiança exige uma migração própria.

O build gera:

| Arquivo | Uso |
| --- | --- |
| `dist/STI_Agente/` | Pasta do build com EXE e `_internal`; mantenha os arquivos juntos e distribua o MSI para instalar o serviço. |
| `dist/releases/3.5.5/STI_Agente_3.5.5.msi` | Instalação inicial nas estações, sem Python. |
| `dist/releases/3.5.5/STI_Release_3.5.5.sti` | Pacote assinado para importar no painel STI. |
| `dist/releases/3.5.5/manifest.json` | Versão, notas, hashes e assinatura. |


O executável mantém o nome `STI_Agente.exe` entre versões; a versão é definida em `sti/comum/versao.py`. Para gerar a próxima correção, por exemplo `3.5.6`:

```powershell
.\.venv\Scripts\python.exe scripts/gerar_release.py --bump patch --notes "Descrição das correções desta versão."
```

Também são aceitos `--bump minor`, `--bump major` e `--notes-file arquivo.txt`. O incremento altera o fonte da versão; inclua essa alteração no próximo commit. Uma versão importada no servidor é imutável: alterações de código exigem outro número de versão. `dist/` e `build/` permanecem fora do Git.

Os builds são sem console. Para diagnóstico com saída visível, execute o fonte pelo PyCharm. Configurações com credenciais não são embutidas. A assinatura Ed25519 protege o mecanismo de atualização do STI; o build padrão não configura assinatura Authenticode. Para usar um certificado Windows existente, consulte a seção a seguir.

### Assinatura Authenticode no build

O publicador aceita `--sign-cert` com o thumbprint de um certificado de assinatura de código existente no repositório pessoal do Windows, `--signtool` com o caminho do SignTool do Windows SDK e `--timestamp-url` com o servidor RFC 3161 indicado pelo emissor do certificado. Nenhum certificado é criado ou instalado pelo script, e nenhuma chave privada é exportada.

```powershell
.\.venv\Scripts\python.exe scripts/gerar_release.py --sign-cert "THUMBPRINT_DO_CERTIFICADO" --signtool "CAMINHO_DO_SIGNTOOL.exe" --timestamp-url "URL_RFC3161_DO_EMISSOR" --notes "Descrição da versão"
```

Substitua os três valores de exemplo pelos dados reais. O agente é assinado e verificado antes de entrar no MSI; o MSI é assinado e verificado antes da geração dos hashes e do pacote `.sti`. Uma falha ao assinar ou verificar interrompe o build. Sem essas opções, o build continua disponível para desenvolvimento e informa explicitamente que não há assinatura Windows. A assinatura Ed25519 da release é mantida nos dois modos.

Uma assinatura Authenticode não equivale a aprovação do Endpoint e não garante ausência de detecção. O projeto não desativa a proteção, instala certificados de confiança ou recria executáveis removidos pelo antivírus. Antes de distribuir automaticamente em produção, valide instalação, atualização e permanência do agente com a proteção ativa. Uma estação cujo agente foi removido precisa de uma nova instalação aceita pela política da empresa; o servidor não consegue atualizar um processo que não existe.

Referência: [SignTool e verificação Authenticode na documentação da Microsoft](https://learn.microsoft.com/en-us/windows/win32/seccrypto/signtool).

### Distribuir pelo servidor STI

A lista mantém somente as **duas versões de maior número**. Após publicar outra release, o servidor remove os pacotes antigos do disco. A versão liberada na política atual e os alvos com download, instalação ou reinicialização pendente informados na última hora são preservados; a limpeza é repetida nas próximas publicações e ao liberar ou suspender uma distribuição. Os manifestos pequenos continuam no banco para impedir reutilizar uma versão com conteúdo diferente. Essa retenção vale para o servidor STI, sem alterar releases no GitHub nem arquivos locais em `dist/`.

1. Atualize primeiro o servidor, instale as dependências atualizadas (`pip install -r requirements.txt`) e reinicie-o. O upload usa Flask 3.1; a migração do banco é aditiva.
2. Entre no painel e abra **Atualizações**. Importe `STI_Release_3.5.6.sti`; importar não inicia a distribuição.
3. Baixe o instalador pela lista de versões ou use o arquivo local e instale uma vez nas estações com agente antigo. Máquinas descobertas apenas por ping não podem receber instalação remota por este mecanismo.
4. Nas próximas releases, selecione a versão e comece com **Grupo piloto**, escolhendo equipamentos pelo ID permanente. Depois de conferir o resultado, libere para **Todos os agentes**.
5. Opcionalmente, defina início e fim da janela de horário. O painel mostra o horário do servidor; uma janela como `22:00–06:00` atravessa a meia-noite. Sem janela, a oferta pode ocorrer a qualquer horário.
6. Clique em **Liberar atualização** e acompanhe versão instalada, compatibilidade e resultado por estação. **Suspender distribuição** impede novas ofertas; uma atualização já iniciada pode terminar.

A versão disponível é oferecida na resposta ao heartbeat existente. O agente baixa o pacote do próprio servidor STI com autenticação; a estação não precisa acessar GitHub nem consultar outro serviço. Somente instalações compatíveis e com versão inferior recebem a atualização. Agentes executados pelo fonte ou de forma portátil continuam funcionando e aparecem como instalação manual.

Quando o último estado recebido é download, instalação ou atualização concluída, mas não há mais comunicação recente, a tela mostra **Sem confirmação recente**. Ela conserva a última versão e o último resultado como histórico, sem afirmar que o processo continua instalado ou que uma instalação antiga ainda está em andamento. Esse estado tem filtro próprio; não identifica o motivo da perda de comunicação. Logs da estação e eventos do Endpoint continuam necessários para confirmar bloqueio ou remoção.

O serviço usa o protocolo de atualização **3**. Após receber oferta compatível, aguarda comandos pendentes, valida assinatura Ed25519, tamanho e SHA-256 e confere produto, versão e instalação por máquina. Baixa somente do servidor configurado, com autenticação e sem redirecionamentos. Chama `msiexec.exe` e encerra de forma planejada. As tabelas nativas do Windows Installer gerenciam parada, instalação e início do serviço. Não há atualizador STI separado nem troca manual do próprio executável.

A primeira comunicação da nova versão confirma a atualização no painel. Uma falha na transação usa o rollback do Windows Installer; uma falha posterior de execução ou bloqueio do antivírus não é revertida automaticamente. Se o agente não voltar, consulte os logs da estação e faça o reparo manual com um MSI aceito pelo Endpoint. Se o Windows solicitar reinicialização, o estado fica adiado; o MSI não força o reinício.

Os formatos 1 (legado), 2 (MSI por usuário) e 3 (MSI como serviço) são separados. O servidor só oferece releases do protocolo anunciado. O agente 3.5.1 por usuário não recebe a 3.5.2 como atualização silenciosa: exige migração administrativa inicial. Depois dela, atualizações futuras do serviço não dependem de login nem de nova autorização por versão. Não reutilize versões publicadas.

Se um servidor anterior à migração para serviço mostrar **Release inválida ou assinatura não reconhecida** ao importar a 3.5.2/3.5.3, atualize o servidor e reinicie `agente-sti.service`: o validador antigo também usava essa mensagem para rejeitar o formato 3, antes de verificar a assinatura. A correção mantém a chave pública original e aceita os três formatos. O validador atualizado diferencia formato não suportado, chave pública ausente/inválida e assinatura rejeitada; somente pacotes autenticados podem ser importados. Não gere outra chave para resolver incompatibilidade de formato.

Falhas transitórias podem ser tentadas novamente após cinco minutos. Falhas de integridade ou instalações adiadas não entram em ciclo: publique outra versão ou libere novamente a distribuição. O estado fica em `%ProgramData%\STIService\update-state.json`; pacotes e logs em `%ProgramData%\STIService\updates\<id>`. Configuração e UUID são preservados.

O MSI é um formato padrão de instalação, **não uma garantia de aceitação pelo Kaspersky**. O executável ainda precisa ser aceito pela proteção da empresa. Nenhuma proteção é desativada ou contornada pelo projeto.

Entre versões do serviço, o produto anterior é removido depois de iniciar a transação e antes de instalar os novos arquivos e serviço. A remoção participa do rollback, conforme a [sequência documentada pela Microsoft](https://learn.microsoft.com/en-us/windows/win32/msi/removeexistingproducts-action). Dados persistentes não são arquivos removidos pelo MSI.

### Releases no GitHub

O funcionamento interno não depende de uma release no GitHub. Para publicar os artefatos também lá, instale o GitHub CLI, execute `gh auth login`, faça commit e push do código correspondente e use explicitamente:

```powershell
.\.venv\Scripts\python.exe scripts/gerar_release.py --notes-file notas.txt --github-release
```

Essa opção cria a tag/release `v<versão>` no commit atual e envia o instalador, o pacote `.sti` e o manifesto. Não reutilize um número já publicado. Publicar o código com `git push` não envia os executáveis e não ativa distribuição nas estações. A integração com GitHub CLI exige credenciais locais e não foi executada nesta entrega.

## Acabamento visual do painel

O **Modo TV** inclui relógio com segundos e data, indicadores compactos e disponibilidade em uma faixa acima das máquinas. Oculta filtros e Segmentos e usa toda a largura para cards menores com nome, IP, status, sistema, usuário e latência. Mostra a rede inteira, mesmo que existam filtros no administrador; ao sair, restaura a visualização e os filtros anteriores. Use **Sair do modo TV** ou saia da tela cheia com `Esc`. Se o navegador não permitir tela cheia, o layout TV continua disponível pelo botão. Essa mudança só exige atualizar o servidor, sem reinstalar agentes.

O painel mantém a composição original: identificação STI e relógio à esquerda, indicadores no topo, cartões de máquinas no centro e saúde da rede à direita.

- Os ícones são SVG locais, compartilhados em `sti/servidor/static/icons/sti.svg`, sem depender de emojis ou serviços externos de ícones.
- Os cartões recebem iluminação sutil acompanhando o cursor, e os botões têm transições de interação. Os contadores animados terminam nos valores reais recebidos do servidor.
- Os indicadores e as legendas permitem filtrar online, offline e latência elevada, combinando com a busca, a organização e a faixa de IP.
- O menu lateral é aberto pelo botão de navegação nas telas pequenas. `/` leva à busca e `Esc` fecha os detalhes, com confirmação quando há cadastro não salvo.
- As animações respeitam a preferência de movimento reduzido do sistema/navegador. A atualização automática dos dados não repete a animação de entrada dos cartões.

O layout estrutural continua em `sti/servidor/static/painel.css`; os efeitos e refinamentos ficam em `sti/servidor/static/premium-effects.css`.

## Organização por setor, sala e responsável

1. Abra o cartão da máquina no painel.
2. Preencha **Setor**, **Sala** e **Responsável** na seção **Localização e responsável**.
3. Clique em **Salvar cadastro**. Campos vazios removem o valor anterior.
4. Use a busca ou os filtros acima dos cartões para localizar máquinas pelo cadastro. Os filtros combinam entre si e com as faixas de IP existentes.
5. Escolha **Agrupar por** para reunir os cartões por setor, sala ou responsável. A opção **Não informado** nos filtros localiza equipamentos ainda sem cadastro.

O responsável é um dado administrativo e pode ser diferente do usuário conectado ao Windows. O cadastro pode ser editado mesmo com a máquina offline e é incluído no CSV de inventário, respeitando os filtros selecionados. Os indicadores gerais continuam mostrando toda a rede.

Os dados de equipamentos identificados ficam em `machine_organization`; `device_organization` mantém o cadastro legado por IP, no mesmo SQLite. A tabela é criada automaticamente na inicialização, preservando o inventário existente. Os heartbeats do agente e as varreduras não modificam esse cadastro; para a identificação permanente, atualize os agentes para V3.3.

Alterações são registradas na auditoria, na categoria **Cadastro de máquinas** (`inventario`). A atualização automática da tela preserva os campos em edição. Se outra sessão salvar primeiro, o painel avisa sobre o conflito em vez de sobrescrever silenciosamente.

Com o agente V3.3, o cadastro acompanha o ID permanente do equipamento, mesmo após mudanças de IP. Agentes anteriores continuam operando por IP até serem atualizados. Na primeira comunicação do agente novo, o cadastro administrativo legado do endereço atual é associado à identidade permanente uma única vez.

## Identificação dos dispositivos

Os cartões e o mapa mostram ícones de Windows, Linux, Android, iOS, macOS, impressoras e equipamentos de rede, com a origem da classificação. O sistema informado pelo agente tem prioridade. Sem essa informação, abra **Identificar dispositivo** ou **Ver detalhes**, preencha **Nome para identificar** e **Sistema ou tipo** e clique em **Salvar cadastro**. Nome e sistema cadastrados entram na busca e no CSV; apagar a seleção retorna ao modo automático. Esses campos acompanham o ID permanente dos equipamentos com agente; na descoberta sem agente, ficam ligados ao IP e precisam de revisão se o endereço passar para outro equipamento.

Nomes de rede com termos explícitos como `iPhone`, `android`, `ubuntu` e `windows` podem gerar sugestões marcadas como **prováveis**. Elas não comprovam o sistema. IP, resposta ao ping e marca do fabricante não distinguem com segurança Windows, Linux, Android ou iOS. Sem evidência ou cadastro, o painel mostra um ícone neutro e **Não identificado**, sem atribuir um sistema por suposição. A consulta DNS existente é mantida; esta melhoria não acrescenta sondagens de portas nem depende de alterações no agente Windows.

Os cartões destacam o endereço IP, sistema operacional completo, usuário, conexão do agente e latência do ping. **Online na rede** indica presença; **Agente conectado** indica telemetria recente. O pop-up reúne esses sinais, a data do último envio, os recursos e o cadastro administrativo. Quando o agente deixa de se comunicar, sistema e usuário são sinalizados como históricos e os recursos atuais ficam indisponíveis.

A varredura tenta resolver nomes pelo DNS reverso do servidor, em segundo plano, com dois trabalhadores e intervalo de 15 minutos entre tentativas por IP. A fila é limitada para não bloquear a varredura quando o DNS está lento. Sem registro PTR/DNS disponível, aparece **Dispositivo sem nome**, sempre com o IP completo. Nomes como `host-33` do inventário antigo são tratados como provisórios; nomes enviados pelo agente têm prioridade sobre o DNS. A faixa padrão continua `10.2.116.0/22`.

Ping e DNS não informam o usuário conectado nem o sistema operacional. Para esses dados, mantenha o agente em execução na máquina e confira `STI_SERVER_IP`, `STI_SERVER_PORT`, `STI_AGENT_TOKEN`, o acesso à porta do servidor e o log do agente. Para receber a correção da escolha da sessão Windows, atualize também o agente nas estações (recompile o executável se essa for a distribuição utilizada). Uma sessão vazia limpa o usuário anterior; contas de serviço conhecidas não são apresentadas como usuário conectado.

Latência sem medição recente aparece como **Não medida**, em vez de `0 ms`. O valor zero continua válido quando retornado pelo ping. Após reiniciar o servidor, o horário histórico do agente é preservado, mas uma nova comunicação é necessária para habilitar ações remotas.

## Remapear a descoberta da rede

Na seção **Dispositivos**, clique em **Remapear rede**. O painel mostra quantos registros sem agente serão removidos, quantos estão offline, quantos equipamentos com agente serão mantidos e a faixa que será escaneada. Confirme para limpar a descoberta anterior e iniciar uma nova varredura. O andamento e o resultado aparecem junto aos filtros.

A limpeza remove os registros de descoberta por IP, tanto online quanto offline. Equipamentos identificados pelo agente, inclusive agentes antigos e cadastros permanentes sem IP atual, continuam no inventário. Setor, sala, responsável, auditoria e histórico são mantidos. O cadastro administrativo por IP reaparece quando aquele endereço é descoberto novamente. Comandos pendentes associados a registros removidos são encerrados.

O remapeamento aguarda a conclusão de qualquer varredura em andamento. Durante a limpeza e a nova varredura, os botões de escaneamento e remapeamento ficam desativados. A faixa padrão é `10.2.116.0/22`. Os equipamentos descobertos são os que respondem ao ping, além dos que enviam dados pelo agente. Sem agente, endereços antigos podem acumular novamente após mudanças de IP, e celulares ou outros dispositivos também podem responder à varredura.

## Som personalizado dos alertas

Clique no ícone de som da barra superior para configurar o áudio. Use **Escolher arquivo de áudio** para selecionar MP3, WAV, OGG ou M4A (até 10 MB), ajuste o volume e clique em **Testar som**. Depois, clique em **Ativar alertas sonoros**. Cada alerta de queda reproduz até os primeiros 10 segundos; ocorrências simultâneas geram uma única reprodução por atualização, sem sobrepor arquivos.

O áudio é validado pelo navegador antes de substituir o anterior. O arquivo fica no IndexedDB e o volume no armazenamento local desse navegador; não são enviados ao servidor nem compartilhados com outras máquinas. Ao recarregar o painel, o arquivo e o volume são restaurados, mas é necessário ativar novamente o som, respeitando as regras de reprodução do navegador. **Usar som padrão** remove o arquivo salvo e retorna ao sinal original do STI. Se o navegador impedir o armazenamento, o painel informa que a configuração vale apenas para a sessão atual.

## Identidade permanente, MACs e reinstalações

No serviço 3.5.2, a identidade fica em `%ProgramData%\STIService\identity.db`; a migração importa o UUID anterior. O serviço usa esse caminho protegido de forma fixa.

Nas versões anteriores ao serviço, o agente gera um **UUID da instalação** e o persiste em `%ProgramData%\STI\identity.db`. Reiniciar ou substituir o executável não altera esse UUID. `STI_IDENTITY_FILE` permite escolher outro caminho persistente. Se o arquivo compartilhado já existir e puder ser lido, o agente reutiliza o UUID mesmo com acesso somente leitura. Se não puder criar o arquivo compartilhado, tenta `%LOCALAPPDATA%\STI\identity.db` e registra o fallback no log; nesse caso, mantenha a mesma conta para executá-lo. Um arquivo corrompido não é substituído silenciosamente. Faça a instalação com acesso ao mesmo arquivo de identidade durante as atualizações.

O servidor cria seu próprio **ID permanente do equipamento**, associado ao UUID recebido. Setor, sala, responsável e novos eventos acompanham esse ID; o IP passa a ser apenas o endereço atual. Os cartões, o pop-up, a busca e o CSV mostram as referências de identidade. A busca também encontra MAC, número de série, fabricante e modelo. O pop-up permite consultar os últimos 20 eventos do equipamento; o relatório aceita `device_id` para filtrar e exportar o histórico entre diferentes IPs.

O agente informa os MACs unicast das interfaces disponíveis, incluindo placas virtuais quando houver. A coleta de série, fabricante, modelo e UUID SMBIOS usa CIM do Windows com prazo limitado; valores genéricos de série são descartados. Uma referência hash do SMBIOS (ou de `MachineGuid` como fallback) auxilia a detecção de cópias e a revisão de reinstalações. MAC, nome e série isolados **não provocam união automática** de cadastros.

Quando o IP muda, o cadastro permanece na mesma identidade. Comandos pendentes são encerrados e devem ser solicitados novamente no endereço atualizado. Se outro equipamento assumir o IP antigo, ele recebe seu próprio cadastro. O equipamento anterior continua no inventário, offline, com **Último IP**, preservando seu cadastro e histórico. Ações já executadas não são desfeitas por essa mudança.

### Atualização e migração

1. Faça backup do `monitor.db` e atualize o servidor primeiro. A migração adiciona colunas e tabelas, preservando as tabelas existentes.
2. Distribua o MSI V3.5 e utilize a configuração de agente já utilizada, mantendo IP do servidor, token e permissões de energia. A rede padrão continua `10.2.116.0/22`.
3. Preserve o arquivo `identity.db` nas atualizações. O primeiro envio do agente atualizado associa o cadastro legado do seu IP à identidade permanente. Antes desse primeiro envio, o inventário antigo só possui a associação por IP; confira o cadastro se houve troca de equipamento naquele endereço.
4. Confirme o ID permanente, os MACs e a série no pop-up. Agentes antigos funcionam nos endereços ainda sem identidade permanente; um agente antigo é recusado em endereço já vinculado a uma identidade nova, para não sobrescrevê-la.

O banco acrescenta `machine_inventory`, `machine_organization`, `identity_conflicts` e `retired_agent_ids`, além de `device_id` em estado, auditoria e comandos. A auditoria anterior por IP é associada no primeiro registro legado; eventos novos usam a identidade diretamente.

### Reinstalação do Windows

Se o arquivo de identidade for preservado e a referência de hardware permanecer igual, o agente mantém seu UUID. Se a instalação gerar um UUID novo, aparece um cadastro separado. O pop-up mostra **Possível reinstalação** quando encontra um cadastro sem envio recente com a mesma referência de hardware, ou série válida igual e pelo menos um MAC em comum.

Confira os nomes, IDs, IPs, série e MACs; selecione o cadastro anterior e clique em **Recuperar cadastro anterior**. A confirmação mostra o setor, a sala e o responsável que serão preservados. A operação reúne o histórico, preserva o cadastro anterior e encerra comandos pendentes. Um cadastro que ainda recebe telemetria recente não pode ser recuperado dessa forma. Sem referências compatíveis, os cadastros permanecem separados para conferência, sem adivinhar a associação.

### Clonagem e UUID duplicado

Não inclua `identity.db` nem `commands.db` em imagens de distribuição. Ao detectar referência de hardware diferente, do mesmo tipo daquela gravada no arquivo copiado, o agente gera outro UUID. Uma mudança temporária de método de coleta (SMBIOS para MachineGuid, por exemplo) preserva a identidade anterior. O diário local encerra comandos da identidade anterior, sem executá-los na nova máquina.

O servidor recusa o mesmo UUID com hardware diferente, ou com outra instância recente em outro IP, registra o conflito e o apresenta no painel. Uma mesma instância pode mudar de IP normalmente. Se o UUID e todas as referências forem clonados, a origem não pode ser distinguida com garantia apenas por esses dados, sobretudo se as cópias não funcionarem simultaneamente.

Para renovar explicitamente a identidade da cópia, pare o agente e execute pelo terminal do PyCharm:

```powershell
.\.venv\Scripts\python.exe agente.py --new-identity
```

Ou use `STI_Agente.exe --new-identity` na estação. A operação é local, não envia comandos e exige que outra instância não esteja rodando. O novo UUID fica registrado no log. Depois, inicie o agente normalmente e confira o novo equipamento. UUIDs de instalações substituídas pela recuperação são recusados, evitando que uma cópia antiga retome o cadastro.

## APIs e relatórios

| Método | Rota | Uso |
| --- | --- | --- |
| GET/POST | `/login` | Formulário e login. Cinco tentativas por IP a cada cinco minutos. |
| POST | `/logout` | Encerra a sessão administrativa. |
| GET | `/api/devices` | Inventário, disponibilidade da máquina/agente, capacidades e progresso do scanner. |
| PATCH | `/api/devices/<ip>/organization` | Sessão administrativa; aceita ID permanente ou IP legado; edita setor (`department`), sala (`room`) e responsável (`responsible`). |
| POST | `/api/inventory/<device_id>/reconcile` | Sessão administrativa; recupera um cadastro anterior após revisão de reinstalação. |
| POST | `/api/scan` | Solicita varredura manual. |
| GET/POST | `/api/remap` | Prévia e remapeamento da descoberta sem agente. POST exige `{"confirm": true}`. |
| GET | `/api/history` | Últimos 300 snapshots. |
| GET | `/api/events` | Auditoria; filtros `device_id`, `ip`, `category`, `limit` (1–500). |
| POST | `/api/command/<ip>` | JSON com `command`, `message` quando for `msg`, e `device_id` para máquinas identificadas; retorna `202` e `command_id`. |
| GET | `/api/commands/<id>` | Estado e resultado do comando. |
| POST | `/api/agent` | Telemetria e recebimento de comandos; exige `X-Agent-Token`. |
| POST | `/api/agent/command-status` | JSON com `id`, `status`, `result`; exige token e mesmo IP de destino. |
| GET/POST | `/api/releases` | Lista ou importa release assinada via multipart com campo `release`; sessão administrativa. |
| POST | `/api/releases/activate` | Libera versão para todos ou IDs selecionados, com janela de horário opcional. |
| POST | `/api/releases/pause` | Suspende novas ofertas de atualização. |
| GET | `/api/releases/<version>/installer` | Download do instalador; sessão administrativa. |
| GET | `/api/agent/releases/<version>/package` | Download autenticado por token e `X-Agent-ID`, vinculado ao IP atual da estação. |
| POST | `/api/agent/update-status` | Informa progresso autenticado durante a atualização. |
| GET | `/relatorios` | Relatórios com filtros `start`, `end`, `device_id`, `ip`, `category`. |
| GET | `/api/report/events.csv` | Exportação dos eventos com os mesmos filtros. |

Todas as rotas administrativas exigem sessão. A página de relatórios mostra até 500 eventos e o CSV até 10.000; datas no formato `AAAA-MM-DD`. Categorias: `dispositivo`, `inventario`, `comando`, `scanner`, `seguranca`.

O cadastro aceita alterações parciais em JSON, com textos de até 120 caracteres. Um campo enviado como `""` é limpo; campos omitidos são preservados. `GET /api/devices` inclui o objeto `organization`, com esses três campos e `updated_at`. Ao enviar `expected_updated_at` no PATCH, uma versão diferente da atual retorna HTTP `409` para evitar sobrescrita concorrente.

## Testes e verificações

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
node --test tests/test_painel.cjs
```

Os testes usam bancos temporários e não executam ações de energia. Foram validados: autenticação, isolamento por IP, faixas originais, métricas, migração do banco, concorrência da fila, transições, expiração, perda de confirmações, recuperação após reinício, CSV, histórico e escape de HTML. O cadastro tem testes de persistência após heartbeat, scanner e reinício, edição parcial, conflitos, filtros, grupos e preservação de campos durante edição. Também houve coleta real de hardware no Windows e teste do painel no Edge headless, com dados fictícios e scanner desativado.

O módulo de releases cobre assinatura, adulteração, autenticação, versões imutáveis, grupos piloto e janelas de distribuição. Os testes MSI verificam o isolamento de protocolos, a validação de produto e versão, a preservação da configuração e a confirmação de atualização após comunicação com o servidor. O teste em uma estação piloto com o Kaspersky ativo continua necessário.

Na V3.4.2, os testes adicionais verificam recusa de redirecionamentos 301/302/303/307/308 sem encaminhar token, encerramento limitado à instalação e conta corretas, fechamento manual de agentes portáteis, falha de inicialização sem falso sucesso e logs sem token. A gravação de JSON usa arquivo temporário exclusivo e repete a substituição por até três segundos em caso de bloqueio temporário do Windows. Também foram verificadas gravações concorrentes e instalação/reinstalação reais do executável V3.4.2 sem servidor disponível, preservando UUID e configuração.

## Publicação

Faça o merge das alterações na `main` antes de executar `deploy.ps1`. O script publica primeiro no remoto `production`, depois no `origin`, e consulta o serviço por SSH no host `agente-sti`; esses destinos precisam estar configurados no ambiente de implantação. Ele recusa outras branches e interrompe a execução se a preparação ou o commit falhar.

Para publicar somente o código no GitHub, utilize `git push origin main`, sem executar o script de deploy da intranet.

Não houve implantação nem teste nas máquinas reais dos usuários. Antes de distribuir a todos, valide um computador da rede, especialmente firewall, impressoras da sessão e permissões das ações habilitadas.

## Operação

- Faça backup e restrinja acesso ao banco e aos arquivos de configuração. O histórico ainda não possui retenção automática.
- HTTP continua disponível para a rede interna. Para criptografar credenciais e telemetria, configure um endpoint HTTPS; ativar as flags isoladamente não cria certificado nem TLS. O servidor usa o UUID para identificar o equipamento e o IP da conexão direta como endereço atual. Um proxy que oculte o IP das estações continua exigindo adaptação antes de ser usado.
- Não publique configurações reais nem reutilize o token que aparecia no código antigo. Os arquivos gerados usam um novo token; atualize os agentes junto com o servidor.
- O repositório não define uma licença própria. A licença do Chart.js está em `sti/servidor/static/vendor/Chart.js-LICENSE.md`.

Referências: [execução com Waitress na documentação do Flask](https://flask.palletsprojects.com/en/stable/deploying/waitress/), [API do Flask](https://flask.palletsprojects.com/en/stable/api/), [assinaturas Ed25519](https://cryptography.io/en/latest/hazmat/primitives/asymmetric/ed25519/) e [Chart.js 4.5.1](https://github.com/chartjs/Chart.js/tree/v4.5.1).
