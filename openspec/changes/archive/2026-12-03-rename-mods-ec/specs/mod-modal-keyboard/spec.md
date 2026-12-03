## MODIFIED Requirements

### Requirement: Entrar no CODE pelo prompt
Cada mod SHALL ter um único atalho `ctrl+x <dígito>` que, do prompt, abre o painel (se fechado ou recolhido) e o põe em CODE: `ctrl+x 0` no ec-ide e `ctrl+x 9` no ec-spec. O atalho de uma aba que já está à mostra MUST pôr o painel em CODE; o de uma aba escondida troca de aba e mantém o modo. Com o painel numa aba escondida da doca, o atalho de entrar e os de aba MUST trazê-lo à frente, em CODE. O cursor, o filtro e o texto dos campos sobrevivem à ida e volta entre NORMAL e CODE.

#### Scenario: ctrl+x 9 com o painel fechado
- **WHEN** o painel do spec está fechado e a pessoa pressiona `ctrl+x 9` no prompt
- **THEN** o painel abre em CODE na última aba usada

#### Scenario: Atalho da aba já aberta
- **WHEN** o ide mostra a aba Git em NORMAL e a pessoa pressiona `ctrl+x 4`
- **THEN** o painel do ide entra em CODE na aba Git

#### Scenario: Volta ao CODE preserva o estado
- **WHEN** o cursor do spec está na terceira change em CODE, a pessoa pressiona `esc`, digita no prompt e pressiona `ctrl+x 9`
- **THEN** o painel volta ao CODE com o cursor na terceira change

#### Scenario: Painel numa aba escondida da doca
- **WHEN** o ide e o spec estão abertos na mesma doca, o ide à mostra, e a pessoa pressiona `ctrl+x 9` (ou `ctrl+x 7`)
- **THEN** o spec vem à frente em CODE (na aba Deps, no segundo caso)

