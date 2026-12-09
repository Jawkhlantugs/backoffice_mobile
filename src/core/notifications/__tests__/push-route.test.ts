import { pushRouteOf } from '../push-route'

describe('pushRouteOf', () => {
  it.each([
    ['BANK_WITHDRAWAL_PROCESSING', '/finance/bank-withdrawals?refId=BW-1'],
    [
      'EXCHANGE_TXN_MANUAL_REFUND',
      '/finance/bank-exchange-bank-txn?refId=BW-1',
    ],
    ['BUYNOW_ORDER_ERROR', '/finance/buynow-orders?refId=BW-1'],
    ['CONVERT_PARTIALLY_COMPLETED', '/finance/convert?refId=BW-1'],
    ['CRYPTO_WITHDRAW_FAILED', '/finance/crypto-withdrawal?refId=BW-1'],
    ['CRYPTO_WITHDRAW_SUSPENDED', '/finance/crypto-withdrawal?refId=BW-1'],
    ['SUPPORT_TICKET_NEW', '/support/BW-1'],
    ['TAKE_ACTION_SUBMITTED', '/take-action/user/BW-1'],
  ])('%s → бичлэгийн зам', (event, route) => {
    expect(pushRouteOf({ event, refId: 'BW-1' })).toBe(route)
  })

  it('SUPPORT_TICKET_MESSAGE → refId-ийн ticket хэсэг', () => {
    expect(
      pushRouteOf({ event: 'SUPPORT_TICKET_MESSAGE', refId: '42:msg-1' }),
    ).toBe('/support/42')
    expect(pushRouteOf({ event: 'SUPPORT_TICKET_MESSAGE', refId: '42' })).toBe(
      '/support/42',
    )
    expect(
      pushRouteOf({ event: 'SUPPORT_TICKET_MESSAGE', refId: ':msg-1' }),
    ).toBe('/support')
    expect(pushRouteOf({ event: 'SUPPORT_TICKET_MESSAGE' })).toBe('/support')
  })

  it('refId-гүй бол жагсаалт руу', () => {
    expect(pushRouteOf({ event: 'BUYNOW_ORDER_ERROR' })).toBe(
      '/finance/buynow-orders',
    )
    expect(pushRouteOf({ event: 'SUPPORT_TICKET_NEW' })).toBe('/support')
    expect(pushRouteOf({ event: 'TAKE_ACTION_SUBMITTED', refId: '  ' })).toBe(
      '/take-action',
    )
  })

  it('refId-г URL-д аюулгүй болгоно', () => {
    expect(
      pushRouteOf({ event: 'CONVERT_PARTIALLY_COMPLETED', refId: 'a/b&c' }),
    ).toBe('/finance/convert?refId=a%2Fb%26c')
    expect(pushRouteOf({ event: 'SUPPORT_TICKET_NEW', refId: '../x' })).toBe(
      '/support/..%2Fx',
    )
  })

  it('танихгүй event, prototype түлхүүрийг нээхгүй', () => {
    expect(pushRouteOf({ event: 'UNKNOWN', refId: '1' })).toBeNull()
    expect(pushRouteOf({ event: 'constructor', refId: '1' })).toBeNull()
    expect(pushRouteOf({})).toBeNull()
  })

  it('event-гүй бол хуучин `url`-ийг дагана, гадаад URL биш', () => {
    expect(pushRouteOf({ url: '/support/1' })).toBe('/support/1')
    expect(pushRouteOf({ url: '//evil.com' })).toBeNull()
    expect(pushRouteOf({ url: 'https://evil.com' })).toBeNull()
  })
})
