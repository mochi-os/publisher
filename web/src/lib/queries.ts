// Copyright © 2026 Mochisoft OÜ
// SPDX-License-Identifier: AGPL-3.0-only
// This file is part of Mochi, licensed under the GNU AGPL v3 with the
// Mochi Application Interface Exception - see license.txt and license-exception.md.
// The queries the route loaders start, with the keys the hooks' writes
// refetch by. The loaders sit in the app's first file, so this file imports
// only the API calls: the hooks and their writes load with the pages.
import { queryOptions } from '@tanstack/react-query'
import appsApi from '@/api/apps'
import type { App } from '@/api/types/apps'

// How long an answer a route's loader asked for counts as fresh, in
// milliseconds. The loader starts a page's queries beside the route's code,
// and the page's hooks, mounting once that code arrives, take the answer
// while it is this fresh rather than ask again. Only that long, so a page
// opened later reads its data afresh, as it did before the loaders. Writes
// refetch whatever they change however fresh it is.
export const LOADED_FRESH = 3_000

export const appKeys = {
  all: () => ['apps'] as const,
  list: () => ['apps', 'list'] as const,
  detail: (id: string) => ['apps', 'detail', id] as const,
}

// The publisher's apps. Started by the list page's loader.
export function appsQuery() {
  return queryOptions<App[], Error>({
    queryKey: appKeys.list(),
    queryFn: () => appsApi.list(),
    staleTime: LOADED_FRESH,
  })
}

// One app. Started by its page's loader.
export function appQuery(id: string) {
  return queryOptions({
    queryKey: appKeys.detail(id),
    queryFn: () => appsApi.get(id),
    enabled: !!id,
    staleTime: LOADED_FRESH,
  })
}
