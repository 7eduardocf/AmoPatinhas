# Testes manuais do AmoPatinhas

Lista de testes para conferir o sistema inteiro. Cada linha diz o que fazer e o que tem que
acontecer. Na última coluna, anote "sim" ou "não".

## Antes de começar

1. Na pasta `backend`, rode `npm run db:seed` para o banco voltar ao estado inicial.
2. Ligue a API (`npm run dev` na pasta `backend`) e o site (`npm start` na pasta `frontend`).
3. Abra http://localhost:4200.

Todas as contas de teste usam a senha `Demo@2026`. Com `DADOS_DEMONSTRATIVOS=true` no `.env`, dá
para entrar nelas pelo "Acesso rápido de demonstração", na tela Entrar, sem digitar a senha.

## Visitante (sem login)

| Nº | O que fazer | Resultado esperado | Passou? |
| --- | --- | --- | --- |
| 1 | Buscar "Compensa" na página inicial | Aparecem os animais desse bairro | |
| 2 | Buscar `AP-2026-0001` na página inicial | Abre direto a ficha do Tucumã | |
| 3 | Buscar o microchip `999000000000017` | Aparece o Pipoca, que está perdido | |
| 4 | Em Adoção, filtrar por Espécie "Gato" e depois clicar em "Limpar filtros" | Mostra só gatos; depois voltam todos | |
| 5 | Abrir a ficha de um animal | O microchip mostra só os 4 últimos dígitos e a ficha de saúde está em ordem de data | |
| 6 | Abrir "ONGs e clínicas" | O mapa e a lista aparecem; a "ONG Ponta Negra" (ainda não aprovada) não aparece | |
| 7 | Fazer uma denúncia sem identificação e consultar o protocolo | O protocolo segue a ordem de cadastro (`DEN-2026-0004`); a consulta mostra o status "Registrada" | |
| 8 | Tentar enviar uma denúncia com descrição de 5 letras | O formulário não envia e mostra o erro | |
| 9 | Na ficha do Pipoca (`AP-2026-0017`), clicar em "Avisar que encontrei" e enviar | Aparece a confirmação de aviso enviado | |
| 10 | Abrir `localhost:4200/animais/AP-2026-9999` | Aparece "Animal não encontrado" | |

## Conta e login

| Nº | O que fazer | Resultado esperado | Passou? |
| --- | --- | --- | --- |
| 11 | Criar conta com o CPF `111.111.111-11` | Erro de CPF inválido | |
| 12 | Criar conta com duas senhas diferentes, ou sem aceitar os termos | A conta não é criada | |
| 13 | Criar conta com o e-mail `tutor1@example.org` | "Já existe uma conta com este e-mail." | |
| 14 | Entrar com a senha errada | "E-mail ou senha incorretos." | |
| 15 | Abrir `localhost:4200/painel` sem login | Vai para a tela de login e, depois de entrar, volta ao painel | |

## Tutor

| Nº | Conta | O que fazer | Resultado esperado | Passou? |
| --- | --- | --- | --- | --- |
| 16 | tutor2@example.org | Pedir a adoção da Iara (`AP-2026-0006`) e repetir o pedido | Primeiro "Pedido enviado"; depois "Você já tem um pedido em andamento" | |
| 17 | tutor2@example.org | Abrir "Cadastrar meu animal" | As únicas situações são "Com tutor" e "Perdido" | |
| 18 | tutor1@example.org | Abrir "Avisos de encontrados" e marcar o aviso como lido | Aparece o aviso do Pipoca; o selo "Novo" some | |
| 19 | qualquer tutor | Abrir a ficha de um animal | O formulário "Registrar na ficha de saúde" não aparece | |

## ONG

| Nº | Conta | O que fazer | Resultado esperado | Passou? |
| --- | --- | --- | --- | --- |
| 20 | ong@example.org | Cadastrar um animal com foto | O sistema gera um código novo (`AP-2026-0019`) e o animal aparece na Adoção | |
| 21 | ong@example.org | Cadastrar um animal com o microchip `999000000000001` | "Já existe um animal cadastrado com este microchip." | |
| 22 | ong@example.org | Em Adoções, colocar o pedido do Tucumã em análise e aprovar | O Tucumã fica "Adotado", some da Adoção e aparece em "Animais" da tutor2 | |
| 23 | ong@example.org | Abrir `localhost:4200/painel/animais/AP-2026-0003/editar` (animal de outra ONG) | "Só o responsável pelo animal pode editar este cadastro." | |
| 24 | ong.nova@example.org | Abrir o painel | Aviso de que a ONG aguarda aprovação, sem opção de cadastrar animal | |

## Clínica

