import type { Page } from '@playwright/test'

import type { Nft } from '../src/shared/contracts'
import { expect, test } from './fixtures'

/**
 * Proves the real-time path end to end, on the production build (`pnpm build && pnpm
 * preview`, see playwright.config.ts):
 *   mock db change → MSW socket (@mswjs/socket.io-binding) → socket.io-client →
 *   src/shared/realtime → accessible announcement in the UI.
 * The REST API reflects the same change (shared mock db).
 */

const NFT_ID = 'kurio-042'

async function restNft(page: Page, id: string): Promise<Nft> {
  // Goes through the MSW service worker, like the app's Axios requests.
  return page.evaluate(async (nftId) => {
    const res = await fetch(`/api/nfts/${nftId}`)
    return (await res.json()) as Nft
  }, id)
}

test.describe('tempo real via Socket.IO', () => {
  test.beforeEach(async ({ page, mock: _mock }) => {
    await expect(page.getByTestId('realtime-status')).toHaveAttribute('data-status', 'connected', {
      timeout: 10_000,
    })
  })

  test('[9] nft.updated chega pelo socket.io-client no build de produção e o REST reflete a mudança', async ({
    page,
    mock,
  }) => {
    // Running against the optimised build, not the Vite dev server.
    await expect(page.locator('script[src*="@vite/client"]')).toHaveCount(0)
    await expect(page.locator('script[type="module"][src*="/assets/index-"]')).toHaveCount(1)

    // The client opened a socket.io connection that the mocked server registered.
    expect((await mock.connections()).length).toBeGreaterThanOrEqual(1)

    const before = await restNft(page, NFT_ID)
    expect(before.price).toBe('1.19')

    await mock.updateNft(NFT_ID, { price: '1.29' })

    const announcer = page.getByTestId('realtime-announcer')
    await expect(announcer).toHaveText(
      'O preço de Emerald Ape #042 mudou de 1.19 ETH para 1.29 ETH.',
    )
    await expect(announcer).toHaveAttribute('aria-live', 'polite')

    const after = await restNft(page, NFT_ID)
    expect(after.price).toBe('1.29')
    expect(after.version).toBe(before.version + 1)

    // A second change is described relative to the previous state.
    await mock.updateNft(NFT_ID, { price: '1.49' })
    await expect(announcer).toHaveText(
      /O preço de Emerald Ape #042 mudou de 1\.29 ETH para 1\.49 ETH\./,
    )
  })

  test('[10] eventos duplicados ou antigos são ignorados', async ({ page, mock }) => {
    const announcer = page.getByTestId('realtime-announcer')

    await mock.updateNft(NFT_ID, { price: '1.29' })
    await expect(announcer).toHaveAttribute('data-seq', '1')

    await mock.emitDuplicate() // same eventId again
    await mock.emitStale(NFT_ID) // new eventId, older version, price 0.01

    // Events arrive in order on the same socket: if either had been applied, this
    // next event would be announcement #3+, and/or the text would mention 0.01.
    await mock.updateNft(NFT_ID, { price: '1.39' })
    await expect(announcer).toHaveAttribute('data-seq', '2')
    await expect(announcer).toHaveText(/mudou de 1\.29 ETH para 1\.39 ETH/)
    await expect(announcer).not.toContainText('0.01')
  })

  test('[10] evento antigo como primeiro evento não gera aviso', async ({ page, mock }) => {
    // The catalog is on screen: REST already gave the current version.
    await expect(page.getByTestId('nft-grid').getByRole('article').first()).toBeVisible()
    await page.goto(`/nft/${NFT_ID}`)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Emerald Ape #042')
    await expect(page.getByTestId('realtime-status')).toHaveAttribute('data-status', 'connected')
    await mock.emitStale(NFT_ID)
    // Same socket, in order: had the old one been announced, this would be announcement #2.
    await mock.updateNft(NFT_ID, { price: '1.29' })
    const announcer = page.getByTestId('realtime-announcer')
    await expect(announcer).toHaveText(/mudou de 1\.19 ETH para 1\.29 ETH/)
    await expect(announcer).toHaveAttribute('data-seq', '1')
  })

  test('[10] queda do socket: avisa, reconecta e volta a receber eventos', async ({
    page,
    mock,
  }) => {
    const status = page.getByTestId('realtime-status')
    const announcer = page.getByTestId('realtime-announcer')

    await mock.dropConnection()
    await expect(page.getByRole('alert')).toHaveText(/Conexão em tempo real perdida/)
    await expect(status).toHaveAttribute('data-status', 'reconnecting')

    // Changed while offline: the event is lost, but REST has it (reconciliation source).
    await mock.updateNft(NFT_ID, { price: '2.00' })
    expect((await restNft(page, NFT_ID)).price).toBe('2.00')
    await expect(announcer).toHaveAttribute('data-seq', '0')

    await mock.restoreConnection()
    await expect(status).toHaveAttribute('data-status', 'connected', { timeout: 10_000 })
    await expect(page.getByRole('alert')).toHaveCount(0)

    await mock.updateNft(NFT_ID, { price: '2.10' })
    await expect(announcer).toHaveText(/2\.10 ETH/)
  })

  test('[10] falha na primeira conexão: avisa, continua tentando e conecta', async ({
    page,
    mock,
  }) => {
    // Takes the mocked server down as soon as `window.__mock` exists, i.e. before the app
    // renders and opens its first socket.
    await page.addInitScript(() => {
      let control: Window['__mock']
      Object.defineProperty(window, '__mock', {
        configurable: true,
        get: () => control,
        set: (next: Window['__mock']) => {
          control = next
          next?.dropConnection()
        },
      })
    })
    await page.reload()

    const status = page.getByTestId('realtime-status')
    await expect(status).toHaveAttribute('data-status', 'retrying', { timeout: 10_000 })
    await expect(page.getByRole('alert')).toHaveText(/Sem conexão em tempo real/)

    await mock.restoreConnection()
    await expect(status).toHaveAttribute('data-status', 'connected', { timeout: 10_000 })
    await expect(page.getByRole('alert')).toHaveCount(0)
  })
})
