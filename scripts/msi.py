"""MSI x64 por máquina; serviço instalado e controlado pelas tabelas nativas."""
import uuid
import hashlib
from pathlib import Path

from sti.comum.msi import SERVICE_UPGRADE_CODE, REGISTRY_KEY, product_code, msi_version
from sti.comum.servico import SERVICE_NAME, SERVICE_DISPLAY_NAME


def payload_files(agent, payload_root=None):
    agent = Path(agent).resolve()
    if payload_root is None:
        return [(Path('STI_Agente.exe'), agent)]
    root = Path(payload_root).resolve()
    if agent != root / 'STI_Agente.exe':
        raise ValueError('O executável deve estar na raiz do pacote do agente.')
    result = []
    for path in sorted(root.rglob('*')):
        if path.is_symlink() or path.stat().st_file_attributes & 0x400:
            raise ValueError('O pacote não pode conter links ou redirecionamentos.')
        if path.is_file():
            if path.resolve().parent != root and root not in path.resolve().parents:
                raise ValueError('Arquivo fora da pasta do pacote.')
            result.append((path.relative_to(root), path))
    if not agent.is_file() or not (root / '_internal' / 'python312.dll').is_file():
        raise ValueError('Pacote incompleto: executável ou runtime Python ausente.')
    return result


