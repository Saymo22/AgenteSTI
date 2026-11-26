STI Agente 3.5.4 — Revisão do instalador MSI (piloto)

- MSI instala o executável e todas as bibliotecas em Program Files, incluindo o runtime Python e os módulos nativos do serviço.
- Inicialização usa bibliotecas instaladas na pasta _internal, sem extração de bibliotecas para uma pasta temporária a cada execução.
- Build executa um autoteste do agente empacotado antes de gerar o MSI e assinar a release. O teste não instala serviço nem envia dados.
- Erros 1721/1722 do MSI mostram a etapa, o programa e o caminho do log para facilitar o diagnóstico.
- Mantém início antes do login, funcionamento após logoff, configuração e UUID existentes e assinatura STI da release.
- Usa protocolo 3, compatível com o servidor atualizado para a 3.5.3.

Instale STI_Agente_3.5.4.msi, mantendo agent-config.json ao lado do MSI ou indicando sua localização na tela.
Para o servidor atual, confira STI_SERVER_IP=10.2.116.209 e STI_SERVER_PORT=5000 no JSON,
preservando o token real. A versão não troca automaticamente o endereço de configurações existentes.
Não execute apenas o EXE nem copie o EXE sem as bibliotecas. O MSI contém todos os arquivos necessários.

A causa da falha na estação não foi confirmada pelo log recebido, que apontava arquivo MSI não encontrado.
Esta versão revisa o empacotamento e o diagnóstico; valide instalação, reinício, logoff e comunicação
em uma estação piloto com Kaspersky ativo. O formato MSI não garante aceitação pelo antivírus.
