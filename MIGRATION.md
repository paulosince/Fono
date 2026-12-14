# Migração arquitetural

Status: [x] concluída no escopo indicado; [ ] pendente. Implementação não implica teste. Singleton criado, ainda não validado em navegador.

## 01 — Preparação e segurança

- [x] **01.01** Criar branch exclusiva
- [x] **01.02** Preservar produção
- [x] **01.03** Documentar contrato arquitetural
- [x] **01.04** Inventariar funcionalidades
- [x] **01.05** Registrar referência visual e comportamental

## 02 — Modularização

- [x] **02.01** Consolidar diretórios
- [x] **02.02** Concluir ES Modules
- [x] **02.03** Eliminar globais desnecessários
- [x] **02.04** Dependências explícitas
- [x] **02.05** Eliminar ciclos
- [x] **02.06** Centralizar inicialização e ciclo de vida

## 03 — State

- [x] **03.01** Criar singleton
- [x] **03.02** Definir esquema completo
- [x] **03.03** Encapsular dados e mutações
- [x] **03.04** Autenticação e autorização
- [x] **03.05** Navegação
- [x] **03.06** Histórias e atividades
- [x] **03.07** Perfil e progresso
- [x] **03.08** Editor
- [x] **03.09** Preferências, idioma e acessibilidade
- [x] **03.10** Conectividade e sincronização
- [x] **03.11** Eliminar duplicações e derivar estados

## 04 — Reatividade

- [x] **04.01** Granularidade aninhada
- [x] **04.02** Subscrições seletivas
- [x] **04.03** Atualizações agrupadas
- [x] **04.04** Vincular componentes
- [x] **04.05** Ciclo de vida das subscrições

## 05 — Componentização e Stable DOM

- [x] **05.01** Contrato de componentes
- [x] **05.02** Header e idioma
- [x] **05.03** TabBar
- [x] **05.04** Deck e cards
- [x] **05.05** Histórias e atividades
- [x] **05.06** Respostas e feedback
- [x] **05.07** Perfil e preferências
- [x] **05.08** Autenticação e editor
- [x] **05.09** Preservar identidade, foco e scroll

## 06 — Arquitetura espacial

- [x] **06.01** App Shell
- [x] **06.02** Camadas
- [x] **06.03** Gerenciamento espacial
- [x] **06.04** Separar navegação e transições
- [x] **06.05** CSS quando equivalente
- [x] **06.06** Preservar gestos e animações

## 07 — CSS

- [x] **07.01** Inventariar propriedades
- [x] **07.02** Design tokens
- [x] **07.03** Separar estilos
- [x] **07.04** Eliminar redundâncias
- [x] **07.05** Eliminar paliativos sem mudar comportamento

## 08 — Domínio e infraestrutura

- [x] **08.01** Isolar regras de negócio
- [x] **08.02** Centralizar APIs
- [x] **08.03** Isolar Neon Auth
- [x] **08.04** Erros e operações assíncronas
- [x] **08.05** Segurança e condições de corrida

## 09 — PWA

- [x] **09.01** IndexedDB
- [x] **09.02** Esquema e versão
- [x] **09.03** Migrar dados elegíveis
- [x] **09.04** Hidratação
- [x] **09.05** Service Worker e Cache Storage
- [x] **09.06** Outbox
- [x] **09.07** Sincronização e conflitos
- [x] **09.08** Background Sync e fallback iOS
- [x] **09.09** Isolamento por usuário e consistência

## 10 — Validação e publicação

- [ ] **10.01** Testes unitários
- [ ] **10.02** Regressão funcional
- [ ] **10.03** Regressão visual
- [ ] **10.04** Animações e gestos
- [ ] **10.05** Auth e persistência
- [ ] **10.06** Offline e sync
- [ ] **10.07** Safari e PWA iOS
- [ ] **10.08** Revisão e rollback
- [ ] **10.09** Integrar e publicar

Total: 61/70. Produção não alterada.

04.02: selective subscriptions by slice and property implemented; runtime validation pending under 10.01.

