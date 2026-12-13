# State — esquema de migração

O singleton é a fonte de verdade em memória. Estado persistido é uma representação serializada, não uma segunda autoridade concorrente.

| Slice | Campos iniciais / origem |
|---|---|
| session | user, role, sessionStatus; conta, perfil e editor |
| preferences | lang, reducedMotion, systemReducedMotion; perfil e app |
| navigation | section, storyOpen, dockPending, deckError; perfil |
| stories | catalog, order, busy, story, optionOrder, wrong, solved; app |
| stages | storyId, levels, open, unlocked, solved, picker; etapas |
| progress | registros por usuário, hidratação; perfil |
| editor | published, preview, visited, inviteStatus; editor |
| connectivity | online, syncStatus, pendingCount; infraestrutura |

## Limites
Tokens, promises, AbortControllers, handles de animação, elementos DOM e callbacks são recursos operacionais privados dos módulos responsáveis, não dados serializáveis do State. Epochs de operações assíncronas permanecem privados aos serviços. A autorização efetiva permanece no servidor.

## Derivações
enabled = usuário autenticado com role author ou reviewer; outsideDeck = enabled e section diferente de stories. A identidade da aplicação deriva da sessão; credentialOwner é um guard privado do ciclo de vida do token, não fonte de identidade. Animações efetivas derivam das preferências e permissões. O catálogo do perfil deriva de stories.catalog e preferences.lang. Idioma do DOM deriva de preferences.lang.

## Migração
Preservar ordem de eventos, inicialização e comportamento de sessão. Migrar por slice, remover fontes antigas após equivalência verificada. Arrays e objetos aninhados precisam de mutações observáveis e snapshots protegidos. Não persistir tokens. Não presumir que todas as operações remotas podem ser enfileiradas offline.
