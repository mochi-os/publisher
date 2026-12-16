// Copyright © 2026 Mochisoft OÜ
// SPDX-License-Identifier: AGPL-3.0-only
// This file is part of Mochi, licensed under the GNU AGPL v3 with the
// Mochi Application Interface Exception - see license.txt and license-exception.md.
import { useState, useRef } from 'react'
import { Trans, useLingui } from '@lingui/react/macro'
import {
  Button,
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  Input,
  Label,
  Switch,
  extractStatus,
  getErrorMessage,
  toast,
  UploadProgress,
  useUploadProgress,
} from '@mochi/web'
import { Upload } from 'lucide-react'
import { useUploadVersionMutation } from '@/hooks/useApps'

// The status the server refuses a version with whose paths differ from the
// last version's: the owner may confirm the change and send it again.
const PATHS_CHANGED = 409

export function UploadVersionDialog({
  open,
  onOpenChange,
  appId,
  showInstallOption,
  availableTracks,
  defaultTrack,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  appId: string
  // "Install locally" is an administrator's: anyone else's upload is sent
  // with install=no, which the server would otherwise refuse outright.
  showInstallOption: boolean
  availableTracks: string[]
  defaultTrack: string
}) {
  const { t } = useLingui()
  const [file, setFile] = useState<File | null>(null)
  const [installOption, setInstallOption] = useState<'yes' | 'no'>('yes')
  // The paths override, apart from installing: offered to every owner once
  // the server has refused a version for changing them.
  const [pathsChanged, setPathsChanged] = useState(false)
  const [force, setForce] = useState(false)
  // The app's default track is what an upload updates unless the owner picks
  // otherwise; a fixed name here re-created a track the owner had removed.
  const [selectedTracks, setSelectedTracks] = useState<string[]>([defaultTrack])
  // The dialog stays mounted for the page's life, so each opening starts again
  // from the app's tracks as they are now: a choice kept from an earlier
  // opening named a default since changed, or a track since deleted, which
  // has no checkbox to untick.
  const [shown, setShown] = useState(open)
  if (open !== shown) {
    setShown(open)
    if (open) {
      setFile(null)
      setInstallOption('yes')
      setPathsChanged(false)
      setForce(false)
      setSelectedTracks([defaultTrack])
    }
  }
  const fileInputRef = useRef<HTMLInputElement>(null)
  const uploadMutation = useUploadVersionMutation()
  const { progress, upload } = useUploadProgress()

  const toggleTrack = (track: string) => {
    setSelectedTracks((prev) =>
      prev.includes(track) ? prev.filter((t) => t !== track) : [...prev, track]
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!file) {
      toast.error(t`Please select a file`)
      return
    }

    const install = showInstallOption && installOption === 'yes'

    try {
      const data = await upload((onProgress) =>
        uploadMutation.mutateAsync({
          appId,
          file,
          install,
          force,
          // Only tracks the app has: the server refuses any other.
          tracks: selectedTracks.filter((track) =>
            availableTracks.includes(track)
          ),
          onProgress,
        })
      )
      toast.success(t`Version ${data.version} uploaded`)
      setFile(null)
      setInstallOption('yes')
      setPathsChanged(false)
      setForce(false)
      setSelectedTracks([defaultTrack])
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
      onOpenChange(false)
    } catch (error) {
      if (extractStatus(error) === PATHS_CHANGED) setPathsChanged(true)
      toast.error(getErrorMessage(error, t`Failed to upload version`))
    }
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>
            <Trans>Upload new version</Trans>
          </ResponsiveDialogTitle>
          <ResponsiveDialogDescription className='sr-only'>
            <Trans>Upload new version</Trans>
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <form onSubmit={handleSubmit}>
          <div className='space-y-4 py-4'>
            <div className='space-y-2'>
              <Label htmlFor='file'>
                <Trans>Build file</Trans>
              </Label>
              <Input
                ref={fileInputRef}
                id='file'
                type='file'
                accept='.zip'
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </div>
            {showInstallOption && (
              <div className='space-y-2'>
                <Label htmlFor='install'>
                  <Trans>Install locally</Trans>
                </Label>
                <select
                  id='install'
                  value={installOption}
                  onChange={(e) =>
                    setInstallOption(e.target.value as 'yes' | 'no')
                  }
                  className='border-input bg-background flex h-10 w-full rounded-md border px-3 py-2 text-sm'
                >
                  <option value='yes'>{t`Yes`}</option>
                  <option value='no'>{t`No`}</option>
                </select>
              </div>
            )}
            {pathsChanged && (
              <div className='flex items-center justify-between gap-2'>
                <Label htmlFor='force'>
                  <Trans>Change the app's paths</Trans>
                </Label>
                <Switch id='force' checked={force} onCheckedChange={setForce} />
              </div>
            )}
            {availableTracks.length > 0 && (
              <div className='space-y-2'>
                <Label>
                  <Trans>Update tracks</Trans>
                </Label>
                <div className='grid grid-cols-2 gap-2'>
                  {availableTracks.map((track) => (
                    <label
                      key={track}
                      className='hover:bg-hover active:bg-interactive-active flex cursor-pointer items-center gap-2 rounded-md border p-2 transition-colors'
                    >
                      <input
                        type='checkbox'
                        checked={selectedTracks.includes(track)}
                        onChange={() => toggleTrack(track)}
                        className='accent-primary h-4 w-4 rounded border-gray-300'
                      />
                      <span className='text-sm'>{track}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
          <UploadProgress progress={progress} className='pt-2' />
          <ResponsiveDialogFooter>
            <Button
              type='button'
              variant='outline'
              onClick={() => onOpenChange(false)}
            >
              <Trans>Cancel</Trans>
            </Button>
            <Button
              type='submit'
              loading={uploadMutation.isPending}
              icon={<Upload className='size-4' />}
            >
              <Trans>Upload version</Trans>
            </Button>
          </ResponsiveDialogFooter>
        </form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
