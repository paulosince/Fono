# Administração e revisão editorial do FonoMundi

Frontend chama a função editor, em origem separada; não passa cookies,
segredos nem permissões do navegador ao banco. JWT de curta duração
verificado por chave, emissor e audiência do Neon Auth. As contas editoriais
são designadas do lado do servidor e a verificação de e-mail é conferida no
banco a cada solicitação administrativa. Essa administração não dá papéis
administrativos do provedor de identidade.

- Autor envia JSON validado e cria uma revisão imutável com estado Novo.
- Revisora abre uma prévia com a história existente do baralho.
- Somente a revisora pode aprovar/publicar ou devolver uma revisão pendente.
- Aprovação é uma transição atômica e o endpoint público só lê aprovado.
- Cada publicação é uma cópia completa das etapas adicionais; inclua as
  etapas das histórias que devem continuar publicadas. Sem publicação, a
  história continua com Ideia principal.
- Histórico diário é de contas autenticadas, horário de Brasília, não
  respostas ou atividade clínica. Convites registram somente cadastros novos
  confirmados após a visita com o link, no mesmo navegador, uma atribuição
  por conta e sem autoindicação. Não usa lista de contatos.

## Testar e implantar

Em backend/editor, instale as dependências do lockfile e rode
`node --test test-editor.mjs`. Os testes usam IDs fictícios e Postgres local
em memória; não criam contas reais nem publicam conteúdo.

O servidor usa `NEON_AUTH_BASE_URL` e `NEON_AUTH_JWKS_URL`, injetados pelo Neon.
Configure `EDITOR_DATABASE_URL`, `EDITOR_AUTHOR`, `EDITOR_REVIEWER` e
`EDITOR_INVITE_SECRET` apenas como variáveis privadas da função.
Use um papel limitado às tabelas novas e às colunas de identidade necessárias,
e aplique schema.sql e referrals.sql com a identidade de migração.
Empacote index.mjs para Node.js 24 (ESM) e inclua a saída em index.mjs na raiz
do ZIP. Nenhuma credencial ou rascunho de história deve entrar no Git.
