# Especificação técnica — STI Command Center / AgenteSTI

Documento de referência para manutenção, reprodução do build, implantação e continuidade do desenvolvimento.

| Item | Referência desta especificação |
| --- | --- |
| Data do levantamento | 26/11/2026 |
| Versão do código local | 3.5.6 |
| Última versão publicada durante este trabalho | 3.5.6, na branch `main`, commit `9471723244d7c73dcbc34571f00787a58a161acd` |
| Estado das alterações 3.5.4/3.5.6 | Implementadas e com builds locais; ainda não publicadas no momento deste levantamento |
| Ambiente de desenvolvimento | Windows, PowerShell, Python 3.12 x64 e PyCharm |
| Servidor relatado pelo responsável | Debian GNU/Linux 12 x86_64 |
| Rede preservada | `10.2.116.0/22` |
| Segmentos apresentados no painel | 116, 117, 118 e 119 |
| Endereço atual informado do servidor | `10.2.116.209` |
| Comunicação HTTP do painel e agentes | Porta `5000` |
| Acesso SSH de implantação relatado | Alias `agente-sti`, usuário `secinfo`, porta `443` |

O endereço padrão ainda existente no código e no gerador de configuração é `10.2.116.121`. O endereço informado do ambiente não foi aplicado automaticamente a arquivos com credenciais nem às estações existentes. Confira o JSON efetivamente usado por cada agente.

Esta especificação descreve o código local e as decisões verificáveis no repositório. Não comprova que a mesma revisão foi implantada no servidor ou em todas as estações. Não contém tokens, senhas, chave privada, identidade de equipamentos nem banco de produção.

## 1. Objetivo e limites do produto

O sistema atende à equipe de informática no acompanhamento dos equipamentos da rede corporativa. Combina descoberta por ping, inventário informado por agentes Windows, cadastro administrativo, histórico, comandos limitados e distribuição de atualizações do próprio agente.

Os objetivos principais são:

- Identificar equipamentos sem depender exclusivamente do endereço IP.
- Mostrar presença na rede, comunicação do agente e conectividade externa como informações diferentes.
- Localizar máquinas por setor, sala e responsável.
- Exibir o estado operacional no painel administrativo e no modo TV.
- Manter o agente executando antes do login e depois do logoff, quando instalado como serviço.
- Distribuir novas versões do agente pelo próprio servidor STI, com validação criptográfica.
- Preservar configuração, UUID e cadastros ao atualizar versões.

O serviço não executa durante suspensão, hibernação ou desligamento. Ele volta a executar quando o Windows está ativo e o serviço pode iniciar. Tela apagada, bloqueio de sessão e logoff são situações diferentes de suspensão.

O agente atual é destinado ao Windows. A possibilidade de cadastrar Linux, Android, iOS, roteadores, DVRs e câmeras no inventário não significa que exista um agente implementado para esses sistemas.

## 2. Estado da entrega e evidências

| Área | Situação verificada |
| --- | --- |
| Código do serviço Windows | Implementado localmente |
| MSI 3.5.6 e pacote `.sti` | Gerados localmente |
| Testes Python após correção 3.5.6 | 137 testes aprovados |
| Conteúdo do MSI real | 97 arquivos extraídos do CAB e comparados com o build |
| Executável reconstruído a partir do MSI | Autoteste executado com sucesso |
| Assinatura e integridade da release 3.5.6 | Verificadas com a chave pública STI original |
| Importação da release real | Aprovada pela API do servidor com banco temporário |
| Ação `CommitMigration` no MSI final | Ausente da tabela de ações e da sequência de instalação |
| Instalação completa via SCM em estação piloto | Precisa ser confirmada pelo responsável |
| Reinício real do Windows e logoff na estação | Precisam ser confirmados |
| Aceitação pelo Kaspersky | Precisa ser confirmada na política real da empresa |
| Publicação da 3.5.6 no GitHub | Não realizada até este levantamento |
| Implantação da revisão local no servidor | Não executada nesta rodada |

Há também uma suíte JavaScript em `tests/test_painel.cjs`. Ela tinha 52 testes aprovados na rodada anterior do painel. Não foi reexecutada nas últimas alterações exclusivas de empacotamento e migração.

## 3. Arquitetura geral

```mermaid
flowchart LR
    B[Navegador do administrador / modo TV] --> S[Servidor Flask + Waitress]
    S --> DB[(SQLite monitor.db)]
    S --> SC[Scanner de presença por ping]
    SC --> LAN[Equipamentos da rede autorizada]
    A[Agente Windows / serviço STIAgente] -->|Heartbeat e resultados| S
    S -->|Resposta: comandos e oferta de atualização| A
    R[Release STI assinada] -->|Importação administrativa| S
    A -->|Download do MSI no próprio servidor| S
    A --> MSI[Windows Installer / msiexec]
    MSI --> A
```

O navegador consulta APIs periodicamente. Não há dependência de um serviço externo de mensagens para esse fluxo. O agente também inicia a comunicação com o servidor; a distribuição não exige abrir uma conexão do servidor para executar um instalador em uma máquina sem agente.

O servidor mantém parte do inventário e do controle de varredura em memória, com persistência em SQLite. A execução prevista é de um único processo do backend. Aumentar o número de processos sem redesenhar esse estado compartilhado pode duplicar scanners e produzir visões inconsistentes.

## 4. Organização dos arquivos e responsabilidades

```text
AgenteSTI/
├── app.py                         Entrada do servidor e factory WSGI
├── agente.py                      Entrada do agente, serviço e operações MSI
├── preparar_config.py             Entrada da preparação inicial
├── deploy.ps1                     Implantação por Git/SSH
├── README.md                      Manual operacional
├── SPEC.md                        Especificação técnica e decisões
├── requirements.txt               Dependências de execução
├── requirements-linux.txt         Dependências sem pywin32
├── requirements/
│   ├── dev.txt                    Ferramentas de desenvolvimento/build
│   └── windows-lock.txt           Versões exatas do ambiente Windows
├── config/
│   └── sti-config.example.json    Modelo versionado de configuração
├── sti/
│   ├── servidor/
│   │   ├── app.py                 API, login, scanner, persistência e comandos
│   │   ├── identificacao.py       DNS reverso assíncrono
│   │   ├── inventario.py          Identidade estável, conflitos e reconciliação
│   │   ├── organizacao.py         Setor, sala, responsável e identificação manual
│   │   ├── releases.py            Importação, retenção e distribuição de releases
│   │   ├── relatorios.py          Tela de relatórios e CSV
│   │   ├── templates/
│   │   │   ├── index.html
│   │   │   └── components/        Ícones SVG e área de atualizações
│   │   └── static/
│   │       ├── painel.js          Estado da interface e atualização das telas
│   │       ├── painel.css         Layout e componentes visuais
│   │       ├── premium-effects.css
│   │       ├── releases.js        Controles de distribuição e versões
│   │       ├── som.js             Áudio local e preferências do navegador
│   │       ├── icons/sti.svg
│   │       └── vendor/            Chart.js e licença distribuídos localmente
│   ├── agente/
│   │   ├── cliente.py             Coleta, comunicação e execução de comandos
│   │   ├── identidade.py          UUID persistente e referências de hardware
│   │   ├── conectividade.py       Testes de internet em segundo plano
│   │   ├── servico.py             Hospedagem no SCM e mensagens por sessão WTS
│   │   ├── migracao_servico.py    Importação de dados e limpeza do startup antigo
│   │   ├── instalacao.py          Validação de configuração e log do instalador
│   │   ├── msi.py                 Operações auxiliares e verificação do produto MSI
│   │   └── atualizacao.py         Download, verificação e acionamento do MSI
│   └── comum/
│       ├── configuracao.py        JSON, variáveis de ambiente e caminhos
│       ├── versao.py              AGENT_VERSION: fonte única da versão
│       ├── identidade.py          Normalização compartilhada da identidade
│       ├── conectividade.py       Contrato e validade temporal do teste de internet
│       ├── servico.py             Nome, protocolo e diretórios do serviço
│       ├── msi.py                 ProductCode, UpgradeCode e limites de versão
│       ├── empacotamento.py       Caminhos em fonte e executável empacotado
│       ├── releases.py            Manifestos, Ed25519, hashes e gravação atômica
│       └── release-public-key.pem Chave pública versionada
├── scripts/
│   ├── preparar_config.py         Geração de configuração local
│   ├── gerar_release.py           Orquestra build, MSI e pacote assinado
│   ├── msi.py                     Autoria das tabelas do Windows Installer
│   ├── chave_release.py           Criação inicial do par de chaves
│   └── assinatura_windows.py      Authenticode opcional por SignTool
├── packaging/
│   ├── agente.spec                Perfil atual do PyInstaller
│   └── release-notes-*.md         Histórico das alterações por versão
├── tests/                         Suítes Python e JavaScript
├── wheels/                        Pacotes locais para instalação Linux offline
├── build/                         Intermediários locais de compilação
└── dist/                          Artefatos locais de distribuição
```

