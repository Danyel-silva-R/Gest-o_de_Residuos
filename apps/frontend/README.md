# Gestão de Resíduos · Front-end

Aplicação React independente em fase de fundação. O portal público contém páginas de desenvolvimento. As três áreas internas exibem apenas bloqueio de acesso.

Com Node 22.21.0 e npm, execute a partir deste diretório:

```sh
npm ci
npm run dev
```

Abra a URL local indicada pelo Vite. O back-end é dispensável para estas páginas. A variável pública opcional `VITE_API_BASE_URL` aceita apenas origem HTTP(S) e usa `http://localhost:3001` por padrão. Nenhum dado é enviado nesta etapa.

Para validar, execute `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run test`, `npm run test:coverage` e `npm run build`. Para inspecionar o build, use `npm run preview`. `npm run format` aplica a formatação.

Consulte o [guia de desenvolvimento](../../docs/frontend/04_DEVELOPMENT_GUIDE.md) e a [arquitetura](../../docs/frontend/01_ARCHITECTURE.md).
