# Painel Diário — Kanban de Atividades

Aplicação single-page (HTML + CSS + JavaScript puro, sem build/bundler) para
organizar atividades do dia a dia em um quadro estilo Trello, com relatório
de desempenho e exportação em CSV/PDF.

## Estrutura do projeto

```
painel-diario/
├── index.html          # estrutura da página
├── css/
│   └── style.css        # todo o estilo visual
└── js/
    ├── utils.js          # constantes, formatação, analytics puros e loader de libs (Chart.js/jsPDF)
    ├── storage.js         # estado da aplicação e persistência em localStorage
    ├── dom.js              # cache de elementos do DOM, relógio e toast
    ├── images.js            # upload/compressão/preview de imagens das atividades
    ├── board.js               # renderização do quadro, filtros e cards
    ├── dragdrop.js             # arrastar e soltar (mouse e toque) entre colunas
    ├── tasks.js                # CRUD das atividades (modal criar/editar/excluir)
    ├── report.js                # métricas e gráficos do popup de relatório
    ├── export.js                 # exportação CSV e geração do relatório em PDF
    └── main.js                    # bootstrap da aplicação (carregar por último)
```

Os arquivos JS **não usam módulos ES** (`import`/`export`) de propósito — são
scripts simples carregados em sequência via `<script src="...">`, todos
compartilhando o mesmo escopo global. Isso torna o projeto 100% compatível
com GitHub Pages (ou qualquer hospedagem estática) sem precisar de bundler,
Node.js ou passo de build. **A ordem dos `<script>` no `index.html` importa**
— cada arquivo depende dos anteriores.

## Como publicar no GitHub Pages

1. Crie um repositório e envie esta pasta inteira (`index.html`, `css/`, `js/`).
2. Em **Settings → Pages**, selecione a branch principal e a raiz (`/`) como
   fonte.
3. Pronto — a URL gerada pelo GitHub já serve a aplicação completa.

## Observações

- Os dados ficam salvos apenas no navegador do usuário (`localStorage`).
  Nada é enviado para servidores.
- Chart.js e jsPDF são carregados sob demanda (apenas quando você abre o
  relatório ou gera o PDF), com múltiplas fontes de CDN como fallback caso
  uma delas esteja indisponível.
- Imagens anexadas às atividades são comprimidas no navegador (canvas) antes
  de serem salvas, para não pesar no armazenamento local.