Os arquivos de entrada na raiz foram mantidos pequenos para preservar as configurações de execução do PyCharm. A implementação foi separada em servidor, agente e código comum para reduzir acoplamento e permitir testar contratos sem iniciar o produto completo.

`build/`, `dist/`, ambientes virtuais, caches, bancos, logs, arquivos reais de configuração e `.release-keys/` são ignorados pelo Git. A chave pública é versionada; a privada não deve ser incluída em nenhum desses documentos ou pacotes de instalação.

## 5. Tecnologias e dependências

| Tecnologia | Uso |
| --- | --- |
| Python 3.12 x64 no Windows | Ambiente de build e desenvolvimento validado |
| Flask | APIs, sessão administrativa e templates |
| Waitress | Servidor HTTP de produção |
| SQLite | Inventário, histórico, comandos, organização e releases |
| Requests | Comunicação do agente, download e teste HTTP externo |
| psutil | Métricas locais e inspeção de processos do próprio agente anterior |
| pywin32 | Serviço Windows, registro, sessões WTS, impressoras e permissões |
| cryptography | Assinaturas Ed25519 e validação das releases |
| PyInstaller | Compilação do pacote de execução Windows |
| msilib, do Python 3.12 | Construção do MSI; indisponível em Python 3.13 |
| JavaScript, HTML e CSS | Painel administrativo sem framework SPA |
| Chart.js local | Gráficos sem depender de CDN |
| Node.js test runner | Testes do JavaScript do painel |

As faixas de versões são definidas nos arquivos `requirements`. O lock Windows é anexado ao final para reproduzir as versões usadas. Esse lock não deve ser instalado como ambiente Linux, pois inclui dependências Windows e ferramentas de empacotamento.

## 6. Configuração e precedência

### 6.1 Arquivos e variáveis

`scripts/preparar_config.py` cria dois arquivos locais sem sobrescrever configurações existentes:

- `sti-config.json`: configuração do servidor, incluindo credenciais administrativas, token e chave de sessão.
- `agent-config.json`: dados necessários ao agente, sem senha administrativa e sem chave de sessão do painel.

O gerador usa segredos aleatórios. Não distribua o JSON do servidor como configuração de agente.

`sti/comum/configuracao.py` lê o arquivo indicado por `STI_CONFIG_FILE` ou o caminho padrão do modo de execução. Variáveis de ambiente têm prioridade sobre os campos do JSON. Não há carregamento automático de `.env`.

Na execução do serviço, o ambiente é preparado antes da importação do cliente: `STI_SERVICE=1`, `STI_CONFIG_FILE` aponta para o JSON protegido e `STI_IDENTITY_FILE` aponta para o banco de identidade protegido.

Na preparação pelo MSI, a configuração protegida existente tem prioridade. Sem ela, um arquivo explicitamente indicado tem prioridade sobre a configuração anterior ou o JSON ao lado do MSI. Se o JSON antigo estiver ausente, é possível usar `agent-config.json` ao lado do MSI. Um caminho explícito inválido não é substituído silenciosamente por outro arquivo.

Consequência operacional: colocar outro JSON ao lado do MSI não garante alterar uma configuração de serviço já existente. Mudanças de endereço ou token devem considerar qual arquivo e quais variáveis estão realmente ativos.

### 6.2 Servidor

| Configuração | Padrão / regra |
| --- | --- |
| `STI_ADMIN_PASSWORD` | Obrigatória; sem valor útil padrão |
| `STI_AGENT_TOKEN` | Obrigatório; compartilhado com agentes |
| `STI_SECRET_KEY` | Obrigatória; assinatura das sessões |
| `STI_HOST` | Código: `127.0.0.1`; configuração gerada: `0.0.0.0` |
| `STI_PORT` | `5000` |
| `STI_DB_FILE` | `monitor.db` na raiz do projeto |
| `NETWORK` | `10.2.116.0/22`, com limite de 4096 endereços |
| `SCAN_INTERVAL` | `30` segundos; mínimo 10 |
| `OFFLINE_THRESHOLD` | `90` segundos; mínimo 30 |
| `MAX_WORKERS` | `40`; limitado entre 1 e 100 |
| `COMMAND_TTL` | `300` segundos; mínimo 60 |
| `COMMAND_RUNNING_TTL` | `3600` segundos; nunca menor que COMMAND_TTL |
| `STI_HTTPS` | `false`; controla cookie Secure, não cria TLS |

A duração de um ciclo do scanner inclui o trabalho da varredura e a pausa configurada. O intervalo do agente precisa ser menor que o limite de presença, com margem para coleta e comunicação.

### 6.3 Agente

| Configuração | Padrão / finalidade |
| --- | --- |
| `STI_SERVER_IP` | Código/gerador: `10.2.116.121`; ambiente informado: `10.2.116.209` |
| `STI_SERVER_PORT` | `5000` |
| `STI_AGENT_TOKEN` | Deve coincidir com o servidor |
| `STI_USE_HTTPS` | `false` |
| `STI_ALLOW_POWER_COMMANDS` | `false`; habilitação explícita para energia |
| `AGENT_INTERVAL` | `30` segundos |
| `RETRY_INTERVAL` | `10` segundos |
| `STI_IDENTITY_FILE` | Caminho da identidade; o serviço fixa o caminho protegido |
| `STI_CONFIG_FILE` | Arquivo externo efetivamente carregado |