def build_msi(agent, destination, version, payload_root=None):
    import msilib
    from msilib import schema, sequence

    version = msi_version(version)
    agent, destination = Path(agent).resolve(), Path(destination).resolve()
    payload = payload_files(agent, payload_root)
    destination.parent.mkdir(parents=True, exist_ok=True)
    if destination.exists():
        destination.unlink()
    db = msilib.init_database(str(destination), schema, 'STI Agente', product_code(version), version, 'STI')
    summary = db.GetSummaryInformation(20)
    summary.SetProperty(7, 'x64;1033')
    summary.SetProperty(15, 2)  # compressed; instalação elevada por máquina
    summary.Persist()
    msilib.add_tables(db, sequence)
    add = lambda table, rows: msilib.add_data(db, table, rows)
    add('Property', [('UpgradeCode', SERVICE_UPGRADE_CODE), ('ALLUSERS', '1'), ('STI_INSTALL_MODE', 'service'),
        ('ARPNOMODIFY', '1'), ('ARPURLINFOABOUT', 'https://github.com/Saymo22/AgenteSTI'),
        ('SecureCustomProperties', 'STI_CONFIGFILE;STI_LEGACYDIR;STI_USERSID;STI_OLDPRODUCTS;STI_NEWERPRODUCTS'),
        ('REINSTALLMODE', 'amus'), ('MsiLogging', 'voicewarmup')])
    add('Directory', [('TARGETDIR', None, 'SourceDir'), ('ProgramFiles64Folder', 'TARGETDIR', '.'),
        ('STIVENDOR', 'ProgramFiles64Folder', 'STI'), ('INSTALLDIR', 'STIVENDOR', 'AgentService')])
    guid = lambda name: '{' + str(uuid.uuid5(uuid.UUID(SERVICE_UPGRADE_CODE), name)).upper() + '}'
    add('Component', [('AgentComponent', guid('agent'), 'INSTALLDIR', 256, None, 'AgentExe'),
        ('MarkerComponent', guid('marker'), 'INSTALLDIR', 260, None, 'InstallDirRegistry')])
    add('Feature', [('AgentFeature', None, 'STI Agente', 'Serviço de inventário e monitoramento STI', 1, 1, 'INSTALLDIR', 0)])
    add('FeatureComponents', [('AgentFeature', name) for name in ('AgentComponent', 'MarkerComponent')])
    cab = msilib.CAB('AgentCab')
    directories = {Path('.'): 'INSTALLDIR'}
    short_names = set()
    for relative, source in payload:
        parent = Path('.')
        for part in relative.parts[:-1]:
            child = parent / part
            if child not in directories:
                digest = hashlib.sha256(child.as_posix().encode('utf-8')).hexdigest()
                identifier = 'Dir_' + digest[:24]
                add('Directory', [(identifier, directories[parent], 'D'+digest[:7]+'|'+part)])
                directories[child] = identifier
            parent = child
        main = relative == Path('STI_Agente.exe')
        digest = hashlib.sha256(relative.as_posix().encode('utf-8')).hexdigest()
        identifier = 'AgentExe' if main else 'File_' + digest[:24]
        component = 'AgentComponent' if main else 'Component_' + digest[:24]
        if not main:
            add('Component', [(component, guid('payload:'+relative.as_posix()), directories[parent], 256, None, identifier)])
            add('FeatureComponents', [('AgentFeature', component)])
        short = 'AGENTE.EXE' if main else 'F'+digest[:7]
        if (parent, short) in short_names:
            raise ValueError('Colisão de nome curto no pacote MSI.')
        short_names.add((parent, short))
        index, identifier = cab.append(str(source), relative.name, identifier)
        add('File', [(identifier, component, short+'|'+relative.name, source.stat().st_size,
                      version+'.0' if main else None, None, 512, index)])
    add('Registry', [('InstallDirRegistry', 2, REGISTRY_KEY, 'InstallDir', '[INSTALLDIR]', 'MarkerComponent'),
        ('ProductRegistry', 2, REGISTRY_KEY, 'ProductCode', '[ProductCode]', 'MarkerComponent'),
        ('VersionRegistry', 2, REGISTRY_KEY, 'Version', '[ProductVersion]', 'MarkerComponent'),
        ('ModeRegistry', 2, REGISTRY_KEY, 'Mode', 'service', 'MarkerComponent'),
        ('PreferenceRegistry', 2, REGISTRY_KEY, 'Startup', '1', 'MarkerComponent')])
    add('RegLocator', [('MachineDirectory', 2, REGISTRY_KEY, 'InstallDir', 2 | 16),
                       ('LegacyDirectory', 1, REGISTRY_KEY, 'InstallDir', 2 | 16)])
    add('AppSearch', [('INSTALLDIR', 'MachineDirectory'), ('STI_LEGACYDIR', 'LegacyDirectory')])
    # Escopo separado: um MSI por usuário não é removido dentro da transação SYSTEM.
    add('Upgrade', [(SERVICE_UPGRADE_CODE, None, version, None, 1, None, 'STI_OLDPRODUCTS'),
                   (SERVICE_UPGRADE_CODE, version, None, None, 2, None, 'STI_NEWERPRODUCTS')])
    add('LaunchCondition', [('VersionNT64', 'O STI Agente requer Windows de 64 bits.'),
                           ('NOT STI_NEWERPRODUCTS', 'Uma versão mais recente já está instalada.')])
    add('Error', [(1721, 'Erro 1721: o Windows não conseguiu executar uma etapa do STI Agente. Etapa: [2]. Programa: [3]. Comando: [4]. Log: [MsiLogFileLocation]'),
                  (1722, 'Erro 1722: uma etapa do STI Agente terminou com falha. Etapa: [2]. Programa: [3]. Comando: [4]. Log: [MsiLogFileLocation]. Consulte também ProgramData\\STIService\\logs\\instalador.log.')])
    add('ServiceInstall', [('AgentService', SERVICE_NAME, SERVICE_DISPLAY_NAME, 16, 2, 32769,
        None, None, None, None, '--service', 'AgentComponent',
        'Inventário e monitoramento STI, inclusive sem usuário conectado.')])
    add('ServiceControl', [('AgentServiceControl', SERVICE_NAME, 163, None, 1, 'AgentComponent')])
    add('CustomAction', [('CaptureUserSid', 51, 'STI_USERSID', '[UserSID]'),
        # A barra final do InstallDir antigo escapava a aspa no parser do Windows.
        # O sufixo \\. mantém diretórios com ou sem barra final como um único argumento.
        ('ConfigureService', 3090, 'AgentExe', '--msi-service-configure "[INSTALLDIR]." "[STI_CONFIGFILE]" "[OriginalDatabase]" "[STI_LEGACYDIR]\\." "[STI_USERSID]"'),
        ('ConfigureRecovery', 3090, 'AgentExe', '--msi-service-recovery')])
    for action, number in [('RemoveExistingProducts', 1550), ('LaunchConditions', 1390)]:
        view = db.OpenView(f"UPDATE `InstallExecuteSequence` SET `Sequence`={number} WHERE `Action`='{action}'")
        view.Execute(None)
        view.Close()
    add('InstallExecuteSequence', [('CaptureUserSid', 'NOT STI_USERSID', 430),
        ('ConfigureService', 'NOT REMOVE~="ALL"', 4100),
        ('ConfigureRecovery', 'NOT REMOVE~="ALL"', 5850)])
    add('InstallUISequence', [('CaptureUserSid', 'NOT STI_USERSID', 430),
        ('ConfigurationDialog', 'NOT REMOVE~="ALL"', 1290)])
    dialog = msilib.Dialog(db, 'ConfigurationDialog', 50, 50, 400, 250, 3,
        'STI Agente [ProductVersion]', 'ConfigPath', 'Install', 'Cancel')
    dialog.text('Title', 20, 12, 360, 20, 3, 'Instalar o serviço de monitoramento STI')
    dialog.text('Help', 20, 40, 360, 48, 3,
        'Funciona antes do login e após sair do Windows. Requer autorização de administrador. Informe agent-config.json ou deixe o arquivo ao lado do MSI.')
    dialog.control('ConfigPath', 'Edit', 20, 92, 360, 20, 3, 'STI_CONFIGFILE', None, 'LegacyPath', None)
    dialog.text('LegacyHelp', 20, 122, 360, 30, 3,
        'Migrar instalação anterior: confirme a pasta do agente do usuário. Deixe vazio para instalação nova.')
    dialog.control('LegacyPath', 'Edit', 20, 156, 360, 20, 3, 'STI_LEGACYDIR', None, 'Install', None)
    dialog.text('LogHelp', 20, 182, 360, 16, 3, 'Em caso de falha, a mensagem informa a etapa e o caminho do log.')
    dialog.pushbutton('Install', 210, 200, 78, 24, 3, 'Instalar', 'Cancel').event('EndDialog', 'Return')
    dialog.pushbutton('Cancel', 298, 200, 78, 24, 3, 'Cancelar', 'ConfigPath').event('EndDialog', 'Exit')
    cab.commit(db)
    db.Commit()
    return destination
