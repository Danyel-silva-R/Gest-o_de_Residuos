# 28 · Validação das interfaces de acesso

## Execução em 15/12/2026

Ambiente Windows e Chromium headless. Base 564606ca na branch feat/frontend. Antes da implementação, os 59 testes Vitest e 29 Playwright passaram e o build da aplicação foi gerado. O backend manteve o único contrato GET /health. A revisão não encontrou alterações concorrentes nos arquivos editados.

Em apps/frontend, com as dependências do lockfile instaladas, reserve as portas 5191, 5192, 5193 e 6006 para os servidores de teste. A suíte de navegador requer o build de produção. Para isolar as verificações desta etapa, execute npm run test -- auth.test.tsx e npm run test:e2e -- auth.spec.ts.

| Comando npm run | Resultado |
|---|---|
| typecheck, lint e format:check | Aprovados |
| test | 70 de 70, 11 novos |
| test:coverage | 70 aprovados, sem alteração de escopo da coleta |
| build | Aprovado |
| build-storybook | 72 stories, 17 em Auth e as 55 anteriores |
| test:e2e | 36 de 36, 7 novos |

| Cobertura Vitest | Etapa 06 | Etapa 07.1 | Meta progressiva |
|---|---|---|---|
| Instruções | 76,63% | 79,70% | 85% |
| Ramificações | 71,96% | 76,00% | 80% |
| Funções | 79,51% | 80,89% | 85% |
| Linhas | 77,15% | 80,42% | 85% |

As quatro métricas subiram. As metas progressivas continuam pendentes e não eram bloqueadoras. O Playwright não entra nesses percentuais. O JavaScript principal da aplicação mede 407,04 kB e 130,05 kB com gzip. O Storybook emitiu um aviso de arquivos acima de 500 kB após minificação.

## Acessibilidade, privacidade e regressão

- Quatro páginas em seis larguras de 320, 390, 768, 1024, 1440 e 1920 px. As cinco configurações foram claro, escuro, contraste alto claro, contraste alto escuro e texto a 200% no tema claro. Foram verificadas 120 combinações. A janela de 1024 × 420 exercitou a rolagem até a ação. O teste compara a largura do documento e as bordas de campos e botões com a viewport.
- Foram executadas 20 auditorias axe nas páginas públicas, a 1440 px ou a 320 px para ampliação. Nenhuma violação ou resultado inconclusivo foi registrado nessas verificações. Há testes de foco no conteúdo, resumo de erros, teclado, colagem, visibilidade de senha e descrição acessível. Faltam leituras manuais com tecnologia assistiva, zoom nativo e aparelhos reais. Não há certificação de conformidade.
- Foram verificadas indisponibilidade do formulário, prevenção de envio por evento, permanência na rota e ausência de chamadas de autenticação. No catálogo o teste preenche e valida dados sintéticos após a captura, confere URL, requisições, localStorage e sessionStorage. O Vitest monitora fetch e gravações em Storage. O preview mantém /cidadao, /secretaria/exemplo e /plataforma bloqueadas. A inspeção do JavaScript de produção não encontrou as mensagens de resultado de servidor exclusivas das stories.
- O primeiro teste de preview contou também os controles ativos de tema e acessibilidade. A verificação foi delimitada ao formulário. O título de indisponibilidade foi encurtado após inspeção a 320 px com ampliação. Os testes anteriores foram preservados. Nenhum snapshot foi atualizado. A suíte da etapa 04 regrava duas imagens do catálogo. A revisão final preservou as imagens originais mediante conferência dos hashes.

## Evidências públicas

As páginas abaixo exibem a indisponibilidade real da funcionalidade. Não houve envio de credenciais.

| Tela | Desktop | Celular |
|---|---|---|
| Entrada | [Entrar](evidence/step-07-1/login-desktop.png) | [Entrar](evidence/step-07-1/login-mobile.png) |
| Cadastro | [Criar conta](evidence/step-07-1/cadastro-desktop.png) | [Criar conta](evidence/step-07-1/cadastro-mobile.png) |
| Recuperação | [Recuperar senha](evidence/step-07-1/recuperar-senha-desktop.png) | [Recuperar senha](evidence/step-07-1/recuperar-senha-mobile.png) |
| Redefinição | [Redefinir senha](evidence/step-07-1/redefinir-senha-desktop.png) | [Redefinir senha](evidence/step-07-1/redefinir-senha-mobile.png) |

Confira [tema escuro](evidence/step-07-1/escuro.png), [alto contraste claro](evidence/step-07-1/contraste-claro.png), [alto contraste escuro](evidence/step-07-1/contraste-escuro.png) e [texto a 200%](evidence/step-07-1/texto-200.png).

## Demonstrações no Storybook

As capturas têm faixa de demonstração. Nenhuma registra resultado de uma operação real.

- [Validação local](evidence/step-07-1/validacao.png), [indisponibilidade](evidence/step-07-1/story-indisponivel.png) e [processamento](evidence/step-07-1/story-processamento.png).
- [Falha de conexão](evidence/step-07-1/story-conexao.png), [erro inesperado](evidence/step-07-1/story-falha.png), [link inválido](evidence/step-07-1/story-link-invalido.png) e [link expirado](evidence/step-07-1/story-link-expirado.png).
- [Solicitação recebida](evidence/step-07-1/story-recebida.png) e [senha redefinida](evidence/step-07-1/story-concluida.png).

Os 20 critérios desta etapa foram atendidos no escopo de interfaces. Os [contratos de integração](27_AUTH_INTEGRATION_PENDING.md) permanecem pendentes e a etapa 07.2 depende de aprovação.