Os timeouts usuais de comunicação do agente são 4 segundos para conexão e 10 para leitura. Há limites específicos no download de atualização e nos testes de internet.

## 7. Identidade e persistência de equipamentos

O UUID persistente do agente identifica a instalação. O `device_id` do inventário é a referência administrativa estável no servidor. IP e MAC são dados de localização/referência, não a única chave do equipamento.

O agente coleta referências de hardware, preferindo UUID SMBIOS e usando MachineGuid do Windows como alternativa. O vínculo é armazenado como hash. Uma indisponibilidade temporária do CIM não deve ser tratada automaticamente como clonagem quando muda o tipo de referência disponível.

São enviados `agent_id`, `instance_id`, `hardware_key`, `serial_number`, fabricante, modelo e lista de MACs. O `instance_id` identifica uma execução; não substitui o UUID persistente.

Mudanças de IP não devem recriar o equipamento cadastrado com agente. Setor, sala e responsável são associados à identidade estável. Conflitos de UUID, hardware e instâncias são registrados e precisam de reconciliação controlada, em vez de fusão indiscriminada por MAC.

O servidor mantém IDs aposentados para evitar reativar incorretamente identidades substituídas. Comandos ligados a um endereço/identidade expiram quando uma alteração torna o alvo inseguro.

Na migração para serviço, o UUID anterior é importado de um banco de identidade válido. Se uma migração foi solicitada e a identidade não for encontrada, a instalação falha em vez de criar silenciosamente um novo cadastro. Bancos e arquivos anteriores são preservados.

## 8. Modelo de dados

As migrações de esquema são aditivas. Elas criam tabelas, índices e campos sem apagar intencionalmente o inventário existente.

### 8.1 Banco do servidor

| Tabela | Chave / informações principais | Finalidade |
| --- | --- | --- |
| `device_state` | IP; nome, usuário, SO, hardware JSON, presenças, versão, capacidades e device_id | Estado persistente ligado à presença na rede |
| `machine_inventory` | device_id; agent_id único; hardware, MACs, instance_id, IP atual/último, snapshot | Inventário estável de agentes |
| `device_organization` | IP; setor, sala, responsável, nome de exibição, plataforma | Cadastro administrativo sem identidade estável |
| `machine_organization` | device_id; mesmos campos administrativos | Organização preservada entre IPs |
| `identity_conflicts` | agent_id + IP + hardware_key; descrição e data | Conflitos de identificação |
| `retired_agent_ids` | agent_id → device_id | Identidades substituídas |
| `snapshots` | ID; data, total e online | Série histórica de disponibilidade |
| `events` | ID; data, IP, nome e estado | Transições de presença |
| `audit_events` | ID; categoria, estado, descrição, IP e device_id | Auditoria e relatórios |
| `command_jobs` | UUID do comando; alvo, ação, estado, datas e resultado | Fila persistente de comandos |
| `agent_releases` | Versão; envelope assinado e data | Manifestos publicados, inclusive após limpar pacotes |
| `agent_release_policy` | Registro único de política | Versão liberada, escopo, janela e rollout |
| `agent_update_state` | device_id; versão, suporte, estado, alvo, resultado e data | Último relato da atualização |

Há índices para pesquisas por auditoria/data, auditoria/IP, auditoria/dispositivo, comandos por alvo/estado e inventário por hardware. Telemetria e internet são persistidas em estruturas JSON existentes quando apropriado, evitando uma migração destrutiva para cada indicador novo.

O servidor usa conexões SQLite configuradas para o fluxo concorrente do projeto. Para backup de banco em uso, utilize mecanismo compatível com WAL, como a API de backup SQLite. Uma cópia isolada do arquivo principal pode não incluir transações pendentes. Para cópia simples, pare o serviço antes.

### 8.2 Dados do agente

No serviço, a raiz é `%ProgramData%\STIService`:

| Caminho | Conteúdo |
| --- | --- |
| `sti-config.json` | Configuração operacional protegida |
| `identity.db` | UUID, hardware_key e tipo de referência |
| `commands.db` | Diário de execução e resultados dos comandos |
| `update-state.json` | Estado, versão-alvo, rollout e possibilidade de retry |
| `migration.json` | Pasta anterior, SID e limpeza pendente/concluída |
| `logs/instalador.log` | Configuração, recuperação e migração do serviço |
| `logs/agente_v3_1.log` | Log do agente; nome histórico mantido |
| `updates/<uuid>/` | MSI recebido e log do Windows Installer |

Instalações anteriores por usuário usavam `%LocalAppData%\STI` e, quando possível, `%ProgramData%\STI\identity.db`. Essas pastas não são removidas indiscriminadamente durante a migração.

## 9. Descoberta e identificação sem agente

O scanner percorre a rede autorizada com pings concorrentes, registra presença e latência e não depende de instalação do agente para mostrar um IP ativo.

`HostnameResolver` realiza DNS reverso em segundo plano, com dois workers, fila limitada a 128 e nova tentativa após 900 segundos. Ausência de registro PTR é comum e não impede exibir o dispositivo por IP.

Nome por DNS não prova o sistema operacional nem o tipo físico. IP isolado também não distingue Windows, Linux, Android, iOS, câmera ou roteador. A interface usa dados informados pelo agente ou cadastro manual quando disponíveis e mantém identificação genérica quando faltam evidências.

O cadastro manual aceita nome de exibição e plataforma: Windows, Linux, Android, iOS, macOS, Impressora, Equipamento de rede, Outro ou não informado. A interface não deve inventar um SO apenas para substituir um ícone desconhecido.

### Remapeamento

`GET /api/remap` apresenta a previsão de limpeza. `POST /api/remap` remove os registros que continuam sendo somente descoberta sem agente e inicia nova varredura.

São preservados equipamentos identificados por agente e inventário associado a identidade estável. O remapeamento registra auditoria, invalida o estado de descoberta apropriado e não deve gerar uma sequência de notificações artificiais como se todos os equipamentos tivessem caído.

O remapeamento não resolve, por si só, a identificação física de aparelhos sem agente e com DHCP variável.

## 10. Telemetria e conectividade

O agente informa nome, usuário da sessão, sistema operacional, versão, modo de execução, capacidades, CPU, RAM, disco, uptime e impressoras, além dos dados de identidade e conectividade.

O painel diferencia:

1. Presença do equipamento na rede local.
2. Comunicação recente do agente STI.
3. Resultado recente do teste de internet do agente.

Uma máquina pode responder a ping e estar sem agente; pode também estar na rede local e sem internet. Não representar esses três estados com um único booleano.

### Teste de internet

O worker de conectividade executa aproximadamente a cada 60 segundos, sem bloquear a rotina principal:

- ICMP para `8.8.8.8`, com prazo limitado. No Windows, exige resposta com TTL para não aceitar destino inacessível como sucesso.
- HTTP para `http://www.msftconnecttest.com/connecttest.txt`, sem seguir redirecionamento, exigindo status 200 e corpo esperado.

Nenhuma credencial STI é enviada a esses destinos externos.

| Estado | Interpretação |
| --- | --- |
| `available` | Resposta HTTP esperada recebida |
| `limited` | Ping externo respondeu, mas o teste HTTP falhou |
| `unavailable` | Ping e teste HTTP falharam |
| `unknown` | Sem amostra válida, teste indisponível, agente offline ou dado vencido |

