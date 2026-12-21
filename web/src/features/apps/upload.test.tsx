// Copyright © 2026 Mochisoft OÜ
// SPDX-License-Identifier: AGPL-3.0-only
// This file is part of Mochi, licensed under the GNU AGPL v3 with the
// Mochi Application Interface Exception - see license.txt and license-exception.md.
import { i18n } from '@lingui/core'
import { I18nProvider } from '@lingui/react'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { UploadVersionDialog } from './upload'

// What each upload was sent with.
const state = vi.hoisted(() => ({ upload: vi.fn() }))

vi.mock('@/hooks/useApps', () => ({
  useUploadVersionMutation: () => ({
    mutateAsync: state.upload,
    isPending: false,
  }),
}))
vi.mock('@mochi/web', async (original) => ({
  ...(await original<typeof import('@mochi/web')>()),
  useUploadProgress: () => ({
    progress: null,
    upload: (run: (progress: () => void) => Promise<unknown>) =>
      run(() => undefined),
  }),
  UploadProgress: () => null,
}))

function show(administrator: boolean) {
  render(
    <I18nProvider i18n={i18n}>
      <UploadVersionDialog
        open
        onOpenChange={() => undefined}
        appId='1TestAppAbcdEfghJkmnPqrsTuvwXyz23456789abcdefghijk'
        showInstallOption={administrator}
        availableTracks={[]}
        defaultTrack='Production'
      />
    </I18nProvider>
  )
}

// Picks a package and presses Upload, answering the upload's arguments.
async function send() {
  const input = document.getElementById('file') as HTMLInputElement
  fireEvent.change(input, {
    target: { files: [new File(['zip'], 'app.zip')] },
  })
  const asked = state.upload.mock.calls.length
  fireEvent.click(screen.getByRole('button', { name: 'Upload version' }))
  await waitFor(() => expect(state.upload.mock.calls.length).toBe(asked + 1))
  return state.upload.mock.calls[asked][0] as {
    install: boolean
    force: boolean
    tracks: string[]
  }
}

// The dialog as the app page draws it, which keeps it mounted while closed.
function dialog(open: boolean, tracks: string[], standard: string) {
  return (
    <I18nProvider i18n={i18n}>
      <UploadVersionDialog
        open={open}
        onOpenChange={() => undefined}
        appId='1TestAppAbcdEfghJkmnPqrsTuvwXyz23456789abcdefghijk'
        showInstallOption={false}
        availableTracks={tracks}
        defaultTrack={standard}
      />
    </I18nProvider>
  )
}

beforeEach(() => {
  i18n.load('en', {})
  i18n.activate('en')
  state.upload.mockReset().mockResolvedValue({ version: '1.0' })
})

afterEach(cleanup)

// #1024: "Install locally" is offered to an administrator alone, and the
// choice it starts on was sent for everyone else too: the server refuses
// install=yes from anyone but an administrator, so no other publisher could
// upload a version at all.
describe('Install locally', () => {
  it('is not asked for by a publisher who is not an administrator', async () => {
    show(false)
    expect(screen.queryByLabelText('Install locally')).toBeNull()
    expect((await send()).install).toBe(false)
  })

  it("is an administrator's to choose", async () => {
    show(true)
    expect((await send()).install).toBe(true)
    fireEvent.change(screen.getByLabelText('Install locally'), {
      target: { value: 'no' },
    })
    expect((await send()).install).toBe(false)
  })
})

// #1025: changing the app's paths is its own choice, offered to any owner once
// the server refuses a version for it, and sent whatever is chosen about
// installing. It used to be reachable only as "Yes, force", an administrator's
// install.
describe('Changing the paths', () => {
  it('is offered once the server refuses changed paths, and then sent', async () => {
    show(false)
    expect(screen.queryByLabelText("Change the app's paths")).toBeNull()
    state.upload.mockRejectedValueOnce(
      Object.assign(new Error('Paths mismatch'), {
        response: { status: 409 },
      })
    )
    expect((await send()).force).toBe(false)
    const control = await screen.findByLabelText("Change the app's paths")
    fireEvent.click(control)
    const sent = await send()
    expect(sent.force).toBe(true)
    expect(sent.install).toBe(false)
  })

  it('is not offered for any other refusal', async () => {
    show(false)
    state.upload.mockRejectedValueOnce(
      Object.assign(new Error('Package refused'), {
        response: { status: 400 },
      })
    )
    await send()
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(screen.queryByLabelText("Change the app's paths")).toBeNull()
  })
})

// The dialog is mounted for the page's life, and the tracks it chose
// when the page first drew were sent on every later upload: after the owner
// made another track the default and deleted the old one, the next upload
// re-created the deleted track and left the new default where it was.
describe('Tracks', () => {
  it('start again from the current default each time the dialog opens', async () => {
    const view = render(dialog(true, ['Production', 'Beta'], 'Production'))
    expect((await send()).tracks).toEqual(['Production'])
    view.rerender(dialog(false, ['Production', 'Beta'], 'Production'))
    view.rerender(dialog(false, ['Beta'], 'Beta'))
    view.rerender(dialog(true, ['Beta'], 'Beta'))
    expect((await send()).tracks).toEqual(['Beta'])
  })

  it('leave out a chosen track the app no longer has', async () => {
    const view = render(dialog(true, ['Production', 'Beta'], 'Production'))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Beta' }))
    view.rerender(dialog(true, ['Production'], 'Production'))
    expect((await send()).tracks).toEqual(['Production'])
  })
})
