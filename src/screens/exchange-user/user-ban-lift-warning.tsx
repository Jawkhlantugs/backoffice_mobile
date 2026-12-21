import { View } from 'react-native'

import { AppText } from '@/components'
import { messages } from '@/lib/messages'

const text = messages.users.ban.liftWarning

/** Withdraw нээхэд ямар хоригууд хамт арилахыг анхааруулна (вэбтэй ижил). */
export function UserBanLiftWarning() {
  return (
    <View className="gap-1 rounded-lg border border-destructive bg-destructive-subtle p-3">
      <AppText variant="caption" className="font-semibold text-destructive">
        {text.title}
      </AppText>
      <AppText variant="caption" className="text-destructive">
        {text.intro}
      </AppText>
      {[text.tenYear, text.allBans].map((line) => (
        <View key={line} className="flex-row gap-2 pl-2">
          <AppText variant="caption" className="text-destructive">
            •
          </AppText>
          <AppText variant="caption" className="flex-1 text-destructive">
            {line}
          </AppText>
        </View>
      ))}
      <AppText variant="caption" className="font-semibold text-destructive">
        {text.question}
      </AppText>
    </View>
  )
}