O limite de validade da amostra exibida é de 180 segundos. O servidor calcula o instante do teste a partir da idade relatada, sem renovar artificialmente uma amostra antiga a cada heartbeat.

O teste mede os destinos e o contexto usados pelo processo. Não comprova acesso a toda a internet nem autenticação em portal corporativo. Como serviço, o contexto de rede/proxy é o de LocalSystem e pode diferir do navegador do usuário.

## 11. Comandos e diário de execução

As ações aceitas são `msg`, `restart` e `shutdown`. Não existe execução genérica de comandos de shell ou instalação arbitrária de programas nesse contrato.

O servidor exige sessão administrativa para criar comandos e token de agente para receber resultados. Há validação de rede, alvo, identidade, capacidades e comunicação recente. Ações de energia dependem também de habilitação explícita no agente.

Os comandos possuem UUID, prazo de entrega, prazo para resultado e estados controlados. O fluxo inclui solicitação, entrega, aceitação e resultado; resultados podem indicar conclusão, rejeição, falha ou início da operação. Expiração é diferente de conclusão.

O diário local possui etapas `received`, `running`, `result` e `acknowledged`. Reentrega do mesmo UUID não deve repetir uma ação já executada. Resultados sem confirmação são reenviados; o agente não interpreta falha de rede como autorização para executar novamente.

Durante a migração, ações antigas em execução incerta são convertidas em resultado de falha informativa e não são reexecutadas.

No serviço, mensagens usam WTS para a sessão ativa, priorizando o console físico e depois uma sessão remota ativa. A confirmação tem limite de 30 segundos. Sem usuário conectado, o comando é rejeitado com motivo, em vez de mostrar uma janela na sessão SYSTEM. O usuário informado no inventário vem das sessões; não deve aparecer como SYSTEM apenas porque o processo é um serviço.

## 12. Painel, identidade visual e modo TV

### Direção visual

O painel conserva a organização administrativa existente e usa superfícies escuras, gradientes, bordas translúcidas, ícones SVG, destaques por estado e animações de interação. A diferenciação visual deve ajudar a localizar equipamentos, sem substituir os rótulos de estado.

Tokens importantes em `painel.css`:

| Token | Valor |
| --- | --- |
| Fundo | `#07111f` |
| Fundo secundário | `#0a1628` |
| Texto principal | `#edf4ff` |
| Texto secundário | `#8fa4c2` |
| Ciano | `#3be4ff` |
| Azul | `#4f8cff` |
| Violeta | `#976dff` |
| Online / verde | `#2be38c` |
| Offline / vermelho | `#ff5e73` |
| Atenção / âmbar | `#ffbf47` |
| Raios de componentes | 12, 16, 22 e 28 px |

Inter é a fonte preferida, com fallback. Chart.js é servido localmente. Fontes externas são opcionais e não devem impedir o funcionamento básico em intranet.

### Conteúdo dos cards e detalhes

- Nome de exibição/hostname, identificação disponível e ícone coerente.
- IP, estado de presença e informações de agente.
- Sistema operacional, último usuário e latência.
- Setor, sala e responsável.
- Conectividade de internet quando houver amostra válida.
- Modal com os dados completos e ações permitidas para aquele equipamento.

Filtros administrativos podem combinar presença, latência, setor, sala e responsável. Agrupamento organiza a visualização sem alterar a identidade no banco.

### Atualizações da interface

| Conteúdo | Intervalo no navegador |
| --- | --- |
| Relógio | 1 segundo |
| Dispositivos | 5 segundos |
| Resultados de comandos | 5 segundos |
| Eventos | 10 segundos |
| Histórico/gráficos | 20 segundos |
| Área de releases, quando aberta | 15 segundos |

### Notificações

A primeira leitura estabelece uma linha de base. Equipamentos que já estavam offline não viram notificações novas simplesmente por abrir a página. Mudanças posteriores geram queda ou recuperação. O contador acompanha itens não lidos, não o total offline.

A central do navegador mantém até 30 itens. Estado local da central não equivale ao histórico persistente de auditoria do servidor. Recarregar a página não deve ser interpretado como uma nova queda de todos os dispositivos.

O áudio é opcional. O arquivo escolhido é armazenado no próprio navegador via IndexedDB; volume usa preferência local. Há teste/parada de som e limites de reprodução. MP3 depende do suporte do navegador à decodificação; o arquivo não é uma credencial nem é distribuído aos agentes.

### Modo TV

O modo TV reduz controles administrativos, oculta filtros e segmentos, exibe relógio e data e move a disponibilidade para a área superior de forma compacta, reservando mais espaço para cards.

Quedas detectadas durante a sessão geram avisos no lado esquerdo por 20 segundos, com até três avisos simultâneos e possibilidade de fechar. Entrar com máquinas já offline não deve disparar avisos retrospectivos em massa. Ao sair do modo TV, avisos temporários são limpos; o histórico permanece separado.

Tela cheia é solicitada quando o navegador permite, com funcionamento do layout mesmo quando a solicitação é recusada.

## 13. Serviço Windows

| Propriedade | Valor |
| --- | --- |
| Nome interno | `STIAgente` |
| Nome exibido | `STI Agente de Monitoramento` |
| Conta | LocalSystem |
| Tipo | Processo próprio, `SERVICE_WIN32_OWN_PROCESS` |
| Inicialização | Automática |
| Linha de execução | `STI_Agente.exe --service` |
| Pasta do programa | `%ProgramFiles%\STI\AgentService` |
| Pasta de dados | `%ProgramData%\STIService` |
| Protocolo de atualização | `3` |
| Recuperação | Até três reinícios após falha, com intervalo de 60 segundos e período de reset de 86400 segundos |

O ponto de entrada trata `--service` antes de importar o cliente e sua configuração. `servicemanager` e `ServiceFramework` integram o processo ao Service Control Manager.

Parada e desligamento sinalizam um `threading.Event`. Esperas do ciclo principal usam esse evento para responder à parada sem aguardar todo o intervalo de retry. Uma saída planejada para atualização é diferente de falha de inicialização.

O serviço tem mutex próprio, distinto do modo por usuário. A migração precisa remover a inicialização anterior correspondente para evitar que os dois modos continuem ativos para a mesma instalação.

## 14. MSI e migração: decisões de implementação

### 14.1 Instalação por máquina

O MSI x64 usa `ALLUSERS=1` e `STI_INSTALL_MODE=service`. A primeira instalação/migração exige autorização administrativa. Um agente antigo por usuário não consegue conceder essa autorização a si próprio.

O componente principal tem o EXE como key path. Cada arquivo adicional do runtime possui componente, diretório e identificadores determinísticos derivados do caminho relativo. Todos pertencem à feature do agente. Os GUIDs e nomes curtos são mantidos de forma estável; colisões de nome curto são rejeitadas.

O payload precisa conter o EXE e `_internal/python312.dll`; links e redirecionamentos não são aceitos. O MSI deve instalar toda a árvore produzida pelo build, não apenas o EXE.

Os códigos de upgrade são diferentes para instalação antiga por usuário e serviço por máquina:

