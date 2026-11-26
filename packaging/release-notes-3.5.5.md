STI Agente 3.5.5 — Correção da etapa CommitMigration (piloto)

- Remove a ação CommitMigration do MSI, identificada na estação com erro 1721. O instalador não executa outra cópia do agente na fase de commit para limpar a instalação anterior.
- O serviço conclui a limpeza pendente somente após o Windows Installer estar ocioso, o produto da versão atual estar registrado por máquina e o serviço estar iniciado.
- A consulta da instalação é não bloqueante: o monitoramento continua enquanto a limpeza aguarda.
- Perfil indisponível ou falha ao encerrar o processo antigo mantêm a limpeza pendente para nova tentativa, sem abortar o MSI.
- Configuração, UUID, arquivos anteriores e regras de correspondência exata de caminho são preservados.
- Mantém o runtime completo no MSI, o início antes do login e o funcionamento após logoff.

Use STI_Agente_3.5.5.msi no lugar do pacote 3.5.4. Não substitua o conteúdo de uma release já importada.
Preserve identity.db e mantenha o agent-config.json correto disponível. Para este ambiente,
confira o servidor 10.2.116.209 e a porta 5000, preservando o token.

O erro observado identifica a falha ao executar CommitMigration; a causa do bloqueio dessa execução
não foi comprovada. Esta correção remove a execução problemática do MSI e transfere a limpeza para o serviço.
Valide o término da instalação, o serviço STIAgente, a comunicação no painel e o funcionamento após logoff
na estação piloto com Kaspersky ativo.
