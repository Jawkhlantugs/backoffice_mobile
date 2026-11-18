import { toSocialAccount } from '../social-follower-dto'

describe('social follower dto', () => {
  it('төлөвгүй мөр PENDING, handle нь providerUserId руу буцна', () => {
    const account = toSocialAccount({ userId: 'u', providerUserId: 'p1' })
    expect(account.status).toBe('PENDING')
    expect(account.handle).toBe('p1')
    expect(account.name).toBeUndefined()
  })

  it('oauth нэр байвал түүнийг, үгүй бол овог нэрийг авна', () => {
    expect(
      toSocialAccount({ oauthData: { name: ' Bat ' }, firstName: 'X' }).name,
    ).toBe('Bat')
    expect(toSocialAccount({ firstName: 'Bat', lastName: 'Dorj' }).name).toBe(
      'Bat Dorj',
    )
  })

  it('FB зураг pictureUrl, үгүй бол photo_url-аас; хоосон бол байхгүй', () => {
    expect(
      toSocialAccount({
        oauthData: { pictureUrl: 'https://a', photo_url: 'https://b' },
      }).pictureUrl,
    ).toBe('https://a')
    expect(
      toSocialAccount({ oauthData: { photo_url: 'https://b' } }).pictureUrl,
    ).toBe('https://b')
    expect(
      toSocialAccount({ oauthData: { pictureUrl: ' ' } }).pictureUrl,
    ).toBeUndefined()
  })

  it('танихгүй төлөвийг PENDING болгоно', () => {
    expect(toSocialAccount({ status: 'WEIRD' }).status).toBe('PENDING')
    expect(toSocialAccount({ status: 'REJECT' }).status).toBe('REJECT')
  })
})