- Legado: `{76419164-14FA-4CA3-9165-95B38A3B36AB}`.
- Serviço: `{08174D84-2847-46E3-A186-0E42F2CDFB55}`.

O ProductCode é determinístico por versão. Os limites do Windows Installer são aplicados ao número de versão. Instalação anterior por usuário não é removida silenciosamente em um contexto SYSTEM como parte de uma suposta atualização equivalente.

### 14.2 Sequência e controle nativo

`ServiceInstall` e `ServiceControl` nativos instalam, param, iniciam e removem o serviço. O controle usa evento 163 e espera pela parada. Não há necessidade de um atualizador STI separado para trocar manualmente o EXE.

Referências da sequência atual:

| Ação | Sequência / função |
| --- | --- |
| `CaptureUserSid` | 430; preserva referência à sessão da migração |
| `RemoveExistingProducts` | 1550; após iniciar a transação e antes de instalar arquivos |
| `ConfigureService` | 4100; dados e configuração, diferida sem impersonação |
| `InstallServices` | Ação nativa que registra o serviço |
| `StartServices` | Ação nativa que inicia o serviço |
| `InstallFinalize` | Finaliza a transação nativa |
| `CommitMigration` | Removida na 3.5.5 |
| `ConfigureRecovery` | Removida da transação na 3.5.6; o serviço tenta aplicar a preferência após iniciar, sem abortar o monitoramento |

A remoção de uma versão anterior do serviço participa da transação/rollback do Windows Installer. Isso não equivale a rollback automático de uma falha que só aconteça depois da instalação, durante a execução do agente.

### 14.3 Dados protegidos

A raiz de dados do serviço é independente de `%ProgramData%\STI` legado. O instalador rejeita redirecionamentos e dados preexistentes com proprietário/permissões incompatíveis. Não promove uma configuração criada por usuário comum a configuração confiável de SYSTEM simplesmente alterando o ACL.

O acesso à nova raiz é restrito a SYSTEM e Administradores, com proteção de DACL e proprietário adequado. A migração lê configuração permitida e identidade SQLite em modo de leitura, valida formatos/tamanhos e utiliza gravações atômicas quando aplicável.

O instalador nunca executa o EXE da pasta antiga, gravável por usuário, com privilégios elevados. O diário de comandos é filtrado, vinculado ao UUID e migrado sem repetir operações de execução incerta.

### 14.4 Correção de caminhos da 3.5.3

Uma pasta antiga frequentemente termina em barra. Entre aspas, essa barra podia alterar a interpretação dos argumentos pelo parser do Windows. A construção atual acrescenta um sufixo de diretório `\.`; uma pasta vazia é normalizada separadamente. Há teste usando o parser real do Python/Windows com espaços, ausência de pasta e barra final.

### 14.5 Correção do erro observado na 3.5.4

A captura da estação identificou erro 1721 ao tentar executar `CommitMigration`, com comando `--msi-service-migrate`. Essa era uma ação auxiliar no final do MSI. A imagem identifica a etapa, mas não prova a causa de a criação desse processo ter sido recusada.

Na 3.5.5, essa ação não é criada nem agendada. O MSI deixa `migration.json` com limpeza pendente e o próprio serviço executa a conclusão posteriormente.

### 14.6 Correção do rollback 3.5.5

O log da estação mostrou rollback iniciado após `ConfigureRecovery`, no `InstallFinalize`. A etapa não é necessária para registrar, iniciar ou executar `STIAgente`; ela apenas solicita ao SCM três reinícios automáticos após falhas. Na 3.5.6 ela não é mais uma ação do MSI. Quando o serviço já está em execução como LocalSystem, ele tenta aplicar a preferência e registra aviso se uma política do Windows a negar. Esse aviso nunca interrompe o serviço, a coleta ou a comunicação com o painel.

Antes de limpar a inicialização antiga, o serviço exige:

1. Windows Installer fora da execução ativa, consultado sem bloquear o ciclo de monitoramento.
2. Produto MSI registrado por máquina no diretório do executável.
3. ProductCode correspondente à versão que está executando.
4. Modo de instalação `service`.
5. Serviço `STIAgente` em execução.
6. Correspondência exata da pasta anterior nos perfis carregados e nos caminhos dos processos.

A consulta de atividade usa o estado documentado do serviço Windows Installer e `SERVICE_ACCEPT_SHUTDOWN`. A limpeza não chama outra instalação nem espera indefinidamente pela transação.

Se o perfil não estiver disponível, nada de outro usuário é alterado. Se não puder encerrar uma instância antiga, a limpeza continua pendente. Falhas temporárias não devem interromper o envio de telemetria.

## 15. Build e arquivo `.spec` do PyInstaller

`packaging/agente.spec` é a configuração executável do empacotamento. Ele é diferente deste documento `SPEC.md`: o primeiro é consumido pelo PyInstaller; o segundo explica a implementação.

O build atual usa modo em pasta:

1. `Analysis` analisa `agente.py` e resolve importações.
2. `PYZ` reúne módulos Python.
3. `EXE` cria o inicializador sem console, com versão do produto e sem embutir todas as bibliotecas no próprio arquivo.
4. `COLLECT` reúne EXE, bibliotecas e dados em `dist/STI_Agente/`.
5. O gerador executa `--msi-self-test` nessa pasta.
6. O MSI incorpora a árvore inteira, incluindo `_internal`.

Essa organização foi escolhida para instalar as dependências de forma explícita e evitar extração do runtime para uma pasta temporária a cada início. Não é uma técnica para esconder o processo ou garantir aceitação pelo antivírus.

Configurações do perfil:

- Entrada: `agente.py`.
- Diretório do projeto calculado a partir de `SPECPATH`.
- Nome: `STI_Agente`.
- Dados adicionais: chave pública em `sti/comum`.
- Imports explícitos: `win32print`, `win32ts`, `servicemanager`, `win32service`, `win32serviceutil`, `win32timezone`.
- `console=False`, `debug=False`, `strip=False`, `upx=False`.
- Metadados PE usam `AGENT_VERSION`, com componente final `.0`.
- Empresa/produto identificados como STI; nome original `STI_Agente.exe`.
- Configurações reais com credenciais não são embutidas.

O autoteste verifica imports nativos necessários ao serviço e o carregamento da chave pública Ed25519. Não registra serviço, não coleta inventário e não envia dados ao servidor. Seu sucesso não substitui uma instalação real pelo Windows Installer.

### Comandos de reprodução

