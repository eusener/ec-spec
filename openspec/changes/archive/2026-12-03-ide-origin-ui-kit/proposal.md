# Proposal

## Why

O plugin project-glance foi aposentado na 0.7.0 do ide, mas o `ui-kit.ts` dele continua sendo a origem que o release do ide e o do spec conferem. Por isso, publicar qualquer um dos dois ainda exige o clone do claude-project-glance na máquina, e mudar o `ui-kit.ts` exige editar um repositório que não é mais mantido. Ver `INTENT.md`.

## What Changes

- O `claude-ide/mods/ide/hooks/ui-kit.ts` passa a ser a origem do arquivo de tokens comuns. O comentário de cabeçalho diz isso, e o do claude-spec continua como cópia idêntica byte a byte.
- O `scripts/check-ui-kit.sh` dos dois repositórios passa a comparar com `../claude-ide/mods/ide/hooks/ui-kit.ts`, e não mais com o arquivo do claude-project-glance. O script fica igual nos dois repositórios.
- Saem do `ui-kit.ts` a constante `GLANCE_FILE`, que nenhum mod usa desde o ide 0.7.0, e os comentários que falam da faixa do glance. Cores, glifos e funções em uso não mudam.
- O ide e o spec ganham um release patch (0.7.1 e 0.6.5) com o `ui-kit.ts` novo, sem mudança de comportamento.
- Os READMEs do claude-ide, do claude-spec e do claude-project-glance deixam de dizer que o clone do glance é necessário para publicar.
- A spec `project-glance-band`, que só guarda o requisito da origem dos tokens, é aposentada, e o requisito passa para uma capability nova, `shared-ui-kit`, com o ide como origem.

## Capabilities

### New Capabilities

- `shared-ui-kit`: o arquivo de tokens e ícones comuns aos mods: qual mod guarda a origem, quem leva cópia e como o release confere a cópia.

### Modified Capabilities

- `project-glance-band`: o único requisito restante, "Origem dos tokens comuns", sai, e a capability é aposentada pelo `retire_capabilities: true` declarado no `.openspec.yaml` da change.

## Impact

- claude-ide: `mods/ide/hooks/ui-kit.ts`, `scripts/check-ui-kit.sh`, `README.md`, `mods/ide/README.md`, versão do ide.
- claude-spec: `mods/spec/hooks/ui-kit.ts`, `scripts/check-ui-kit.sh`, `README.md`, `mods/spec/README.md`, versão do spec, `openspec/specs/`.
- claude-project-glance: só o `README.md`.
- Nenhuma mudança visível nos painéis.
