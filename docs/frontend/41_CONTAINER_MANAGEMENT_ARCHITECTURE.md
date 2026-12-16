# 41 · Gestão municipal de equipamentos

A etapa 10.1 acrescenta uma composição de apresentação ao [ambiente da Secretaria](35_SECRETARIAT_REQUESTS_ARCHITECTURE.md). O ponto de entrada é o Storybook. O roteador público permanece fechado para consultas administrativas.

## Fronteira entre demonstração e aplicação

- `stories/secretaria/Workspace.tsx` conserva MemoryRouter, o aviso de demonstração e MunicipalLayout sobre AdministrativeShell. A composição fornece o município e as coleções. Sem a propriedade equipment, os exemplos anteriores continuam independentes.
- `EquipmentPages.tsx` interpreta os caminhos em memória. Resolve a referência exclusivamente na coleção recebida. O segmento municipal não escolhe a organização. A ação de editar depende da lista de ações recebida. Essa visibilidade não valida acesso.
- `stories/secretaria/equipment.ts` fornece registros sintéticos determinísticos, indicadores, vínculos disponíveis e um resultado assíncrono. A confirmação recebe apenas o sinal de interrupção local. Os campos ficam em memória e o exemplo original é preservado.
- `src/areas/secretaria/equipment/` reúne [modelos e componentes](43_CONTAINER_DOMAIN_COMPONENTS.md) dos três tipos de registro. Eles compartilham tabela, critérios locais, detalhes e revisão. A apresentação não importa stories, cliente HTTP, cache ou MSW. A extração de Section e Confirmation fica no nível administrativo, com consumidores em solicitações e equipamentos.

## Decisões visuais

Inter, ícones Lucide, verde institucional, foco, preferências e temas seguem as [diretrizes](05_DESIGN_FOUNDATIONS.md). Indicadores formam uma faixa compacta com valores recebidos. A informação municipal fica separada da quantidade local filtrada. A tabela preserva cabeçalhos e oferece rolagem própria. Detalhes refluem em uma coluna no celular e com texto ampliado. O formulário usa a largura disponível e revisão em diálogo.

Veja os [roteiros](42_CONTAINER_USER_FLOWS.md), [regras](44_MAINTENANCE_AND_OCCURRENCE_RULES.md), [dependências](45_CONTAINER_INTEGRATION_PENDING.md) e [validação](46_CONTAINER_UI_VALIDATION.md).
