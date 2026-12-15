# Orientações para apps/frontend

- Respeite as instruções superiores, inclusive o uso de RTK para comandos de shell. Execute os scripts npm neste pacote e mantenha o lockfile local em sincronia.
- Preserve o back-end, a auditoria e as alterações de terceiros. Confira o estado do Git antes e depois. Não introduza workspaces.
- Use TypeScript estrito, imports de tipos e alias @/ para src. Evite any, supressões, componentes artificiais e diretórios sem uso.
- Mantenha áreas restritas fechadas até haver sessão e permissões reais. Parâmetros de URL não concedem acesso. Nunca exponha segredos em variáveis VITE_.
- Confirme contratos no servidor antes de implementar fluxos. GET /health está fora do prefixo api/v1.
- Preserve pt-BR, semântica, navegação por teclado, foco visível e movimento reduzido. Consulte docs/frontend/05_DESIGN_FOUNDATIONS.md antes de trabalhar na identidade.
- Ao alterar comportamento, atualize a documentação e os testes correspondentes. Valide typecheck, lint, format:check, test, test:coverage e build.
