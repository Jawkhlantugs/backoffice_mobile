import { clients } from '@/core/network/clients'
import { AppErrors } from '@/core/errors/app-exception'
import { unwrap } from '@/core/network/envelope'
import { cognitoAuth } from '@/services/auth/cognito-auth-service'

/** Вэбийн `auth.types.ts`-ийн `ActionMfaScope` — зөвхөн mobile ашигладаг нь. */
export type ActionMfaScope =
  'withdraw-ban' | 'trade-ban' | 'futures-ban' | 'push-notification-approve'

/**
 * Step-up MFA. Body-д **accessToken** (Bearer дээрх idToken биш) — вэбийн
 * `utils/action-mfa.ts`. Буруу код 401 буцаавал logout хийхгүй
 * (`AUTH_URL_SKIP_LOGOUT`-д `/auth/action-mfa/verify` угтвар таарна).
 */
export const actionMfaRepository = {
  /** Буцаасан token нь зөвхөн энэ `scope`-ийн үйлдэлд хүчинтэй. */
  async verify(code: string, scope: ActionMfaScope): Promise<string> {
    const accessToken = await cognitoAuth.accessToken()
    if (!accessToken) throw AppErrors.auth('expired')
    const response = await clients.backoffice.post('/auth/action-mfa/verify', {
      code,
      accessToken,
      scope,
    })
    const token = unwrap<{ token?: string } | null>(response.data)?.token
    if (!token) throw AppErrors.parse('action-mfa token ирсэнгүй')
    return token
  },

  async verifyTransfer(code: string): Promise<void> {
    const accessToken = await cognitoAuth.accessToken()
    if (!accessToken) throw AppErrors.auth('expired')
    await clients.backoffice.post('/auth/action-mfa/verify-transfer', {
      code,
      accessToken,
    })
  },
}
