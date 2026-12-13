# Referência visual e comportamental

Baseline imutável: 85082d611860c1378c7708b16e514f4ed6cc7531.
Execução: https://github.com/paulosince/Fono/actions/runs/49154672400 (sucesso confirmado).
Artefato: migration-baseline, ID 16692458796, 2649562 bytes.
SHA256 do pacote: 9e3523ff0644ed5a0eb23377eb01d756ab8ef72b4e3a229e9c337c6313473dcc.
Expiração: 2027-03-13. Regenerável pelo workflow migration-baseline.yml com a mesma revisão.

Matriz executada: Chromium e WebKit, 390x844 e 1280x800; abertura da home, espera por card visível, clique no primeiro card, captura após 1 segundo. O job concluiu todas as etapas. O pacote foi registrado, mas suas imagens não foram inspecionadas individualmente nesta revisão.

Referência comportamental complementar: docs/functional-baseline.md.
Limites: fluxo público, movimento reduzido, sem autenticação real; clique e captura não equivalem a uma asserção de abertura correta da história. WebKit desktop não equivale a Safari iOS instalado. Comparação visual, animações, fluxos autenticados e offline pertencem aos testes de regressão 10.02–10.07; não são considerados aprovados por esta referência.
