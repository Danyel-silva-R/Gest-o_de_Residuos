# 45 · Integração pendente

Na revisão da etapa 10.1, apps/backend/src/main.ts e health.module.ts confirmam apenas GET /health fora do prefixo api/v1. O histórico do Git não substitui o código atual. Nenhum serviço de negócio foi acionado ou simulado.

| Tema | Confirmação necessária |
|---|---|
| Contexto e acesso | Sessão real, vínculo municipal, autorização por registro e por operação, isolamento de cache e auditoria. Revalidar no servidor em cada acesso. |
| Inventário | Identificador único, política de códigos e patrimônio, campos e unidades, situação inicial, projeção segura de locais, paginação, busca, ordenação e contagens globais. |
| Disponibilidade | Critérios consolidados para reservas, atendimentos, manutenção, ocorrências e limpeza. Confirmar sobreposição, bloqueios e concorrência com o servidor. |
| Restrições | Autoridade para impedir uso, retirar de circulação e reativar, justificativas, previsões e distinção de baixa patrimonial. |
| Manutenção | Elegibilidade, responsáveis, datas, ações, cancelamento e avaliação após conclusão. |
| Ocorrências | Vínculos aceitos, análise, resolução, encerramento e efeito operacional. Confirmar eventual exigência de fotos, acesso, retenção e descarte antes de implementar anexos. |
| Histórico e escrita | Ordem e retenção de eventos, fusos, versionamento, idempotência, validação de conflito e reconciliação após interrupção. |

Os caminhos de demonstração não especificam endpoints nem parâmetros de API. A integração dependerá também das [pendências da Secretaria](39_SECRETARIAT_INTEGRATION_PENDING.md). Nenhum mecanismo de autenticação ou permissão foi criado.
