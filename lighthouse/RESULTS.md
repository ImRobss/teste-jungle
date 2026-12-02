# Lighthouse: medianas

Gerado por `pnpm lighthouse` em 2026-12-02T17:27:57.635Z. Cada célula é a mediana das medições.
Metas: Perf ≥ 90, A11y ≥ 95, BP ≥ 95, SEO ≥ 90.

| Página         | Perfil  | Medições | Perf | A11y | BP  | SEO | LCP    | CLS   | TBT    |
| -------------- | ------- | -------- | ---- | ---- | --- | --- | ------ | ----- | ------ |
| /              | mobile  | 3        | 77   | 100  | 100 | 100 | 4.62 s | 0.000 | 318 ms |
| /nft/kurio-042 | mobile  | 3        | 76   | 100  | 100 | 100 | 4.54 s | 0.023 | 353 ms |
| /              | desktop | 3        | 98   | 100  | 100 | 100 | 1.15 s | 0.000 | 0 ms   |
| /nft/kurio-042 | desktop | 3        | 98   | 100  | 100 | 100 | 1.07 s | 0.001 | 0 ms   |

## Ambiente

- Lighthouse 13.6.0 · Chrome 159.0.0.0 (headless) · Node v24.21.0
- Windows_NT 10.0.26300 · 12th Gen Intel(R) Core(TM) i3-12100 (8 threads) · 16 GB
- Build de produção (`vite preview`), cenário `default`, mocks ativos, storage limpo a cada medição
- Emulação e throttling padrão de cada perfil do Lighthouse (simulado)

Relatórios HTML e JSON em `lighthouse/reports`.
