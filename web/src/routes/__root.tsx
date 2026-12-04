// Copyright © 2026 Mochisoft OÜ
// SPDX-License-Identifier: AGPL-3.0-only
// This file is part of Mochi, licensed under the GNU AGPL v3 with the
// Mochi Application Interface Exception - see license.txt and license-exception.md.
import type { QueryClient } from '@tanstack/react-query'
import { createRootRouteWithContext, Outlet } from '@tanstack/react-router'
import { GeneralError, NotificationTitle, Toaster } from '@mochi/web'

// The router hands every route the app's query client, so a route's loader
// can start the page's queries.
export const Route = createRootRouteWithContext<{
  queryClient: QueryClient
}>()({
  component: () => (
    <>
      <NotificationTitle />
      <Outlet />
      <Toaster duration={5000} />
    </>
  ),
  errorComponent: GeneralError,
})
