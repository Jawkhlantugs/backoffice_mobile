import { AppErrors } from '@/core/errors/app-exception'
import type { PickedFile } from '@/data/social-follower/social-follower-model'
import { messages } from '@/lib/messages'

/** Android зарим файл менежер CSV-г excel/plain гэж тэмдэглэдэг. */
const CSV_TYPES = [
  'text/csv',
  'text/comma-separated-values',
  'application/vnd.ms-excel',
  'text/plain',
]

/**
 * `image-picker-service`-тэй ижил шалтгаанаар native модулийг дарах үед л
 * ачаална — хуучин build дээр follower дэлгэц бүхэлдээ унахгүй.
 */
async function loadPicker() {
  try {
    return await import('expo-document-picker')
  } catch {
    throw AppErrors.api(
      0,
      'ExpoDocumentPicker native модуль алга — апп-ыг дахин build хий',
      { message: messages.form.documentPickerMissing },
    )
  }
}

/** Нэг CSV файл. Цуцалбал `null`. */
export async function pickCsv(): Promise<PickedFile | null> {
  const DocumentPicker = await loadPicker()
  const result = await DocumentPicker.getDocumentAsync({
    type: CSV_TYPES,
    copyToCacheDirectory: true,
  })
  const asset = result.canceled ? undefined : result.assets[0]
  if (!asset) return null

  return {
    uri: asset.uri,
    name: asset.name,
    mimeType: asset.mimeType ?? 'text/csv',
  }
}
