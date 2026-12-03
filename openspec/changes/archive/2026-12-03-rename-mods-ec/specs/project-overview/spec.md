## RENAMED Requirements

- FROM: `### Requirement: Comando /projeto`
- TO: `### Requirement: Comando /ec-projeto`

## MODIFIED Requirements

### Requirement: Aba Projeto sem outro plugin
A aba Projeto SHALL mostrar os dados do projeto com só o ec-ide instalado. O ide MUST NOT ler `project.json` nem depender de outro plugin para essa aba.

#### Scenario: Só o ide instalado
- **WHEN** o project-glance não está instalado e a pessoa abre a aba Projeto (`5` em CODE ou `ctrl+x 8`)
- **THEN** a aba mostra o nome do projeto, o git, as linguagens e a stack

#### Scenario: Arquivo antigo na pasta da sessão
- **WHEN** existe um `project.json` antigo em `$XDG_RUNTIME_DIR/claude-mods/<sessão>/` com outro nome de projeto
- **THEN** a aba ignora o arquivo e mostra o que o ide coletou

### Requirement: Quando os dados são atualizados
Os dados do projeto SHALL ser lidos de novo ao iniciar a sessão, ao fim de cada turno, ao mudar de diretório, a cada 20 segundos, ao tocar em atualizar (`r`) e ao rodar `/ec-projeto`. Duas leituras MUST NOT rodar ao mesmo tempo: um pedido que chega durante uma leitura agenda uma única leitura nova logo depois dela, e quem pediu espera essa leitura. Cada comando da leitura tem limite de 10 segundos.

#### Scenario: Commit feito pelo Claude
- **WHEN** o Claude faz um commit durante um turno
- **THEN** ao fim do turno a aba mostra o hash e o assunto do commit novo

#### Scenario: Troca de diretório durante uma leitura
- **WHEN** uma leitura está em andamento e a sessão muda de diretório
- **THEN** quando a leitura em curso termina, roda outra, e a aba passa a mostrar o projeto do diretório novo

#### Scenario: Leitura falha ou demora
- **WHEN** o `git ls-files` passa de 10 segundos ou o `git` não está instalado
- **THEN** a seção afetada fica sem dado, as outras aparecem e o painel continua respondendo

### Requirement: Comando /ec-projeto
`/ec-projeto` SHALL ser um comando do ec-ide que pede uma leitura, espera ela terminar e imprime no chat o resumo do projeto (nome, versão, caminho, git, remoto, último commit, linguagens e stack), com o painel aberto, recolhido ou sem doca. Sem nenhum dado, ele imprime `Não consegui ler o projeto.`

#### Scenario: /projeto logo no início
- **WHEN** a primeira leitura da sessão ainda não terminou e a pessoa roda `/ec-projeto`
- **THEN** o comando espera a leitura e imprime o resumo, nunca um resumo vazio

#### Scenario: Painel recolhido
- **WHEN** o painel está recolhido e a pessoa roda `/ec-projeto`
- **THEN** o chat recebe o resumo e o painel continua recolhido

