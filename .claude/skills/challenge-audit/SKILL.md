---
name: challenge-audit
description: Use quando o usuário pedir uma auditoria, revisão contra o enunciado, "o que falta" ou antes da entrega final. Percorre docs/CHALLENGE.md item por item e gera um relatório de cobertura com evidências no código.
context: fork
---

# Auditoria contra o enunciado

1. Leia `docs/CHALLENGE.md` inteiro e `docs/PLANO.md` (seções 1 e 2).
2. Para **cada** requisito (telas, catálogo, carrinho, checkout, sessão, integração, contratos, MSW, cenários, socket, UI/a11y, os 12 testes, Lighthouse, entrega), procure evidência concreta: arquivo e linha, nome do teste ou trecho do README.
3. Classifique cada um: ✅ feito (com evidência) · ⚠️ parcial (o que falta) · ❌ ausente.
4. Dê prioridade aos **eliminatórios** (§11) e aos itens de maior peso: Fidelidade 20, Fluxos 20, Integração 15.
5. Salve o relatório em `docs/AUDIT.md` com:
   - tabela por seção do enunciado
   - lista "bloqueadores" (eliminatórios ou fluxos quebrados)
   - lista "próximos passos" ordenada por pontos/esforço

Não marque ✅ sem evidência. Se não conseguir verificar algo (ex.: deploy), marque como "não verificado".