| Nº | Conta | O que fazer | Resultado esperado | Passou? |
| --- | --- | --- | --- | --- |
| 25 | clinica@example.org | Abrir a ficha da Tainá (`AP-2026-0004`) e registrar uma vacina | A vacina aparece no histórico de saúde | |
| 26 | clinica@example.org | Olhar o menu do painel | Não existe a opção "Animais" | |

## Administração

| Nº | Conta | O que fazer | Resultado esperado | Passou? |
| --- | --- | --- | --- | --- |
| 27 | admin@example.org | Em Denúncias, mudar a denúncia do teste 7 para "Em análise" e consultar o protocolo sem login | A denúncia aparece na lista; a consulta mostra o status novo | |
| 28 | admin@example.org | Aprovar a "ONG Ponta Negra" | Ela passa a aparecer em "ONGs e clínicas" | |
| 29 | admin@example.org | Em Usuários, desativar a tutor2, tentar entrar com ela e depois reativar | O login é recusado com aviso de conta desativada; depois ela volta a entrar | |
| 30 | admin@example.org | Em Relatórios, mudar o período | Os números mudam | |

## Geral

| Nº | O que fazer | Resultado esperado | Passou? |
| --- | --- | --- | --- |
| 31 | Apertar `F12`, ativar o modo celular e navegar | O menu vira um botão e nada fica cortado | |
| 32 | Na página inicial, apertar `Tab` | O primeiro item com foco é o link "Pular para o conteúdo" | |
| 33 | Parar a API com `Ctrl + C` e recarregar o site | Aparece a mensagem de erro com o botão "Tentar novamente" | |
| 34 | Rodar `npm test` e `npm run test:integracao` no `backend`, e `npm test` no `frontend` | Todos os testes automáticos passam (18, 38 e 37) | |

## Acesso rápido e senha

| Nº | O que fazer | Resultado esperado | Passou? |
| --- | --- | --- | --- |
| 35 | Na tela Entrar, digitar uma senha e clicar no ícone de olho; clicar de novo | A senha aparece e depois volta a ficar escondida. No cadastro, os dois campos de senha têm o mesmo botão | |
| 36 | Na tela Entrar, clicar em "Abrigo Rio Negro" no acesso rápido | Entra no painel da ONG sem digitar e-mail e senha | |
| 37 | No painel, clicar em "Trocar de conta" e escolher a Clínica | Volta para a tela Entrar e entra na conta da clínica | |
| 38 | Colocar `DADOS_DEMONSTRATIVOS=false` no `.env`, reiniciar a API e abrir a tela Entrar | O acesso rápido não aparece (depois, volte para `true`) | |

## Dados do tutor e histórico

| Nº | Conta | O que fazer | Resultado esperado | Passou? |
| --- | --- | --- | --- | --- |
| 39 | tutor1@example.org | Abrir a ficha do Pipoca (`AP-2026-0017`) | Aparecem nome, e-mail e telefone do tutor, com o aviso de que só ele e a administração veem | |
| 40 | sem login e tutor2@example.org | Abrir a mesma ficha | Aparece só "Este animal tem tutor desde...", sem nome nem contato | |
| 41 | sem login | Abrir a ficha do Caju (`AP-2026-0013`) | O "Histórico de responsáveis" mostra o Lar Temporário Flores (de 14/02/2026 a 09/08/2026) e o tutor atual, sem o nome | |
| 42 | admin@example.org | Cadastrar animal, escolher "Um tutor", e-mail `tutor2@example.org` e situação "Com tutor" | O animal é criado com a tutora como responsável e aparece em "Animais" da tutor2 | |
| 43 | admin@example.org | Repetir o teste 42 com o e-mail `ong@example.org` | "Não encontramos uma conta de tutor ativa com este e-mail." | |

## Acessibilidade

| Nº | O que fazer | Resultado esperado | Passou? |
| --- | --- | --- | --- |
| 44 | Na barra do topo, clicar em **A+** duas vezes, trocar de página e depois clicar em **A** | O texto aumenta, continua grande na outra página e volta ao normal | |
| 45 | Clicar em **Alto contraste** e depois clicar de novo | Fundo preto, texto branco e links amarelos; depois volta ao normal | |
| 46 | Clicar em **Libras** com internet; repetir sem internet | Abre o tradutor VLibras; sem internet, aparece o aviso de que ele precisa de internet | |
| 47 | Apertar `Alt + 2` e depois `Alt + 3` (no Firefox, `Alt + Shift` + o número) | O foco vai para o menu e depois para o rodapé | |
| 48 | Abrir a página "Acessibilidade" pela barra do topo ou pelo rodapé | A página explica os recursos e os atalhos | |

## Depois dos testes

Rode `npm run db:seed` de novo na pasta `backend` para o banco voltar ao estado inicial.

Esta lista preenchida pode virar o quadro de testes funcionais na seção de Resultados do artigo.