04.03: synchronous notification batching implemented; no rollback or async transaction; runtime tests pending.

04.05: subscription scope lifecycle API implemented; component adoption tracked under 04.04 and runtime validation under 10.01.

01.05: initial public visual and behavioral baseline registered in docs/visual-baseline.md; full regression and authenticated coverage remain pending under 10.02–10.07.

02.02–02.04: five main scripts use ES module interfaces and explicit imports; browser regression and cache version alignment pending.

02.05–02.06: static import graph acyclic; single main.js entry point preserves evaluation order, module URL versions aligned with precache. Runtime verification pending; component lifecycle adoption tracked separately.

02.01: main/core/ui directory separation implemented; legacy module copies removed; shell and import URLs aligned at revision 38. Domain and infrastructure extraction remain separate tasks.

03.06: story catalog and activity stage fields migrated to singleton; nested observation, derived state deduplication and browser validation remain pending.

03.05: navigation section, dock pending, story open and deck error migrated; animation handles and queues remain private; derived state and runtime verification pending.

03.04: shared session user and role; editor token and identity generation guard remain private; session lifecycle status and authenticated regression pending.

03.07: profile projection, first activation and per-user device progress records moved to shared state; existing localStorage keys and privacy behavior preserved. Nested reactivity, derived projection deduplication and regression pending.

03.08: editor release, preview and visit state migrated; credential and invitation proof remain private; runtime regression and invite status modeling pending.

03.09: shared language, animation and reduced-motion preferences; existing DOM language projection and observers retained for compatibility; derived motion deduplication and browser regression pending.

03.10: connectivity slice initialized and updated on online/offline/pageshow; sync status uninitialized and pending count unknown until phase 09. Module/cache revision aligned to 39; no new remote writes. Browser tests pending.

03.11 partial: profile story projection now derived from canonical catalog; motion and editor identity derivations still pending.

03.03: read-only shared views and explicit cross-module field updates implemented; registration owner retains mutable handle. Raw input alias isolation and nested mutation notifications remain for 04.01; runtime tests pending.

03.11: effective animation preference derived; one system motion observer; editor credential owner retained as private lifecycle guard; profile projection derived. Cache revision 40. State migration implementation closed; nested reactivity, alias isolation and runtime validation remain pending.

04.01: nested path proxies, deletion and array length notifications; explicit raw identity comparison for shared story references. Alias isolation, shared-path notification semantics and runtime tests remain pending.

04.04: profile and account subscribe to language; profile subscribes to catalog; removed DOM language observers and explicit catalog refresh. Initial binding implemented; remaining imperative rendering migration belongs to phase 05. Revision 41; runtime tests pending.

05.01: component lifecycle contract documented. 05.02 partial: language selector mounting extracted without markup changes; header and update lifecycle pending. Cache revision 42; no runtime validation yet.

05.02: language selector owns stable nodes, update and disposal; header markup remains static and existing account module owns account controls. Runtime validation pending.

05.03: TabBar presentation extracted; existing DOM, navigation and pane animation logic retained. Cache revision 43. Runtime validation pending.

05.04: deck and card presentation extracted, one mount per app lifetime; original gesture and animation engine retained. Dynamic catalog reconciliation and disposal not implemented; runtime regression pending. Revision 44.

05.05: stage headers and bodies retained across expansion and answer updates; reset on story/release change. Existing main story nodes retained. Hidden stage bodies now retain content; CSS/accessibility regression pending. Revision 45.

05.06: answer buttons keyed by option ID within a story; feedback nodes retained for unchanged feedback type; original answer rules and animation restart retained. Runtime validation pending. Revision 46.

05.07: profile and preference presentation extracted; progress and session rules retained; static DOM and avatar key retained. Runtime validation pending. Revision 47.

05.08: account and editor overview presentation extracted; account avatar identity retained. Editor overview still rebuilds dynamic content on refresh, pending identity/focus work in 05.09. Runtime validation pending. Revision 48.

