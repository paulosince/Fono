# Componentes — contrato

- Cada componente possui uma raiz DOM estável e referências privadas aos seus elementos. Montagem única por raiz; atualização pontual de texto, atributos, classes e propriedades; não substituir a raiz.
- Dependências explícitas por importação ou argumentos. State é a autoridade dos dados; referências DOM, listeners e handles são recursos privados.
- Eventos são registrados na montagem, não durante atualização. Subscrições pertencem ao componente e são descartadas na desmontagem; listeners globais também devem ser removidos.
- Coleções usam identidade de domínio estável; adicionar/remover apenas elementos cuja identidade mudou. Preservar foco, scroll, gestos, classes, atributos ARIA e geometria.
- Transições existentes não são substituídas sem demonstração de equivalência. Não introduzir wrappers ou alterar CSS por conveniência.
- Componentes podem ser funções ou módulos ES; Web Components não são obrigatórios. Testes devem verificar identidade dos nós e equivalência funcional e visual.
