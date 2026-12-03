STI Agente 3.5.6 — Correção de instalação em estações com política de serviço

- Remove a ação `ConfigureRecovery` da transação do Windows Installer. A evidência da estação piloto mostrou que essa ação acionava rollback no `InstallFinalize`.
- O `STIAgente` continua sendo criado, iniciado e configurado nativamente pelo MSI.
- Após iniciar como LocalSystem, o próprio serviço tenta habilitar a recuperação automática. Se uma política corporativa impedir essa preferência, registra o aviso e continua monitorando normalmente.
- Mantém a correção 3.5.5: não há ação `CommitMigration` dentro da transação do MSI.

Use `STI_Agente_3.5.6.msi`. Não reutilize o MSI 3.5.5 que apresentou rollback.
