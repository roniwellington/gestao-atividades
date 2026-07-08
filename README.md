# Painel Diário + Planejador Semanal

Uma única aplicação com **duas páginas**:

- **`index.html`** — Painel Diário (página principal): kanban por status
  de atividade (Não Iniciada, Em Andamento, Em Pausa, Concluída, Cancelada).
- **`semana.html`** — Planejador Semanal (página secundária): o mesmo
  quadro, mas com colunas por dia da semana (Segunda a Domingo).

Cada página tem, no cabeçalho, um botão **↔** que leva direto para a outra
página.

## Como o código foi unificado (sem duplicação)

As duas páginas compartilham **todo** o JavaScript de comportamento — só
existe uma cópia de cada regra de negócio, CRUD, drag-and-drop, relatório e
exportação. A única coisa que muda de verdade entre elas é um pequeno
arquivo de configuração:

```
painel-app/
├── index.html            # Painel Diário (carrega config-diario.js)
├── semana.html            # Planejador Semanal (carrega config-semana.js)
├── css/
│   └── style.css           # um único CSS para as duas páginas
└── js/
    ├── config-diario.js     # ⚠️ ÚNICA fonte de diferença: COLUMNS, STORAGE_KEY,
    ├── config-semana.js     #    APP_META e seedData de cada página
    │
    ├── utils.js              # helpers puros + loader de Chart.js/jsPDF (compartilhado)
    ├── storage.js              # estado, persistência e setTaskColumn genérico (compartilhado)
    ├── dom.js                   # cache de elementos, relógio, toast (compartilhado)
    ├── images.js                  # upload/compressão/preview de imagens (compartilhado)
    ├── board.js                     # quadro, cards, filtros (compartilhado, usa COLUMNS)
    ├── dragdrop.js                    # arrastar e soltar (compartilhado, genérico)
    ├── tasks.js                        # CRUD via modal (compartilhado, genérico)
    ├── report.js                        # métricas e gráficos (compartilhado, com
    │                                        ramificação conforme APP_META)
    ├── export.js                          # CSV e PDF (compartilhado, textos vêm
    │                                        de APP_META)
    └── main.js                              # bootstrap: aplica textos do APP_META
                                                e inicia a página (compartilhado)
```

**9 dos 11 arquivos JS são idênticos nas duas páginas.** Só
`config-diario.js` e `config-semana.js` diferem entre si — e mesmo os dois
HTMLs diferem em apenas 3 linhas (o `<title>`, um comentário e qual
`config-*.js` é carregado).

### Como isso funciona na prática

Todo o código genérico opera sobre um conceito abstrato de **"coluna"**
(`COLUMNS`, campo `task.column`) — ele não sabe se aquela coluna representa
um status de atividade ou um dia da semana. Quem dá esse significado é o
arquivo de configuração de cada página:

- `COLUMNS`: array de `{key, label, hex}` — as colunas do quadro.
- `STORAGE_KEY`: chave própria de `localStorage` para cada página (os dois
  quadros não se misturam).
- `APP_META`: textos e comportamentos específicos da página — título,
  cabeçalho, rótulo do campo de coluna, link de navegação para a outra
  página, tipo de gráfico de distribuição (`doughnut` no Painel Diário,
  `bar` no Planejador Semanal) e, principalmente, `completionColumnKey`/
  `cancelColumnKey`: quando definidos (como no Painel Diário, com
  `"concluida"`/`"cancelada"`), o relatório calcula taxa de conclusão,
  tempo médio de conclusão e índice de resolução; quando são `null` (como
  no Planejador Semanal, que não tem esse conceito), essas métricas somem e
  aparece no lugar um KPI de "coluna com mais atividades".
- `seedData()`: dados de exemplo próprios de cada página.

Isso significa que, se um dia você quiser um terceiro quadro (por exemplo,
por projeto, por mês, o que for), basta criar um novo
`config-<nome>.js` + uma página HTML curta apontando pra ele — nenhuma
outra linha de JavaScript precisa ser tocada.

## Como publicar no GitHub Pages

1. Envie a pasta inteira (`index.html`, `semana.html`, `css/`, `js/`) para
   um repositório.
2. Em **Settings → Pages**, selecione a branch principal e a raiz (`/`).
3. A URL do GitHub Pages já abre direto no Painel Diário; o botão **↔** no
   cabeçalho leva ao Planejador Semanal e vice-versa.

## Observações

- Os dados de cada página ficam em uma chave de `localStorage` diferente
  (`painel_diario_tasks_v1` e `planejador_semanal_tasks_v1`), então os dois
  quadros convivem sem conflito no mesmo navegador.
- Chart.js e jsPDF são carregados sob demanda (só quando você abre o
  relatório ou gera o PDF), com múltiplas fontes de CDN como fallback.
- Imagens anexadas às atividades são comprimidas no navegador antes de
  serem salvas.
