// Copyright © 2026 Mochisoft OÜ
// SPDX-License-Identifier: AGPL-3.0-only
// This file is part of Mochi, licensed under the GNU AGPL v3 with the
// Mochi Application Interface Exception - see license.txt and license-exception.md.
//
// An app's versions, newest first. Each release of a public app may be
// shared on its own: a post of it in one of the publisher's feeds, a message
// of it in one of their chats, or the app's link copied.
import { useLingui } from '@lingui/react/macro'
import { Button, EmptyState, Section, ShareMenu } from '@mochi/web'
import { Package, Share2 } from 'lucide-react'
import type { App, Version } from '@/api/types/apps'
import { releaseShare } from '@/lib/release-share'
import { useShareLabels } from '@/lib/share-labels'
import { sortVersionsDesc } from '@/lib/version'

/** Whether an app's releases may be shared: public, and published. */
function shareable(app: App): boolean {
  return (
    app.privacy === 'public' &&
    (app.distribution ?? 'published') !== 'restricted'
  )
}

export function VersionHistory({
  app,
  versions,
}: {
  app: App
  versions: Version[]
}) {
  const { t } = useLingui()
  const labels = useShareLabels()
  const offered = shareable(app)

  return (
    <Section title={t`Version history`}>
      {versions.length === 0 ? (
        <div className='py-8'>
          <EmptyState
            icon={Package}
            title={t`No versions`}
            description={t`Upload your first build`}
          />
        </div>
      ) : (
        <div className='divide-y overflow-hidden rounded-lg border'>
          {sortVersionsDesc(versions).map((version) => (
            <div
              key={version.version}
              className='hover:bg-surface-2 flex items-center justify-between px-4 py-3 transition-colors'
            >
              <div className='flex items-center gap-3'>
                <Package className='text-muted-foreground size-4' />
                <span className='font-mono text-sm font-semibold'>
                  {version.version}
                </span>
              </div>
              <div className='flex items-center gap-3'>
                <span className='text-muted-foreground bg-surface-2 rounded px-2 py-0.5 font-mono text-xs'>
                  {version.file}
                </span>
                {offered && (
                  <ShareMenu
                    share={() => releaseShare(app, version.version)}
                    labels={labels}
                  >
                    <Button
                      variant='ghost'
                      size='icon'
                      className='h-8 w-8'
                      aria-label={t`Share`}
                    >
                      <Share2 className='h-4 w-4' />
                    </Button>
                  </ShareMenu>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </Section>
  )
}