No terminal PowerShell do PyCharm, na raiz do projeto:

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements/windows-lock.txt
```

Para gerar somente a pasta de execução:

```powershell
.\.venv\Scripts\python.exe -m PyInstaller --noconfirm packaging/agente.spec
```

Para gerar MSI e release assinada:

```powershell
.\.venv\Scripts\python.exe scripts/gerar_release.py --notes-file packaging/release-notes-3.5.5.md
```

Esse comando exige a chave privada original disponível localmente para o publicador. Ela não está neste documento nem no ZIP de documentação. Em outra máquina, restaure a mesma chave por um processo seguro; não crie uma chave substituta para tentar corrigir uma rejeição de formato.

Artefatos esperados:

```text
dist/STI_Agente/STI_Agente.exe
dist/STI_Agente/_internal/...
dist/releases/3.5.5/STI_Agente_3.5.5.msi
dist/releases/3.5.5/STI_Release_3.5.5.sti
dist/releases/3.5.5/manifest.json
```

O instalador entregue ao usuário é o MSI. O `.sti` é importado no painel. Não execute o EXE sem a pasta de bibliotecas e não confunda um pacote de correção do código do servidor com uma release do agente.

## 16. Assinatura, publicação e atualização

### 16.1 Envelope e formatos

O `.sti` atual é um ZIP com exatamente `manifest.json` e `installer.msi`. O manifesto contém formato, plataforma, versão, notas, data e metadados de tamanho/SHA-256 para agente, pacote e instalador.

No formato MSI, pacote e instalador descrevem os mesmos bytes. O manifesto é serializado de forma canônica e assinado com Ed25519. A chave pública original acompanha servidor e agente.

| Formato | Finalidade |
| --- | --- |
| 1 | Legado, com ZIP de agente e instalador EXE |
| 2 | MSI por usuário |
| 3 | MSI por máquina, executando como serviço |

Os limites do contrato são 100 MiB para binário/instalador, 120 MiB para pacote e 220 MiB para bundle. A importação também limita o manifesto e rejeita conteúdo extra/incompatível.

Assinatura do manifesto e Authenticode são verificações diferentes. Ed25519 autentica a release para o STI. Authenticode identifica o editor do EXE/MSI para o Windows e exige certificado próprio. Os builds locais atuais não têm Authenticode configurado.

### 16.2 Erro de assinatura relatado anteriormente

O servidor publicado antes do suporte ao serviço aceitava somente formatos 1 e 2. Ele rejeitava formato 3 antes da verificação criptográfica, mas mostrava a mesma mensagem genérica usada para assinatura inválida.

A reprodução mostrou assinatura válida e chave pública inalterada. A correção passou a aceitar formato 3 e a distinguir:

- Manifesto/assinatura com codificação inválida.
- Chave pública do servidor ausente ou inválida.
- Assinatura não reconhecida, por alteração do pacote ou outra chave.
- Assinatura válida com formato/plataforma incompatível.

Não se desativa a validação para resolver essa falha. O servidor deve receber a correção antes de importar releases de serviço.

### 16.3 Distribuição

A importação autenticada não libera automaticamente a atualização. O administrador escolhe versão, grupo piloto ou todos, e janela de horário. O rollout tem UUID próprio.

A oferta é devolvida no heartbeat existente. O servidor exige protocolo compatível, versão inferior e escopo/janela válidos. Um agente 3.5.1 por usuário não deve receber silenciosamente a migração administrativa para serviço como se fosse uma atualização comum.

Depois da migração inicial, o serviço pode executar atualizações futuras do mesmo modelo sem usuário conectado e sem nova autorização administrativa interativa por versão.

O agente baixa somente do servidor configurado, envia o token nesse destino, recusa redirecionamentos, limita tamanho, verifica SHA-256 e assinatura e confere produto, escopo e versão do MSI. Não usa um URL arbitrário recebido na resposta para enviar o token.

Em seguida, registra andamento, chama `msiexec /i ... /qn /norestart /l*v ...` e termina de forma planejada. O Windows Installer controla os arquivos e o serviço. A comunicação da nova versão confirma a atualização.

Falhas de rede/IO podem ser marcadas para retry, com intervalo mínimo de cinco minutos. Falhas de integridade, rollback ou adiamento não devem gerar repetição ilimitada do mesmo rollout. Uma versão com conteúdo diferente deve receber outro número.

### 16.4 Retenção

O servidor lista as duas versões de maior número. A limpeza preserva a versão da política ativa e alvos em download/instalação/adiamento relatados na última hora. Manifestos continuam no banco para impedir reutilização de versão com outro conteúdo.

Essa retenção não apaga releases do GitHub nem pastas locais de build. Um pacote liberado pode permanecer além do limite visual para não interromper uma distribuição.

## 17. Segurança e limites das permissões

- Login administrativo por sessão, com limitação de tentativas e comparação segura de credenciais.
- Agentes autenticados por token compartilhado no cabeçalho `X-Agent-Token`.
- Validação da rede autorizada e dos campos/tipos da telemetria.
- Proteção de origem nas operações administrativas que alteram estado.
- Cabeçalhos `nosniff`, bloqueio de frames, política de referência, CSP e `no-store` fora de arquivos estáticos.
- Escape de conteúdo dinâmico na interface e proteção contra fórmulas em exportação CSV.
- Fila com ações permitidas explicitamente; nenhuma interface de shell remoto genérico.
- Configuração e identidade do serviço em diretório protegido.
- Verificação da assinatura, tamanho, hash, versão e produto antes de acionar atualizações.
- Sem desativação de Endpoint, alteração de exclusões ou recriação automática de executáveis removidos pelo antivírus.

O modelo atual não é RBAC com várias contas administrativas, nem autenticação individual por certificado para cada estação. O token compartilhado é uma credencial e seu vazamento exige rotação coordenada.

HTTP padrão não fornece confidencialidade. `STI_HTTPS` e `STI_USE_HTTPS` não emitem certificados nem configuram automaticamente um proxy TLS. Essa implantação precisa ser preparada no ambiente.

LocalSystem oferece privilégios elevados ao processo instalado, mas o produto continua limitado às funções implementadas. Catálogo de instalação de programas, scripts remotos e administração genérica não estão disponíveis por simples alteração da conta do serviço.

## 18. Desenvolvimento e deploy

### PyCharm

Use a raiz do projeto como diretório de trabalho e `.venv\Scripts\python.exe` como interpretador. Mantenha configurações de execução separadas para preparação, servidor e agente. Não é necessário configurar VS Code.

### Servidor Linux

A implantação relatada usa `/var/www/agenteSTI`, ambiente `.venv` e serviço systemd `agente-sti.service`. Essa pasta já foi observada sem `.git`; portanto, não assumir que `git pull` diretamente nela seja o método de implantação.

`requirements-linux.txt` é a referência de dependências Linux. Em ambiente offline, preparar wheels compatíveis com versão/arquitetura reais do Python, incluindo cryptography e dependências transitivas. Copiar apenas os pacotes antigos de Flask não completa necessariamente a atualização.

Não reproduzir segredos do servidor no Git ou em argumentos de processos. Fazer backup compatível com SQLite antes de migrações e conservar os arquivos de configuração locais.

### Deploy existente

`deploy.ps1` verifica que está em um repositório na branch `main`, adiciona/commita alterações locais se houver, envia primeiro para `production`, depois para `origin`, consulta o log remoto e mostra o estado do serviço por SSH.

O script depende de remoto `production` e alias SSH previamente configurados. Na cópia de desenvolvimento inspecionada, havia apenas `origin`; o caminho real de `production` não foi inventado nem configurado sem evidência.

O script atual não constitui uma transação de deploy completa nem garante por si só que o hook remoto instalou dependências corretamente. O status final deve ser conferido; mensagens históricas de sucesso já coexistiram com falha de dependência no ambiente offline.

O alias SSH fica fora do repositório, em `%USERPROFILE%\.ssh\config`, no computador que publica. Modelo do ambiente informado:

```text
Host agente-sti
    HostName 10.2.116.209
    User secinfo
    Port 443
