# project-glance-band Specification

## Purpose

Define o papel da faixa do project-glance no conjunto de mods: origem da paleta e dos ícones comuns, lugar único do estado do git do projeto e indicador de qual painel está em modo CODE.

## Requirements

### Requirement: Origem dos tokens comuns
O project-glance SHALL manter o arquivo de tokens e ícones comuns (nomes de cor, os três acentos, glifos). O claude-ide e o claude-spec MUST levar cópias idênticas desse arquivo, e uma verificação no release de cada mod MUST falhar quando a cópia divergir da origem disponível na máquina.

#### Scenario: Cópia divergente
- **WHEN** o arquivo de tokens do claude-spec difere do arquivo do project-glance na mesma máquina e a pessoa roda o release do spec
- **THEN** o release para antes de mexer na versão e aponta a divergência

#### Scenario: Origem ausente
- **WHEN** o repositório do project-glance não está na máquina
- **THEN** o release avisa que não conferiu a cópia e segue

### Requirement: Lugar único do estado do git
A faixa do glance SHALL ser o único lugar que mostra branch, à frente/atrás e limpo/sujo do projeto. O cabeçalho e a status line do claude-ide MUST NOT repetir esses dados; a aba Git do ide continua mostrando o que precisa para operar (arquivos, stage, operação em curso).

#### Scenario: Status line sem branch
- **WHEN** o ide e o glance estão ativos num repositório limpo
- **THEN** só a faixa do glance mostra o branch e `✓ limpo`

### Requirement: Chip do mod em CODE
Enquanto um painel do claude-ide ou do claude-spec estiver em CODE, a primeira linha da faixa do glance SHALL mostrar um chip com o modo e o mod (`CODE · spec` ou `INSERT · spec`) na ponta direita, em `inverseText` sobre `claude`. Sem painel em CODE, o chip MUST sumir sem deixar espaço.

#### Scenario: Entrar no CODE do spec
- **WHEN** a pessoa pressiona `ctrl+x 9`
- **THEN** a faixa do glance mostra `CODE · spec` em até 2 segundos e, depois de um `esc`, deixa de mostrar em até 2 segundos

#### Scenario: Sessão anterior caiu em CODE
- **WHEN** uma sessão terminou à força com o spec em CODE e a pessoa a retoma
- **THEN** o chip não aparece até um painel entrar em CODE de novo

#### Scenario: Mod recarregado no meio da sessão
- **WHEN** o spec está em CODE e o módulo dele para de responder (crash ou `/reload-plugins`) sem voltar ao painel
- **THEN** o chip some em no máximo 60 segundos

#### Scenario: Troca de painel
- **WHEN** o spec está em CODE e a pessoa pressiona `ctrl+x 0`
- **THEN** o chip passa a mostrar `CODE · ide`

### Requirement: Faixa sem mods parceiros
Sem o claude-ide e o claude-spec instalados, a faixa do glance SHALL ficar como hoje, sem chip e sem erro.

#### Scenario: Só o glance instalado
- **WHEN** só o project-glance está ativo
- **THEN** a faixa mostra identidade, git, linguagens, stack e último commit como antes
