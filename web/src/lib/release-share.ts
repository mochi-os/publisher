// Copyright © 2026 Mochisoft OÜ
// SPDX-License-Identifier: AGPL-3.0-only
// This file is part of Mochi, licensed under the GNU AGPL v3 with the
// Mochi Application Interface Exception - see license.txt and license-exception.md.
import { t } from '@lingui/core/macro'
import { getAppPath, path, type Share } from '@mochi/web'
import type { App } from '@/api/types/apps'

/** A release in words, as a share of it says it. */
export function releaseWords(app: string, version: string): string {
  return t`${app} ${version} is available`
}

/** A release as a share of it: its words and the app's page here. */
export function releaseShare(app: App, version: string): Share {
  return {
    text: releaseWords(app.name, version),
    url: window.location.origin + getAppPath() + path`/app/${app.id}`,
  }
}
