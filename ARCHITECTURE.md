# FonoMundi — Contrato arquitetural

## Restrições
Preservar funcionalidades, aparência, marcação visual, gestos, animações e transições aprovadas. Trabalhar na branch de migração, sem execução local sem autorização. Não publicar antes da validação.

## Princípios
- ES Modules com dependências explícitas e inicialização coordenada.
- State singleton por contexto JavaScript, exportação constante, sem construtor ou factory pública, identidade não substituível. URL canônica de importação. Estado completo, encapsulado, mutações controladas, subscrições granulares, estados derivados sem duplicação.
- Componentes reutilizáveis, DOM estável, atualização pontual, preservação de foco, scroll e identidade.
- App shell persistente e camadas espaciais; transições CSS quando equivalentes às existentes.
- SRP, DRY, domínio independente da UI e infraestrutura; design tokens sem alteração visual.
- Offline-first: IndexedDB, Cache Storage, Service Worker, outbox, sincronização idempotente quando aplicável, fallback foreground para iOS. Não persistir credenciais ou conteúdo privado sem política explícita; não alterar semântica de negócio ou autorização.
- Versionamento coerente, testes unitários, regressão funcional e visual, rollback.
- Exceções relevantes exigem justificativa e aprovação prévia.

## Critério de conclusão
Implementação não equivale a validação. Registrar evidências de testes, limitações e diferenças. Não introduzir funcionalidades novas sob pretexto de refatoração.
