// Copyright © 2026 Mochisoft OÜ
// SPDX-License-Identifier: AGPL-3.0-only
// This file is part of Mochi, licensed under the GNU AGPL v3 with the
// Mochi Application Interface Exception - see license.txt and license-exception.md.
import { i18n } from '@lingui/core'
import { beforeEach, describe, expect, it } from 'vitest'
import { releaseShare, releaseWords } from './release-share'

const APP = '1TestEntityAbcdefghijkmnopqrstuvwxyz23456789ABCDEF'

describe('A release as a share of it', () => {
  beforeEach(() => {
    i18n.load('en', {})
    i18n.activate('en')
    window.history.replaceState(null, '', `/publisher/app/${APP}`)
  })

  it('says the app and its version are available', () => {
    expect(releaseWords('Chess', '1.10')).toBe('Chess 1.10 is available')
  })

  it("links to the app's page here", () => {
    expect(
      releaseShare(
        {
          id: APP,
          name: 'Chess',
          privacy: 'public',
          distribution: 'published',
        },
        '1.10'
      )
    ).toEqual({
      text: 'Chess 1.10 is available',
      url: `${window.location.origin}/publisher/app/${APP}`,
    })
  })
})
