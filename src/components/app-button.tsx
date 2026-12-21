import { useState } from 'react'
import { ActivityIndicator, Pressable, View } from 'react-native'

import { cn } from '@/lib/cn'
import { logger } from '@/lib/logger'
import { iconSize, type AppColors } from '@/theme/tokens'
import { useAppColors } from '@/theme/use-theme'

import { AppIcon, type AppIconName, type IconTone } from './app-icon'
import { AppText } from './app-text'
import { GlassSurface } from './glass-surface'

type Variant =
  'primary' | 'secondary' | 'destructive' | 'success' | 'warning' | 'ghost'
type Size = 'md' | 'lg'

/** Glass байхгүй үеийн хатуу дэвсгэр — өмнөх харагдацтай ижил. */
const FALLBACK: Record<Variant, string> = {
  primary: 'bg-primary',
  secondary: 'bg-card border border-border',
  destructive: 'bg-destructive',
  success: 'bg-success',
  warning: 'bg-warning',
  ghost: 'bg-transparent',
}

const LABEL: Record<Variant, string> = {
  primary: 'text-primary-foreground',
  secondary: 'text-foreground',
  destructive: 'text-destructive-foreground',
  success: 'text-success-foreground',
  warning: 'text-warning-foreground',
  ghost: 'text-muted-foreground',
}

const ICON_TONE: Record<Variant, IconTone> = {
  primary: 'inverse',
  secondary: 'default',
  destructive: 'inverse',
  success: 'inverse',
  warning: 'inverse',
  ghost: 'muted',
}

/** Glass-ийн будаг: secondary нь цэвэр glass, бусад нь өнгөтэй. */
const TINT: Record<
  Exclude<Variant, 'ghost'>,
  (colors: AppColors) => string | undefined
> = {
  primary: (colors) => colors.primary,
  secondary: () => undefined,
  destructive: (colors) => colors.destructive,
  success: (colors) => colors.success,
  warning: (colors) => colors.warning,
}

const HEIGHT: Record<Size, string> = {
  md: 'h-11',
  lg: 'h-12',
}

export type AppButtonProps = {
  label: string
  onPress: () => void | Promise<void>
  variant?: Variant
  size?: Size
  icon?: AppIconName
  disabled?: boolean
  loading?: boolean
  className?: string
}

/**
 * Дарангуутаа өөрөө түгжигдэнэ (§1.5): `onPress` нь Promise буцаавал дуустал
 * дахин дарагдахгүй. Мөнгө хөдөлгөх товч дээр давхар илгээлт нь хоёр
 * гүйлгээ болдог тул энэ хамгаалалт компонент дотор байх ёстой — дуудагч
 * бүрийн санах ойд биш.
 */
export function AppButton({
  label,
  onPress,
  variant = 'primary',
  size = 'lg',
  icon,
  disabled = false,
  loading = false,
  className,
}: AppButtonProps) {
  const [busy, setBusy] = useState(false)
  const { colors } = useAppColors()

  const inactive = disabled || loading || busy

  async function handlePress() {
    if (inactive) return
    setBusy(true)
    try {
      await onPress()
    } catch (error) {
      // Mutation-ы алдааг MutationCache toast-оор харуулсан. Энд барихгүй бол
      // unhandled rejection болж, дараагийн мөрүүд (sheet хаах) алгасагдана.
      logger.warn('AppButton onPress failed', error)
    } finally {
      setBusy(false)
    }
  }

  const content =
    loading || busy ? (
      <ActivityIndicator
        color={
          variant === 'secondary' || variant === 'ghost'
            ? colors.foreground
            : colors.primaryForeground
        }
      />
    ) : (
      <>
        {icon ? (
          <AppIcon name={icon} size={iconSize.sm} tone={ICON_TONE[variant]} />
        ) : null}
        <View>
          <AppText
            variant="body"
            className={cn('font-semibold', LABEL[variant])}
          >
            {label}
          </AppText>
        </View>
      </>
    )

  const inner = 'flex-row items-center justify-center gap-2 rounded-lg px-4'

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: loading || busy }}
      disabled={inactive}
      onPress={handlePress}
      className={cn(inactive && 'opacity-50', className)}
    >
      {variant === 'ghost' ? (
        <View className={cn(inner, HEIGHT[size])}>{content}</View>
      ) : (
        <GlassSurface
          interactive={!inactive}
          tintColor={TINT[variant](colors)}
          fallbackClassName={FALLBACK[variant]}
          className={cn(inner, HEIGHT[size])}
        >
          {content}
        </GlassSurface>
      )}
    </Pressable>
  )
}
