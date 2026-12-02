import { NETWORK_LABELS, type Quote } from '@/shared/contracts'
import { compare, formatEth } from '@/shared/money'

import { lineKey } from './guest-cart'

export interface QuoteChange {
  id: string
  label: string
  from: string
  to: string
}

const issueText = (quote: Quote, key: string): string | null => {
  const issue = quote.issues.find((i) => lineKey(i) === key)
  if (!issue) return null
  if (issue.kind === 'not_found') return 'indisponível'
  return issue.available === 0 ? 'esgotado' : `só ${issue.available} por pedido`
}

/** What the user must accept again before buying: everything that makes the order different. */
export function diffQuotes(before: Quote, after: Quote): QuoteChange[] {
  const changes: QuoteChange[] = []
  const push = (id: string, label: string, from: string, to: string) => {
    if (from !== to) changes.push({ id, label, from, to })
  }
  const keys = new Set(
    [...before.lines, ...before.issues, ...after.lines, ...after.issues].map(lineKey),
  )
  for (const key of keys) {
    const old = before.lines.find((l) => lineKey(l) === key)
    const now = after.lines.find((l) => lineKey(l) === key)
    const ref = now ?? old
    const name = ref ? `${ref.name} (${ref.editionLabel})` : 'NFT'
    push(
      `${key}:quantity`,
      `Quantidade de ${name}`,
      String(old?.quantity ?? 0),
      String(now?.quantity ?? 0),
    )
    if (old && now && compare(old.unitPrice, now.unitPrice) !== 0) {
      push(`${key}:price`, `Preço de ${name}`, formatEth(old.unitPrice), formatEth(now.unitPrice))
    }
    push(
      `${key}:available`,
      `Disponibilidade de ${name}`,
      issueText(before, key) ?? 'disponível',
      issueText(after, key) ?? 'disponível',
    )
  }
  const coupon = (q: Quote) => (q.coupon ? `${q.coupon.code} (${q.coupon.percentOff}%)` : 'nenhum')
  push('coupon', 'Cupom', coupon(before), coupon(after))
  push('network', 'Rede', NETWORK_LABELS[before.network], NETWORK_LABELS[after.network])
  if (compare(before.networkFee, after.networkFee) !== 0) {
    push('fee', 'Taxa de rede', formatEth(before.networkFee), formatEth(after.networkFee))
  }
  if (compare(before.total, after.total) !== 0) {
    push('total', 'Total', formatEth(before.total), formatEth(after.total))
  }
  return changes
}
