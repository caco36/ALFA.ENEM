# AGENTS.md — Regras de Blindagem do Projeto (Alfa ENEM — Médio & Técnico / SILA)

Este arquivo define as regras inegociáveis para qualquer edição futura neste repositório.

## 1. Modelo de IA e Segurança de Chaves
- **Modelo obrigatório:** usar exclusivamente `gemini-3-flash-preview` via `@google/genai` somente no servidor (`server/geminiService.ts` e rotas `/api/gemini/*`).
- **Proibido no cliente:** nunca importar `@google/genai`, nunca expor `GEMINI_API_KEY` no navegador e nunca criar campos de input na interface para o usuário digitar chaves de API.
- **Modo Tutor Anti-Cola:** quando `tutorModeEnabled` estiver ativo (ou travado pelo responsável legal em `tutorLockedByParent`), as rotas de IA não podem entregar redações ou textos prontos para cópia — devem orientar com perguntas norteadoras, explicações e feedback construtivo.
- **Tratamento de erros:** todas as chamadas de API no servidor e no cliente devem tratar falhas em `try/catch` e exibir mensagens claras em Português do Brasil (PT-BR), sem estados de carregamento infinito.

## 2. Preservação de Layouts, Idioma e Fluxos Validados
- **Idioma único:** 100% Português do Brasil (PT-BR) em toda a interface, mensagens e documentos exportados.
- **Posicionamento ENEM-first:** Redação ENEM (0–1000 nas 5 competências) é o módulo protagonista; Trabalhos Escolares / Relatórios Técnicos (ABNT simplificada) e Preparador de Seminários são os entregáveis de apoio integrados.
- **Não alterar layouts/fluxos validados sem confirmação explícita:** preservar a estrutura visual Letra Alfa (grafite/azul-noite com âmbar e esmeralda), a navegação por abas, a exportação determinística em PDF/DOCX (0 tokens) e o botão de visitante sem consumo de API (`Explorar Exemplo ENEM + Relatório (0 API)`).

## 3. Compatibilidade Render Free (Node 22+) e Banco de Dados SILA
- **Scripts obrigatórios em `package.json`:** `"build": "vite build"`, `"start": "node server.ts"` e `"test"` para testes locais 0-tokens.
- **Execução nativa Node 22+:** todos os módulos importados por `server.ts` devem permanecer compatíveis com execução direta via `node server.ts` (type-stripping nativo: imports relativos com extensão `.ts`, `import type` separado de imports de valor, sem `enum` ou *parameter properties* no backend, e `vite` carregado apenas via `import('vite')` dinâmico fora de produção).
- **Porta e host:** escutar em `0.0.0.0` usando `Number(process.env.PORT) || 3000`, servindo `dist/` quando `NODE_ENV === 'production'`.
- **Variáveis de ambiente padrão SILA:** `NODE_ENV`, `GEMINI_API_KEY`, `APP_URL`, `ADMIN_EMAIL`, `ADMIN_BOOTSTRAP_PASSCODE`, `DB_DRIVER` (`json` ou `mysql`), `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DATABASE`.

## 4. Testes Automatizados Locais (0 Tokens)
- Manter e executar `npm test` antes de qualquer entrega para validar, sem gastar tokens da API Gemini:
  - regras e métricas da Redação ENEM (7–30 linhas, notas múltiplas de 20 de 0 a 200);
  - autenticação, hash de senha, RBAC (`student`, `parent`, `admin`) e proteção de menores (LGPD Art. 14 + trava do Modo Tutor);
  - controle de cotas e vouchers na camada de repositório;
  - geração determinística de documentos PDF e DOCX (0 API).
