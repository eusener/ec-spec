# Spec Delta

## REMOVED Requirements

### Requirement: Lugar único do estado do git
**Reason**: A faixa do glance não existe mais desde a 0.4.0, e o glance sai nesta change. O estado do git do projeto fica na aba Projeto do claude-ide.
**Migration**: Coberto pelo requisito "Lugar único do estado do git" de `project-overview`.

### Requirement: Chip do mod em CODE
**Reason**: O chip era desenhado pela faixa do glance, que não existe mais. O ide e o spec já mostram o próprio modo no cabeçalho e na status line.
**Migration**: Nenhuma. O requisito "Indicador de modo" de `mod-modal-keyboard` continua valendo para cada painel.

### Requirement: Faixa sem mods parceiros
**Reason**: Não há mais faixa do glance.
**Migration**: Nenhuma. Os dados que a faixa mostrava estão na aba Projeto e no `/projeto` do claude-ide.
