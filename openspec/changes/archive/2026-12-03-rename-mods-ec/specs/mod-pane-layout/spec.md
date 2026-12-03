## MODIFIED Requirements

### Requirement: Cabeçalho em régua
O cabeçalho de cada painel SHALL ocupar uma linha no formato da régua do glance: `──`, o nome do mod em `claude`, a versão em `subtle` e a régua até a borda. Na ponta direita ficam a etiqueta de modo e o botão de atualizar. O nome da pasta e o branch MUST NOT aparecer no cabeçalho.

#### Scenario: Cabeçalho do spec
- **WHEN** o painel do spec abre em NORMAL numa pasta com OpenSpec
- **THEN** a primeira linha é `── ec-spec v<versão do plugin.json> ───…` seguida só do botão de atualizar

### Requirement: Linha do painel recolhido
Enquanto o painel estiver recolhido (pelo `[-]`, pelo `-` ou pelo `/ec-spec` ou `/ec-sidebar`), a faixa acima do prompt SHALL mostrar uma linha `── ec-spec [+] ctrl+x 9 abre` (no ide, `── ec-ide [+] ctrl+x 0 abre`). Um clique nela ou o atalho reabre o painel em CODE na mesma aba, com o mesmo cursor e filtro. Com o painel aberto, a linha MUST NOT aparecer.

#### Scenario: Linha depois de recolher
- **WHEN** a pessoa recolhe o spec com `-`
- **THEN** a faixa acima do prompt mostra `── ec-spec [+] ctrl+x 9 abre`

#### Scenario: Reabrir pelo atalho
- **WHEN** o spec está recolhido e a pessoa pressiona `ctrl+x 9`
- **THEN** o painel volta em CODE na aba Detalhe e a linha de recolhido some