```

Preservar outras opções existentes, especialmente identidade de acesso. Alterar somente `HostName` quando o servidor muda de IP não muda a porta SSH. O agente usa a porta HTTP 5000; ele não consulta esse alias SSH.

### Publicação GitHub

O fluxo utilizado foi branch `codex/...`, commit das alterações pertinentes, merge na `main` e push. Os artefatos de build ficam como assets de release, não como arquivos comuns do código.

A release 3.5.3 foi publicada como piloto. A tag e a main foram conferidas no mesmo merge. As versões locais 3.5.4/3.5.5 ainda precisam de publicação própria, sem substituir uma release já importada. Publicar no GitHub não equivale a implantar no servidor STI ou a liberar um rollout no painel.

## 19. Testes, diagnóstico e critérios de aceitação

### Comandos das suítes

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -q
node --test tests/test_painel.cjs
```

As suítes cobrem estrutura, integração, identidade, inventário, remapeamento, organização, comandos, internet, assinatura, releases, MSI, empacotamento e serviço/migração. Bancos temporários e mocks evitam acionar máquinas reais ou registrar serviços na estação de desenvolvimento.

Além delas, os artefatos reais foram inspecionados: manifesto/assinatura, hashes, versão PE, propriedades MSI, tabelas nativas, extração de CAB, comparação dos 97 arquivos, execução do autoteste na pasta reconstruída e importação/download da release em API de teste.

### Diagnóstico de instalação

Os erros 1721 e 1722 são diferentes: o primeiro informa que o programa da etapa não pôde ser executado; o segundo, que a etapa executada não terminou como esperado. A mensagem personalizada atual mostra a ação, o caminho do programa, argumentos e log.

Um log anterior mostrou `returning 2` e arquivo `STI_Agent_3.5.3.msi`, diferente do nome publicado `STI_Agente_3.5.3.msi`. Aquela tentativa não chegou a iniciar a instalação e não comprovava a causa do erro original.

Para log detalhado, execute a partir da pasta correta e ajuste a versão do nome:

```powershell
msiexec.exe /i ".\STI_Agente_3.5.5.msi" /L*V "$env:TEMP\sti-instalacao.log"
```

Depois de fechar o instalador:

```powershell
notepad.exe "$env:TEMP\sti-instalacao.log"
```

Se o log não existir ou mostrar arquivo não encontrado, conferir primeiro nome e caminho do MSI. Apagar a pasta do programa não desinstala o produto MSI; usar Aplicativos instalados para desinstalar/reparar, preservando a identidade necessária à migração.

### Aceitação real em estação piloto

1. O MSI termina com sucesso e o produto aparece no Windows.
2. `STIAgente` está registrado, automático e em execução.
3. O painel recebe a versão correta e reconhece o mesmo equipamento.
4. Setor, sala, responsável e UUID permanecem corretos.
5. A instalação anterior correspondente deixa de iniciar após a migração confirmada.
6. O monitoramento continua depois de logoff.
7. Após reiniciar o Windows, o agente comunica antes de alguém entrar.
8. Mensagens chegam à sessão ativa; sem sessão, há rejeição informativa.
9. A atualização por MSI preserva dados e confirma a nova versão pelo heartbeat.
10. Kaspersky permanece ativo e o executável/serviço não é removido ou bloqueado.

Os testes locais não atestam esses dez resultados em produção. O comportamento do serviço sob a política real do Endpoint continua sendo parte necessária da validação.

## 20. Decisões e histórico resumido

| Versão / mudança | Motivo e resultado |
| --- | --- |
| Organização em `sti/servidor`, `sti/agente` e `sti/comum` | Separar responsabilidades e preservar entradas do PyCharm |
| UUID + referência de hardware | Evitar tratar mudança de DHCP como outro computador, sem depender apenas do MAC |
| Organização administrativa | Localizar máquinas por setor, sala e responsável |
| MSI por usuário 3.5.0 | Modelo de instalação que teve aceitação relatada pelo usuário |
| 3.5.1 | Teste de internet e indicadores correspondentes |
| 3.5.2 | Primeira preparação como serviço, com migração administrativa |
| 3.5.3 | Correção de argumentos com barra final e suporte do servidor ao protocolo 3 |
| 3.5.4 | Runtime em pasta dentro do MSI, autoteste e mensagens diagnósticas melhores |
| Falha observada na 3.5.4 | Erro 1721 identificado em `CommitMigration` |
| 3.5.5 | Remoção dessa ação do MSI e conclusão pendente pelo serviço após confirmação da instalação |
| 3.5.6 | Remoção de `ConfigureRecovery` da transação MSI; recuperação automática passa a ser tentativa opcional após o serviço iniciar |

A mudança para modo em pasta foi uma revisão de empacotamento. Ela não comprovou eliminar a falha na estação; a captura seguinte revelou a etapa específica que precisou ser retirada. Não atribuir definitivamente essa recusa ao antivírus sem os eventos correspondentes.

## 21. Evoluções discutidas que não estão implementadas

- Descoberta de tipos/fabricantes sem agente por ARP/OUI, SNMP, LLDP, ONVIF ou integrações específicas.
- Identificação automática confiável de Android/iOS apenas a partir de IP.
- Integrações por modelo com TP-Link, D-Link, Intelbras AP360, Multilaser, DVRs e câmeras Intelbras.
- Canais de câmeras analógicas vinculados ao DVR; câmeras analógicas não possuem necessariamente IP próprio.
- Catálogo autorizado de programas e instalação/atualização remota de aplicativos de terceiros.
- Contas administrativas múltiplas, permissões por função e credenciais individuais por agente.
- Instalação como serviço sem a autorização administrativa inicial exigida pelo Windows.
- Operação do agente com computador suspenso ou desligado.

Esses itens não devem ser apresentados como capacidades entregues. Qualquer implementação futura precisa definir contratos, permissões, modelos suportados e testes próprios.

## 22. Continuidade do trabalho

Ao retomar o projeto, identificar a revisão local e os arquivos alterados antes de gerar outro build. Não sobrescrever configurações reais nem recriar a chave de releases para contornar um erro.

Para uma nova correção, alterar `AGENT_VERSION`, registrar notas da versão, executar testes adequados, gerar o MSI completo, verificar a release e validar o piloto. Depois publicar o código e os assets correspondentes, atualizar o servidor quando necessário e somente então liberar distribuição compatível no painel.

A próxima confirmação operacional necessária é a instalação real da 3.5.6 na estação que apresentou rollback em `ConfigureRecovery`. Caso haja outra falha, usar a nova ação e o log como evidência, sem presumir a mesma causa e sem renumerar pacotes idênticos como se houvesse correção comprovada.

## 23. Anexos gerados a partir dos arquivos do projeto

As seções seguintes são extraídas do código e do perfil de build desta cópia. O ZIP de exportação inclui uma seleção explícita de arquivos públicos de documentação/configuração de build e um manifesto SHA-256. Ele não é um backup completo do repositório nem contém a chave privada necessária à publicação.

### 23.1 Catalogo de APIs extraido dos decorators

