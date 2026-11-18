import { useState } from 'react'
import { View } from 'react-native'
import { Image } from 'expo-image'

import { cn } from '@/lib/cn'

import { AppText } from './app-text'

/** Имэйл эсвэл нэрнээс эхний хоёр үсэг — зураггүй үед. */
function initials(source: string | undefined): string {
  const clean = (source ?? '').trim()
  if (clean.length === 0) return '—'

  const name = clean.split('@')[0] ?? clean
  const parts = name.split(/[.\-_\s]+/).filter((part) => part.length > 0)
  if (parts.length < 2) return name.slice(0, 2).toUpperCase()

  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase()
}

export function Avatar({
  source,
  imageUrl,
  size = 'md',
  className,
}: {
  /** Имэйл эсвэл харагдах нэр. */
  source: string | undefined
  /** Татагдахгүй бол (хугацаа нь дууссан FB линк) үсэг рүү буцна. */
  imageUrl?: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const showImage = imageUrl !== undefined && imageUrl !== failedUrl

  const box =
    size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-14 w-14' : 'h-10 w-10'

  return (
    <View
      className={cn(
        'items-center justify-center rounded-full border border-border bg-muted',
        box,
        showImage && 'overflow-hidden',
        className,
      )}
    >
      {showImage ? (
        <Image
          source={{ uri: imageUrl }}
          contentFit="cover"
          // Хэрэглэгчийн зураг — диск рүү кэшлэхгүй (§11.4).
          cachePolicy="memory"
          accessibilityIgnoresInvertColors
          onError={() => setFailedUrl(imageUrl)}
          // expo-image нь className уншдаггүй.
          style={{ width: '100%', height: '100%' }}
        />
      ) : (
        <AppText
          variant={size === 'lg' ? 'title' : 'caption'}
          className="font-semibold text-foreground"
        >
          {initials(source)}
        </AppText>
      )}
    </View>
  )
}
