# AfinaCV

> Afina o teu CV para cada vaga: pontuação de match e dicas de melhoria (PT/EN).

**PT:** Carrega o teu CV e uma oferta de emprego para obteres uma pontuação de compatibilidade, uma análise de competências, experiência e lacunas, e dicas para afinar o CV. Em PT-PT e EN.

**EN:** Upload your CV and a job description to get a match score, a breakdown of skills, experience and gaps, and tips to fine-tune your CV. Supports PT-PT and EN.

---

## Objetivos

1. **Objetivo principal:** a pessoa faz upload do CV, que é comparado com uma oportunidade de emprego, classificado e pontuado (score).
2. **Sugestões de melhoria:** depois da análise, o utilizador recebe sugestões para melhorar o CV.
3. **Otimização para ATS:** os CVs devem ficar otimizados para os sistemas ATS (Applicant Tracking Systems) mais recentes.
4. **Sugestões específicas da vaga:** as sugestões podem estar ligadas à vaga/oportunidade com que o CV foi comparado.
5. **Carta de apresentação:** a app pode sugerir uma carta de apresentação.
6. **Web app e extensão:** disponível como site (web app) e como extensão de browser (Chrome e variantes Chromium, como Edge, Brave e Opera).
7. **Plataformas:** foco inicial no LinkedIn; depois outras plataformas, como o net-empregos, para ajudar os utilizadores portugueses.
8. **Design:** limpo, moderno e intuitivo.
9. **Deteção de vagas na extensão:** com a extensão aberta numa oferta do LinkedIn, a app deteta a vaga, recolhe a descrição e mostra um botão on-demand **"Analisa CV"** para analisar o CV contra essa oferta. Nos sites onde a deteção não funcione, o utilizador copia e cola a descrição da vaga.

## Como funciona a pontuação

A pontuação vai de 0 a 100 e segue a rubrica validada no protótipo. Os requisitos obrigatórios pesam mais:

| Critério | Peso |
|---|---|
| Requisitos obrigatórios (must-haves) | 45 |
| Requisitos desejáveis (nice-to-haves) | 10 |
| Experiência (anos, senioridade) | 15 |
| Responsabilidades | 15 |
| Domínio / setor | 5 |
| Palavras-chave | 10 |

**Regra de teto:** se o CV cumprir menos de 50% dos requisitos obrigatórios, a pontuação fica limitada a 55.

Além do score, o resultado mostra uma análise de competências, experiência e lacunas, e as sugestões de melhoria.

## Roadmap

A web app e a extensão partilham o mesmo motor de análise. Por isso começamos pelo núcleo e só depois construímos as interfaces por cima.

### Fase 1: Motor de análise (objetivos 1, 2 e 4)

- Upload do CV (PDF, DOCX) e extração de texto.
- Entrada da vaga por texto colado.
- Comparação CV ↔ vaga com a rubrica acima: score, breakdown e lista de lacunas.
- Sugestões de melhoria gerais e específicas da vaga.
- Suporte PT-PT e EN (deteção do idioma do CV e da vaga).

### Fase 2: ATS e carta de apresentação (objetivos 3 e 5)

- Verificação de compatibilidade ATS: formato, secções standard, palavras-chave da vaga, elementos que os ATS leem mal (tabelas, colunas, imagens).
- Sugestões concretas para tornar o CV legível pelos ATS atuais.
- Geração de uma proposta de carta de apresentação adaptada à vaga, em PT-PT ou EN.

### Fase 3: Web app e extensão de browser com LinkedIn (objetivos 6, 8 e 9)

- Web app com design limpo, moderno e intuitivo.
- Extensão para Chrome e variantes Chromium.
- Deteção automática de ofertas abertas no LinkedIn e recolha da descrição da vaga.
- Botão on-demand **"Analisa CV"** contra a oferta aberta.
- Fallback: quando a deteção falha, pede ao utilizador para copiar e colar a descrição.

### Fase 4: Mais plataformas (objetivo 7)

- Suporte ao net-empregos.
- Outras plataformas de emprego, por prioridade de utilização.

## Estado atual

A primeira versão da Fase 1 está implementada como web app (Next.js): upload do CV (PDF, DOCX, TXT) ou texto colado, descrição da vaga colada, pontuação pela rubrica acima, detalhe por critério, requisitos um a um, pontos fortes, lacunas, palavras-chave em falta e sugestões de melhoria (específicas da vaga e gerais). Interface e análise em PT-PT e EN.

## Como correr

Precisas de Node.js 20 ou mais recente e de uma chave da API da Anthropic.

```bash
npm install
cp .env.example .env.local   # e preenche ANTHROPIC_API_KEY
npm run dev                  # http://localhost:3000
```

Outros comandos: `npm test` (testes da rubrica, deteção de idioma e extração), `npm run lint` (verificação de tipos), `npm run build`.

## Estrutura

- `src/lib/analysis/`: o motor de análise, partilhado no futuro pela web app e pela extensão.
  - `rubric.ts`: pesos, regra de teto e cálculo da pontuação. A pontuação é calculada no código, não pelo modelo.
  - `prompt.ts` e `schema.ts`: instruções e formato estruturado da resposta do modelo.
  - `analyze.ts`: chamada ao Claude (modelo por omissão `claude-opus-5-5`, configurável com `AFINACV_MODEL`).
  - `language.ts`: deteção PT/EN; a análise sai na língua da vaga, a não ser que o utilizador escolha outra.
- `src/lib/extract/`: extração de texto de PDF (unpdf) e DOCX (mammoth).
- `src/app/api/extract` e `src/app/api/analyze`: endpoints usados pela interface.
- `src/app/`: interface (página única).

O CV e a vaga não são guardados no servidor; o texto fica no `localStorage` do browser para não se perder ao recarregar.

## Idiomas

PT-PT e EN.