05.09: editor section reconciliation and focus/scroll restoration implemented for retained nodes. Changed groups still rebuild; browser identity, focus and scroll tests pending. Revision 49.

06.01: extracted App Shell projection of existing panes, dock and account surface; markup and CSS unchanged. Story engine retains deck visibility ownership until spatial coordination phase. Runtime validation pending. Revision 50.

06.02: named CSS spatial layers preserve existing numeric z-index values and stacking contexts; native dialogs remain in browser top layer. Runtime validation pending. Cache revision 51.

06.03: App Shell now projects deck/story visibility and story-open class from navigation state; story controller retains transition timing. Browser regression pending. Revision 52.

06.04–06.06: pane motion, CSS-driven story flip and card pointer gestures extracted. Existing CSS transitions retained; WAAPI retained for dynamic geometry where equivalence not demonstrated. Gesture/animation regression pending in 10.04. Revision 53.

07.01–07.04: lexical inventory, global tokens, ordered CSS split, unconditional dock/account redundancy removal. 07.05 remains pending: role-dependent legal footer and boot behavior require a verified equivalent solution. Cache revision 54. Browser regression pending.

07.05: public legal footer visibility projected by App Shell and provisional dock bootstrap. Profile links unchanged; public footer restored when dock hint and authorized role are absent. Browser regression pending. Revision 55.

08.01–08.04: extracted streak domain logic, editor/auth HTTP transport, SDK initialization, shared HTTP error and async control helper. 08.05 remains open: logout epoch and visit guards added, but complete stale-operation/security audit and tests pending. Revision 56.

09.01–09.02: versioned IndexedDB adapter and schema documented; no data migration yet. 08.05 additional generation guards and logout invalidation implemented; remains open pending security audit. Cache 57.

09.03–09.04: legacy language, motion and owner-scoped progress mirrored to IndexedDB; guarded hydration when legacy absent. Legacy storage retained as recovery source. Runtime tests and race audit pending. Revision 58.

09.05: public allowlisted cache, exact asset keys and route-specific offline navigation fallback. Revision 59. Browser tests pending. Remote sync must preserve existing device-only progress promise; no remote endpoint invented.

09.06: atomic progress/outbox storage and owner-scoped queue API implemented; producer integration and remote acknowledgement still pending, so task remains open.

09.07–09.08: transport-independent drain, merge function and foreground lifecycle with optional worker wake implemented. Not wired to authenticated backend yet. Worker wake cannot deliver when no authenticated window is open; no claim of closed-app sync. Cache 60. Tasks remain open.

09.06 and 09.08: implementation scope closed: queue producer connected through gated coordinator, atomic local transaction, receipt handling, foreground wake and optional worker wake mounted. Runtime tests, actual backend delivery and iOS validation remain under 09.07 and 10.05–10.07. Closed-app delivery is not implemented. Remote feature remains disabled. 09.07 and 09.09 remain open for reconciliation and security. Earlier notes describe historical state.

09.07: implemented gated authenticated transport, queue drain, receipt deduplication server contract, monotonic completion union and server acceptance-order last story, guarded reconciliation and hydration. Runtime and cross-device tests, backend deployment and privacy rollout remain pending; no closed-app delivery. Same-millisecond ordering is not guaranteed; acceptance order is not event chronology.

09.09: owner-scoped local and server persistence implementation completed; verified account check, owner index, atomic acknowledgement, generation guards and in-memory cleanup. Actual isolation tests and database deployment remain under 10.05–10.06; retention/deletion and replay protection remain release blockers under 08.05/10.08. No RLS or local encryption claimed.

08.05: implementation milestone closed with transactional erasure and merge sharing an owner lock, persistent replay tombstone, session guards and owner-scoped operations. Proposed retention: progress and receipts until account deletion or selective erasure; tombstone until account deletion. Selective erasure disables future sync for that account; no re-enrollment implemented. Operator workflow, retention approval, actual SQL execution and security tests remain release gates under 10.05–10.08. Remote activation remains false.
