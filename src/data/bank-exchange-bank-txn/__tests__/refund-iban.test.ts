import { isIbanSearchable, nextRefundIban } from '../refund-iban'

describe('буцаалтын IBAN', () => {
  it('том үсэг болгож, paste хийсэн зайг арилгана', () => {
    expect(nextRefundIban('MN', 'mn12 0005 0051 2510')).toBe('MN12000500512510')
  })

  it('MN-ий ард бүтэн IBAN paste хийхэд угтвар давхардахгүй', () => {
    expect(nextRefundIban('MN', 'MNMN120005')).toBe('MN120005')
  })

  it('MN угтварыг арилгах боломжгүй', () => {
    expect(nextRefundIban('MN', 'M')).toBe('MN')
    expect(nextRefundIban('MN12', '')).toBe('MN')
    expect(nextRefundIban('MN12', 'N12')).toBe('MN12')
  })

  it('10-аас урт болсон үед л дансны нэр хайна', () => {
    expect(isIbanSearchable('MN12345678')).toBe(false)
    expect(isIbanSearchable('MN123456789')).toBe(true)
  })
})
