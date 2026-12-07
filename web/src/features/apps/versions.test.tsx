// Copyright © 2026 Mochisoft OÜ
// SPDX-License-Identifier: AGPL-3.0-only
// This file is part of Mochi, licensed under the GNU AGPL v3 with the
// Mochi Application Interface Exception - see license.txt and license-exception.md.
import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { i18n } from '@lingui/core'
import { I18nProvider } from '@lingui/react'
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { App } from '@/api/types/apps'
import { VersionHistory } from './versions'

// What each version's Share was handed. The menu is lib/web's, tested there.
const state = vi.hoisted(() => ({
  shared: [] as { share: () => { text: string; url?: string } }[],
}))

vi.mock('@mochi/web', async (original) => ({
  ...(await original<typeof import('@mochi/web')>()),
  ShareMenu: (
    props: (typeof state.shared)[number] & { children: ReactNode }
  ) => {
    state.shared.push(props)
    return <>{props.children}</>
  },
}))

const APP = '1TestEntityAbcdefghijkmnopqrstuvwxyz23456789ABCDEF'

const app: App = {
  id: APP,
  name: 'Chess',
  privacy: 'public',
  distribution: 'published',
}

const versions = [
  { app: APP, version: '1.2', file: 'chess-1.2.zip' },
  { app: APP, version: '1.10', file: 'chess-1.10.zip' },
]

function show(shown: App = app) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <I18nProvider i18n={i18n}>
        <VersionHistory app={shown} versions={versions} />
      </I18nProvider>
    </QueryClientProvider>
  )
}

beforeEach(() => {
  i18n.load('en', {})
  i18n.activate('en')
  state.shared = []
  window.history.replaceState(null, '', `/publisher/app/${APP}`)
})

describe('Sharing a release', () => {
  it('is offered on each version of a public app', () => {
    show()
    expect(screen.getAllByRole('button', { name: 'Share' })).toHaveLength(2)
  })

  it.each([
    ['private', { privacy: 'private' }],
    ['restricted', { distribution: 'restricted' }],
  ])('is not offered on a %s app', (_, change) => {
    show({ ...app, ...change })
    expect(screen.queryByRole('button', { name: 'Share' })).toBeNull()
  })

  it("shares each release by its version, with the app's page", () => {
    show()
    // Newest first: 1.10, then 1.2.
    expect(state.shared.map((props) => props.share())).toEqual([
      {
        text: 'Chess 1.10 is available',
        url: `${window.location.origin}/publisher/app/${APP}`,
      },
      {
        text: 'Chess 1.2 is available',
        url: `${window.location.origin}/publisher/app/${APP}`,
      },
    ])
  })
})