| Metodo | Rota | Implementacao | Acesso principal |
| --- | --- | --- | --- |
| GET, POST | `/login` | `sti/servidor/app.py::login` | Entrada publica de login |
| POST | `/logout` | `sti/servidor/app.py::logout` | Sessao administrativa |
| GET | `/` | `sti/servidor/app.py::index` | Sessao administrativa |
| GET | `/api/devices` | `sti/servidor/app.py::api_devices` | Sessao administrativa |
| POST | `/api/agent` | `sti/servidor/app.py::api_agent` | Token de agente e validacoes de origem/alvo |
| POST | `/api/command/<ip>` | `sti/servidor/app.py::api_command` | Sessao administrativa |
| POST | `/api/agent/command-status` | `sti/servidor/app.py::api_command_status` | Token de agente e validacoes de origem/alvo |
| GET | `/api/commands/<job_id>` | `sti/servidor/app.py::api_get_command` | Sessao administrativa |
| POST | `/api/scan` | `sti/servidor/app.py::api_scan` | Sessao administrativa |
| GET, POST | `/api/remap` | `sti/servidor/app.py::api_remap` | Sessao administrativa |
| GET | `/api/history` | `sti/servidor/app.py::api_history` | Sessao administrativa |
| GET | `/api/events` | `sti/servidor/app.py::api_events` | Sessao administrativa |
| POST | `/api/inventory/<source_id>/reconcile` | `sti/servidor/inventario.py::reconcile` | Sessao administrativa |
| PATCH | `/api/devices/<reference>/organization` | `sti/servidor/organizacao.py::update_device_organization` | Sessao administrativa |
| GET | `/relatorios` | `sti/servidor/relatorios.py::sti_relatorios` | Sessao administrativa |
| GET | `/api/report/events.csv` | `sti/servidor/relatorios.py::sti_export_events` | Sessao administrativa |
| GET | `/api/releases` | `sti/servidor/releases.py::list_releases` | Sessao administrativa |
| POST | `/api/releases` | `sti/servidor/releases.py::upload_release` | Sessao administrativa |
| POST | `/api/releases/activate` | `sti/servidor/releases.py::activate_release` | Sessao administrativa |
| POST | `/api/releases/pause` | `sti/servidor/releases.py::pause_release` | Sessao administrativa |
| GET | `/api/releases/<version>/installer` | `sti/servidor/releases.py::installer_download` | Sessao administrativa |
| GET | `/api/agent/releases/<version>/package` | `sti/servidor/releases.py::agent_package` | Token de agente e validacoes de origem/alvo |
| POST | `/api/agent/update-status` | `sti/servidor/releases.py::agent_update_status` | Token de agente e validacoes de origem/alvo |

A tabela descreve o registro das rotas; validacoes adicionais de capacidade, identidade, politica e rede permanecem no handler. A entrada do painel pode redirecionar ao login em vez de responder JSON.

### 23.2 Perfil completo do PyInstaller usado nesta entrega

```python
# -*- mode: python ; coding: utf-8 -*-
from pathlib import Path
import sys

PROJECT_ROOT = Path(SPECPATH).resolve().parent
sys.path.insert(0, str(PROJECT_ROOT))
from sti.comum.versao import AGENT_VERSION
from PyInstaller.utils.win32.versioninfo import VSVersionInfo, FixedFileInfo, StringFileInfo, StringTable, StringStruct, VarFileInfo, VarStruct
version_info = VSVersionInfo(ffi=FixedFileInfo(filevers=tuple(map(int, AGENT_VERSION.split('.'))) + (0,),
    prodvers=tuple(map(int, AGENT_VERSION.split('.'))) + (0,), mask=0x3f, flags=0, OS=0x40004, fileType=1, subtype=0, date=(0, 0)),
    kids=[StringFileInfo([StringTable('040904B0', [StringStruct('CompanyName', 'STI'),
        StringStruct('FileDescription', 'STI Agente de inventário'), StringStruct('ProductName', 'STI Agente'),
        StringStruct('FileVersion', AGENT_VERSION), StringStruct('ProductVersion', AGENT_VERSION),
        StringStruct('OriginalFilename', 'STI_Agente.exe')])]), VarFileInfo([VarStruct('Translation', [1033, 1200])])])
key = PROJECT_ROOT / 'sti/comum/release-public-key.pem'
a = Analysis([str(PROJECT_ROOT / 'agente.py')], pathex=[str(PROJECT_ROOT)],
    binaries=[], datas=[(str(key), 'sti/comum')], hiddenimports=['win32print', 'win32ts', 'servicemanager', 'win32service', 'win32serviceutil', 'win32timezone'],
    hookspath=[], hooksconfig={}, runtime_hooks=[], excludes=[], noarchive=False, optimize=0)
pyz = PYZ(a.pure)
exe = EXE(pyz, a.scripts, [], exclude_binaries=True, name='STI_Agente',
    debug=False, bootloader_ignore_signals=False, strip=False, upx=False,
    console=False, version=version_info, disable_windowed_traceback=False)
collection = COLLECT(exe, a.binaries, a.datas, strip=False, upx=False, name='STI_Agente')
```

### 23.3 Lock de dependencias Windows

```text
altgraph==0.17.5
blinker==1.9.0
certifi==2026.10.23
cffi==2.1.1
charset-normalizer==3.5.2
click==8.5.0
cryptography==50.0.2
Flask==3.1.3
idna==3.20
itsdangerous==2.2.0
Jinja2==3.1.6
MarkupSafe==3.0.4
packaging==26.3
pefile==2024.8.26
psutil==7.2.2
pycparser==3.12
pyinstaller==6.22.3
pyinstaller-hooks-contrib==2026.9
pywin32==312
pywin32-ctypes==0.2.3
requests==2.34.2
setuptools==84.2.1
urllib3==2.8.0
waitress==3.0.2
Werkzeug==3.1.9
```

### 23.4 Identificacao do snapshot e dos artefatos locais

Commit base local: `9471723244d7c73dcbc34571f00787a58a161acd`. Os arquivos 3.5.4/3.5.5 ainda incluem alteracoes locais nao incorporadas a esse commit.

Impressao SHA-256 da chave publica STI em DER/SPKI: `38426f419976c055fc08a1d69eb8bc1abf0341cca6bdaf20134077814ece33ed`. Trata-se de identificacao publica, nao da chave privada.

| Artefato | Tamanho em bytes | SHA-256 |
| --- | ---: | --- |
| `dist/releases/3.5.5/STI_Agente_3.5.5.msi` | 17379328 | `db001f7c60c7118d4cea3d874ee1d183496dfc52fe827e3d848f6dee924dd8f5` |
| `dist/releases/3.5.5/STI_Release_3.5.5.sti` | 17251155 | `14474c9523eb78221ac49dca634ce81375a1427a54c50a924febd916de41d4bc` |
| `dist/releases/3.5.5/manifest.json` | 2209 | `66c6bbcf12032f049f82d07f3d989331f5c480dc5db15b07b35a94dc0fb4fc11` |

Hashes acima pertencem aos arquivos existentes no momento da exportacao. Regenerar um manifesto com outra data ou notas muda sua assinatura e o hash do bundle. Depois de importar uma versao, nao substituir seu conteudo.
