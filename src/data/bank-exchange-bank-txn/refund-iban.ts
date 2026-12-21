export const IBAN_PREFIX = 'MN'

/** Вэбтэй ижил: үүнээс урт болсон үед л дансны нэр хайна. */
const MIN_SEARCH_LENGTH = 10

/**
 * Вэбийн IBAN талбарын дүрэм: том үсэг, `MN` угтвар арилахгүй. Утсан дээр
 * IBAN-ыг ихэвчлэн paste хийдэг тул зай болон давхардсан `MN`-ийг арилгана.
 */
export function nextRefundIban(current: string, raw: string): string {
  const value = raw
    .replace(/\s+/g, '')
    .toUpperCase()
    .replace(/^(MN)+/, IBAN_PREFIX)

  if (value.startsWith(IBAN_PREFIX)) return value
  return value.length < IBAN_PREFIX.length ? IBAN_PREFIX : current
}

export function isIbanSearchable(iban: string): boolean {
  return iban.length > MIN_SEARCH_LENGTH
}
