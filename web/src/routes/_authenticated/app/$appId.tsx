// Copyright © 2026 Mochisoft OÜ
// SPDX-License-Identifier: AGPL-3.0-only
// This file is part of Mochi, licensed under the GNU AGPL v3 with the
// Mochi Application Interface Exception - see license.txt and license-exception.md.
import { useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { Trans, useLingui } from '@lingui/react/macro'
import {
  Button,
  cn,
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  PageHeader,
  Input,
  Label,
  Main,
  usePageTitle,
  getErrorMessage,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  toast,
  Section,
  FieldRow,
  DataChip,
  EmptyState,
  GeneralError,
  ListSkeleton,
  ApiError,
  textUnchanged,
} from '@mochi/web'
import {
  Upload,
  Plus,
  MoreHorizontal,
  Package,
  Shield,
  Globe,
  Lock,
} from 'lucide-react'
import { appQuery } from '@/lib/queries'
import { sortVersionsDesc } from '@/lib/version'
import {
  useAppQuery,
  useCreateTrackMutation,
  useSetTrackMutation,
  useDeleteTrackMutation,
  useSetDefaultTrackMutation,
  useSetDistributionMutation,
} from '@/hooks/useApps'
import { UploadVersionDialog } from '@/features/apps/upload'
import { VersionHistory } from '@/features/apps/versions'

type TabId = 'details' | 'versions' | 'tracks'

type AppSearch = {
  tab?: TabId
}

export const Route = createFileRoute('/_authenticated/app/$appId')({
  validateSearch: (search: Record<string, unknown>): AppSearch => ({
    tab:
      search.tab === 'details' ||
      search.tab === 'versions' ||
      search.tab === 'tracks'
        ? search.tab
        : undefined,
  }),
  // The app, asked for beside the route's code rather than once the page has
  // mounted. Not awaited: the page's query joins it.
  loader: ({ context, params }) => {
    void context.queryClient.prefetchQuery(appQuery(params.appId))
  },
  component: AppPage,
})

function AppPage() {
  const { t } = useLingui()
  const { appId } = Route.useParams()
  const navigate = useNavigate()
  const { data, isLoading, isError, error, refetch } = useAppQuery(appId)
  const setDistributionMutation = useSetDistributionMutation()
  const [showUploadDialog, setShowUploadDialog] = useState(false)
  const [showAddTrack, setShowAddTrack] = useState(false)

  const handleSetDistribution = (value: string) => {
    setDistributionMutation.mutate(
      { appId, distribution: value },
      {
        onSuccess: () => {
          // The label, not the enum value, reaches the toast.
          const distribution =
            value === 'restricted' ? t`Restricted` : t`Published`
          toast.success(t`Distribution set to ${distribution}`)
        },
        onError: (error) => {
          toast.error(getErrorMessage(error, t`Failed to update distribution`))
        },
      }
    )
  }
  const navigateApp = Route.useNavigate()
  const { tab } = Route.useSearch()
  const activeTab = tab ?? 'details'
  const tabLabels: Record<TabId, string> = {
    details: t`Details`,
    versions: t`Versions`,
    tracks: t`Tracks`,
  }

  const setActiveTab = (newTab: TabId) => {
    void navigateApp({ search: { tab: newTab }, replace: true })
  }
  const goBackToApps = () => navigate({ to: '/' })

  usePageTitle(data?.app?.name ?? t`App`)

  if (isLoading) {
    return (
      <>
        <PageHeader
          title={t`Loading app...`}
          back={{ label: t`Back to apps`, onFallback: goBackToApps }}
        />
        <Main className='pt-2'>
          <ListSkeleton variant='card' count={3} />
        </Main>
      </>
    )
  }

  if (isError) {
    if (error instanceof ApiError && error.status === 404) {
      return (
        <>
          <PageHeader
            title={t`App not found`}
            back={{ label: t`Back to apps`, onFallback: goBackToApps }}
          />
          <Main>
            <EmptyState
              icon={Package}
              title={t`App not found`}
              description={t`The requested app could not be found.`}
            />
          </Main>
        </>
      )
    }

    return (
      <>
        <PageHeader
          title={t`App`}
          back={{ label: t`Back to apps`, onFallback: goBackToApps }}
        />
        <Main>
          <GeneralError error={error} minimal mode='inline' reset={refetch} />
        </Main>
      </>
    )
  }

  if (!data || !data.app) {
    return (
      <>
        <PageHeader
          title={t`App not found`}
          back={{ label: t`Back to apps`, onFallback: goBackToApps }}
        />
        <Main>
          <EmptyState
            icon={Package}
            title={t`App not found`}
            description={t`The requested app could not be found.`}
          />
        </Main>
      </>
    )
  }

  const { app, tracks, versions, administrator, share, publisher } = data

  // Build share link using the mochi: URI scheme.
  // Public/directory apps need only the app entity; private apps qualify the publisher.
  const shareString =
    app.privacy === 'public'
      ? `mochi:app/install/${app.id}`
      : `mochi:app/install/${app.id}?publisher=${publisher}`

  // Show share page for unauthenticated users or non-admins
  if (share) {
    return (
      <SharePage
        app={app}
        tracks={tracks}
        shareString={shareString}
        onBack={goBackToApps}
      />
    )
  }

  // Show management page for administrators
  return (
    <>
      <PageHeader
        title={app.name}
        back={{ label: t`Back to apps`, onFallback: goBackToApps }}
      />
      <Main className='space-y-6 pt-2'>
        <div className='flex items-center justify-between border-b'>
          <div className='flex gap-1'>
            {(['details', 'versions', 'tracks'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={cn(
                  'px-4 py-2 text-sm font-medium transition-colors',
                  '-mb-px border-b-2',
                  activeTab === tab
                    ? 'border-primary text-foreground'
                    : 'text-muted-foreground hover:text-foreground border-transparent'
                )}
              >
                {tabLabels[tab]}
              </button>
            ))}
          </div>
          {activeTab === 'versions' && (
            <Button
              onClick={() => setShowUploadDialog(true)}
              className='mb-2'
              size='sm'
            >
              <Upload className='me-2 h-4 w-4' />
              <Trans>Upload new version</Trans>
            </Button>
          )}
          {activeTab === 'tracks' && (
            <Button
              variant='outline'
              size='sm'
              onClick={() => setShowAddTrack(true)}
              className='mb-2'
            >
              <Plus className='me-2 h-4 w-4' />
              <Trans>Create track</Trans>
            </Button>
          )}
        </div>

        <div className='pt-2'>
          {activeTab === 'details' && (
            <div className='space-y-6'>
              <Section title={t`Identity`}>
                <div className='divide-y-0'>
                  <FieldRow label={t`Application ID`}>
                    <DataChip value={app.id} />
                  </FieldRow>
                  <FieldRow label={t`Fingerprint`}>
                    <DataChip value={app.fingerprint || ''} truncate='middle' />
                  </FieldRow>
                  <FieldRow label={t`Privacy`}>
                    <div className='flex items-center gap-2'>
                      {app.privacy === 'public' ? (
                        <DataChip
                          value={t`Public`}
                          icon={<Globe className='size-3.5' />}
                          copyable={false}
                        />
                      ) : (
                        <DataChip
                          value={t`Private`}
                          icon={<Lock className='size-3.5' />}
                          copyable={false}
                        />
                      )}
                    </div>
                  </FieldRow>
                  <FieldRow label={t`Distribution`}>
                    <Select
                      value={app.distribution ?? 'published'}
                      onValueChange={handleSetDistribution}
                      disabled={setDistributionMutation.isPending}
                    >
                      <SelectTrigger className='h-8 w-36 text-xs'>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value='published'>
                          <Trans>Published</Trans>
                        </SelectItem>
                        <SelectItem value='restricted'>
                          <Trans>Restricted</Trans>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </FieldRow>
                </div>
              </Section>

              <Section title={t`Sharing`}>
                <div className='space-y-4'>
                  <p className='text-muted-foreground text-sm'>
                    <Trans>
                      Users can install this application by pasting this link
                      into their Apps page.
                    </Trans>
                  </p>
                  <DataChip value={shareString} copyButtonMode='always' />
                </div>
              </Section>
            </div>
          )}

          {activeTab === 'versions' && (
            <VersionHistory app={app} versions={versions} />
          )}

          {activeTab === 'tracks' && (
            <TracksTab
              appId={appId}
              tracks={tracks}
              versions={versions}
              // 'Production' is an identifier (matches an API key), not a UI label.
              // eslint-disable-next-line lingui/no-unlocalized-strings
              defaultTrack={app.default_track ?? 'Production'}
              showAddTrack={showAddTrack}
              setShowAddTrack={setShowAddTrack}
            />
          )}
        </div>

        <UploadVersionDialog
          open={showUploadDialog}
          onOpenChange={setShowUploadDialog}
          appId={appId}
          showInstallOption={administrator}
          availableTracks={tracks.map((t) => t.track)}
          // 'Production' is an identifier (matches an API key), not a UI label.
          // eslint-disable-next-line lingui/no-unlocalized-strings
          defaultTrack={app.default_track ?? 'Production'}
        />
      </Main>
    </>
  )
}

function SharePage({
  app,
  tracks,
  shareString,
  onBack,
}: {
  app: { id: string; name: string; privacy: string; fingerprint?: string }
  tracks: { track: string; version: string }[]
  shareString: string
  onBack: () => void | Promise<void>
}) {
  const { t } = useLingui()
  return (
    <>
      <PageHeader
        title={app.name}
        back={{ label: t`Back to apps`, onFallback: onBack }}
      />
      <Main className='pt-2'>
        <div className='space-y-6'>
          <Section title={t`Install app`}>
            <div className='space-y-4'>
              <p className='text-muted-foreground text-sm'>
                <Trans>
                  Copy this link and paste it in your Mochi server's Apps page
                  to install.
                </Trans>
              </p>
              <DataChip value={shareString} copyButtonMode='always' />
            </div>
          </Section>

          <Section title={t`Details`}>
            <div className='divide-y-0'>
              <FieldRow label={t`Fingerprint`}>
                <DataChip value={app.fingerprint || ''} truncate='middle' />
              </FieldRow>
              <FieldRow label={t`Privacy`}>
                <DataChip
                  value={app.privacy === 'public' ? t`Public` : t`Private`}
                  icon={
                    app.privacy === 'public' ? (
                      <Globe className='size-3.5' />
                    ) : (
                      <Lock className='size-3.5' />
                    )
                  }
                  copyable={false}
                />
              </FieldRow>
            </div>
          </Section>

          {tracks.length > 0 && (
            <Section title={t`Available versions`}>
              <div className='divide-y overflow-hidden rounded-lg border'>
                {tracks.map((track) => (
                  <div
                    key={track.track}
                    className='flex items-center justify-between px-4 py-3'
                  >
                    <span className='text-sm font-medium'>{track.track}</span>
                    <DataChip value={track.version} copyable={false} />
                  </div>
                ))}
              </div>
            </Section>
          )}
        </div>
      </Main>
    </>
  )
}

function TracksTab({
  appId,
  tracks,
  versions,
  defaultTrack,
  showAddTrack,
  setShowAddTrack,
}: {
  appId: string
  tracks: { track: string; version: string }[]
  versions: { version: string }[]
  defaultTrack: string
  showAddTrack: boolean
  setShowAddTrack: (open: boolean) => void
}) {
  const { t } = useLingui()
  const [newTrackName, setNewTrackName] = useState('')
  const [newTrackVersion, setNewTrackVersion] = useState('__none__')

  const createTrackMutation = useCreateTrackMutation()
  const setTrackMutation = useSetTrackMutation()
  const deleteTrackMutation = useDeleteTrackMutation()
  const setDefaultTrackMutation = useSetDefaultTrackMutation()

  const handleCreateTrack = () => {
    if (!newTrackName) return
    const version = newTrackVersion === '__none__' ? '' : newTrackVersion
    createTrackMutation.mutate(
      { appId, track: newTrackName, version },
      {
        onSuccess: () => {
          toast.success(t`Track created`)
          setNewTrackName('')
          setNewTrackVersion('__none__')
          setShowAddTrack(false)
        },
        onError: (error) => {
          toast.error(getErrorMessage(error, t`Failed to create track`))
        },
      }
    )
  }

  const handleSetTrackVersion = (
    track: string,
    version: string,
    currentVersion: string
  ) => {
    if (textUnchanged(version, currentVersion)) return
    setTrackMutation.mutate(
      { appId, track, version },
      {
        onSuccess: () => {
          toast.success(t`Track "${track}" updated to ${version}`)
        },
        onError: (error) => {
          toast.error(getErrorMessage(error, t`Failed to update track`))
        },
      }
    )
  }

  const handleDeleteTrack = (track: string) => {
    deleteTrackMutation.mutate(
      { appId, track },
      {
        onSuccess: () => {
          toast.success(t`Track "${track}" deleted`)
        },
        onError: (error) => {
          toast.error(getErrorMessage(error, t`Failed to delete track`))
        },
      }
    )
  }

  const handleSetDefaultTrack = (track: string) => {
    setDefaultTrackMutation.mutate(
      { appId, track },
      {
        onSuccess: () => {
          toast.success(t`Default track set to "${track}"`)
        },
        onError: (error) => {
          toast.error(getErrorMessage(error, t`Failed to set default track`))
        },
      }
    )
  }

  return (
    <Section title={t`Release tracks`}>
      {tracks.length === 0 ? (
        <div className='py-8'>
          <EmptyState
            icon={Shield}
            title={t`No tracks`}
            description={t`Create your first release track`}
          />
        </div>
      ) : (
        <div className='divide-y overflow-hidden rounded-lg border'>
          {tracks.map((track) => (
            <div
              key={track.track}
              className='hover:bg-surface-2 flex items-center justify-between px-4 py-3 transition-colors'
            >
              <span className='flex items-center gap-2 text-sm font-semibold'>
                {track.track}
                {track.track === defaultTrack && (
                  <span className='bg-primary/10 text-primary rounded-full px-1.5 py-0.5 text-[10px] tracking-wider uppercase'>
                    <Trans>Default</Trans>
                  </span>
                )}
              </span>

              <div className='flex items-center gap-3'>
                <Select
                  value={track.version}
                  onValueChange={(v) =>
                    handleSetTrackVersion(track.track, v, track.version)
                  }
                >
                  <SelectTrigger className='h-8 w-32 font-mono text-xs'>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {sortVersionsDesc(versions).map((v) => (
                      <SelectItem
                        key={v.version}
                        value={v.version}
                        className='font-mono text-xs'
                      >
                        {v.version}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant='ghost'
                      size='icon'
                      className='h-8 w-8'
                      aria-label={t`Open track actions`}
                    >
                      <MoreHorizontal className='h-4 w-4' />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align='end'>
                    <DropdownMenuItem
                      onClick={() => handleSetDefaultTrack(track.track)}
                      disabled={track.track === defaultTrack}
                      className='text-xs'
                    >
                      <Trans>Set as default</Trans>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => handleDeleteTrack(track.track)}
                      disabled={track.track === defaultTrack}
                      className='text-destructive text-xs'
                    >
                      <Trans>Delete track</Trans>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          ))}
        </div>
      )}

      <ResponsiveDialog
        open={showAddTrack}
        onOpenChange={(open) => {
          setShowAddTrack(open)
          if (!open) {
            setNewTrackName('')
            setNewTrackVersion('__none__')
          }
        }}
      >
        <ResponsiveDialogContent>
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>
              <Trans>Create track</Trans>
            </ResponsiveDialogTitle>
            <ResponsiveDialogDescription className='sr-only'>
              <Trans>Create track</Trans>
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>
          <div className='space-y-4 py-4'>
            <div className='space-y-2'>
              <Label htmlFor='trackName'>
                <Trans>Track name</Trans>
              </Label>
              <Input
                id='trackName'
                placeholder={t`e.g. Staging`}
                value={newTrackName}
                onChange={(e) => setNewTrackName(e.target.value)}
              />
            </div>
            <div className='space-y-2'>
              <Label>
                <Trans>Initial version</Trans>
              </Label>
              <Select
                value={newTrackVersion}
                onValueChange={setNewTrackVersion}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t`No version`} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem
                    value='__none__'
                    className='text-muted-foreground'
                  >
                    <Trans>Leave empty</Trans>
                  </SelectItem>
                  {sortVersionsDesc(versions).map((v) => (
                    <SelectItem
                      key={v.version}
                      value={v.version}
                      className='font-mono'
                    >
                      {v.version}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <ResponsiveDialogFooter>
            <Button variant='outline' onClick={() => setShowAddTrack(false)}>
              <Trans>Cancel</Trans>
            </Button>
            <Button
              onClick={handleCreateTrack}
              loading={createTrackMutation.isPending}
              disabled={!newTrackName}
              icon={<Plus className='size-4' />}
            >
              <Trans>Create track</Trans>
            </Button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    </Section>
  )
}

