# shared-ui-kit Specification

## Purpose

Define onde mora o arquivo de cores, acentos e glifos comuns aos mods claude-ide e claude-spec, quem leva cópia dele e como o release de cada mod confere que a cópia não divergiu.

## Requirements

### Requirement: Origem dos tokens comuns
O claude-ide SHALL manter a origem do arquivo de tokens e ícones comuns (nomes de cor, os três acentos, glifos e os pedaços de desenho compartilhados). O claude-spec MUST levar uma cópia idêntica byte a byte desse arquivo, e o arquivo MUST dizer, no cabeçalho, que a origem é o claude-ide.

#### Scenario: Cópias iguais
- **WHEN** o release do ide e o do spec estão publicados
- **THEN** o arquivo de tokens do spec é idêntico byte a byte ao do ide, e o cabeçalho dos dois tem a linha que começa com `// Origem: claude-ide/mods/ide/hooks/ui-kit.ts.`

### Requirement: Conferência da cópia no release
O release do claude-spec MUST comparar a cópia com o arquivo do claude-ide clonado ao lado dele e parar, antes de mexer na versão, quando os dois divergirem. Quando o claude-ide não estiver na máquina, o release SHALL avisar que não conferiu a cópia e seguir. O release do claude-ide SHALL passar na mesma conferência, já que a origem é o próprio arquivo.

#### Scenario: Cópia divergente
- **WHEN** o arquivo de tokens do claude-spec difere do arquivo do claude-ide na mesma máquina e a pessoa roda o release do spec
- **THEN** o release para antes de mexer na versão, aponta a divergência e mostra o comando para copiar a origem

#### Scenario: Origem ausente
- **WHEN** o repositório do claude-ide não está ao lado do claude-spec e a pessoa roda o release do spec
- **THEN** o release avisa que não conferiu a cópia e segue

#### Scenario: Release sem o glance
- **WHEN** o clone do claude-project-glance não está na máquina e a pessoa roda o release do ide ou do spec
- **THEN** a conferência da cópia funciona igual, sem citar o claude-project-glance
