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
