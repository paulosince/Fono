# Inventário funcional — referência estática
Base: scripts e index.html da branch de migração, antes da reorganização funcional. Não constitui teste executado.

| Área | Comportamentos a preservar |
|---|---|
| Deck | Embaralhamento, paginação, navegação anterior/próxima, teclado, arraste, swipe, abertura por toque, layout responsivo |
| História | Abertura e retorno, histórico do navegador, transição do card, opções embaralhadas, erros, acertos, feedback, confete |
| Etapas | Ideia principal, identificação de pista, inferência, desbloqueio progressivo, foco, feedback |
| Preferências | Português, inglês, italiano; preferência de animação e movimento reduzido |
| Perfil | Avatar, identificação, verificação, progresso por usuário, navegação em quatro abas para papéis autorizados, transições e foco |
| Expressar / Entrelinhas | Conteúdo introdutório e indicações de disponibilidade existentes |
| Conta | Google, link por e-mail, sessão, saída, avatar, mensagens localizadas |
| Editor | Autorização author/reviewer, convites, alterações, revisão, publicação, preview, métricas, usuários, grafos |
| Legal | Rotas privacy e terms, links públicos e de perfil |
| PWA | Manifesto, instalação, cache do shell e histórias, atualização e recarga segura |

## Evidências e limites
Inspeção estática de app-v12.js, profile-v1.js, editor-v1.js, story-stages-v1.js, account-v1.js, sw.js e index.html. Capturas de referência e execução de fluxos ainda pendentes. O inventário deve ser confrontado com os testes de navegador; não presume equivalência funcional.
