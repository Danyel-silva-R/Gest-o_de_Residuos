# 08 · Plano de implementação proposto

**Situação atual** — Somente documentação. A implementação depende de aprovação explícita. A sequência é uma proposta para reduzir retrabalho, sem compromisso de prazo ou definição de regras municipais.

| Ordem | Entrega proposta | Dependência e critério para avançar |
|---|---|---|
| 1 | Alinhar contratos e ambientes | Resolver decisões de [07](07_PENDING_ISSUES.md) sobre identidade, contexto e primeiro fluxo. Identificar responsáveis, registrar exemplos e definir como preparar duas organizações de teste. |
| 2 | Criar base visual e técnica em apps/frontend | Após aprovação, pode avançar em paralelo à discussão de contratos. Validar layouts das três áreas, componentes acessíveis, tipos, testes e diagnóstico de [health](02_API_CONTRACTS.md) sem prefixo. Preservar o pacote atual. |
| 3 | Integrar sessão, município e permissões | Exigir contrato e testes do servidor. Validar entrada, saída, expiração, acesso direto, mudança de vínculo e ausência de conteúdo residual entre organizações. Se o provisionamento depender de operação global, antecipar apenas o necessário para preparar o ambiente de teste. |
| 4 | Entregar primeiro fluxo completo de solicitação | Com regras e persistência confirmadas, conectar solicitação e acompanhamento no cidadão à consulta e tratamento na Secretaria. Conferir que o resultado autorizado aparece para o cidadão e permanece isolado entre municípios. Incluir disponibilidade se exigida pelo contrato. |
| 5 | Expandir operação municipal e autosserviço | Integrar fila, equipamentos, alocação, agenda e operações conforme dependências reais. Acrescentar histórico, cancelamento, prorrogação e retirada antecipada somente com transições definidas. Testar concorrência e falhas de gravação. |
| 6 | Completar serviços e gestão municipal | Planejar cadastro, recuperação e perfil conforme o modelo de identidade, antecipando o que for necessário ao passo 3. Incluir manutenção, ocorrências, limpeza, funcionários, permissões, configurações, notificações e WhatsApp conforme contratos. Dashboard, relatórios e auditoria exigem fontes verificadas. |
| 7 | Completar administração global | Após validação de privilégios, integrar onboarding, cadastro e situação das prefeituras, administradores, configurações, monitoramento e auditoria global. Testar recusa para usuários municipais e rastreabilidade de ações. |

## Critérios recorrentes de entrega

1. Atualizar [contratos](02_API_CONTRACTS.md) e [matriz](05_FEATURE_MATRIX.md) com referência ao código e aos testes de cada operação. Separar resultados executados de expectativas.
2. Revisar carregamento, ausência de dados, falhas e recuperação, teclado, foco, celular e desktop. Conferir se a linguagem corresponde ao fluxo validado pela equipe municipal.
3. Executar verificações por pacote e testes de ponta a ponta em ambiente autorizado. Repetir cenários de [segurança](04_MULTITENANT_SECURITY.md) antes de liberar dados reais.
4. Registrar limitações e aceite do fluxo. Não condicionar o primeiro fluxo à conclusão de todos os painéis.

A prioridade do fluxo cidadão–Secretaria deriva da finalidade informada para o projeto. O código atual não estabelece ordem de atendimento, estados de solicitação ou permissões.
