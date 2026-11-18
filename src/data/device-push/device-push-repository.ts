import { clients } from '@/core/network/clients'

/** Endpoint: `POST {security}/push-token` — нэвтэрсэн админд Expo token холбоно. */
export const devicePushRepository = {
  async register(token: string): Promise<void> {
    await clients.security.post('/push-token', { token })
  },
}
