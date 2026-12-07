// Copyright © 2026 Mochisoft OÜ
// SPDX-License-Identifier: AGPL-3.0-only
// This file is part of Mochi, licensed under the GNU AGPL v3 with the
// Mochi Application Interface Exception - see license.txt and license-exception.md.
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import type { TransferProgress } from '@mochi/web'
import appsApi from '@/api/apps'
import { appKeys, appQuery, appsQuery } from '@/lib/queries'

export const useAppsQuery = () => useQuery(appsQuery())

export const useAppQuery = (id: string) => useQuery(appQuery(id))

export const useCreateAppMutation = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ name, privacy }: { name: string; privacy: string }) =>
      appsApi.create(name, privacy),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: appKeys.all() })
    },
  })
}

export const useUploadVersionMutation = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      appId,
      file,
      install,
      force,
      tracks,
      onProgress,
    }: {
      appId: string
      file: File
      install: boolean
      force: boolean
      tracks?: string[]
      onProgress?: (event: TransferProgress) => void
    }) =>
      appsApi.uploadVersion(appId, file, install, force, tracks, onProgress),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: appKeys.all() })
    },
  })
}

export const useCreateTrackMutation = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      appId,
      track,
      version,
    }: {
      appId: string
      track: string
      version: string
    }) => appsApi.createTrack(appId, track, version),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: appKeys.all() })
    },
  })
}

export const useSetTrackMutation = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      appId,
      track,
      version,
    }: {
      appId: string
      track: string
      version: string
    }) => appsApi.setTrack(appId, track, version),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: appKeys.all() })
    },
  })
}

export const useDeleteTrackMutation = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ appId, track }: { appId: string; track: string }) =>
      appsApi.deleteTrack(appId, track),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: appKeys.all() })
    },
  })
}

export const useSetDefaultTrackMutation = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ appId, track }: { appId: string; track: string }) =>
      appsApi.setDefaultTrack(appId, track),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: appKeys.all() })
    },
  })
}

export const useSetDistributionMutation = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      appId,
      distribution,
    }: {
      appId: string
      distribution: string
    }) => appsApi.setDistribution(appId, distribution),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: appKeys.all() })
    },
  })
}
