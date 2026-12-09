import { BackofficeBottomSheet } from './backoffice-bottom-sheet'
import {
  RecordDetailContent,
  type RecordDetailContentProps,
} from './record-detail-content'

/** Бичлэгийн бүх талбар доороос гарах хавтанд — вэбийн 20 баганат мөрийн mobile хувилбар. */
export function RecordDetailSheet({
  visible,
  onClose,
  ...content
}: RecordDetailContentProps & {
  visible: boolean
  onClose: () => void
}) {
  return (
    <BackofficeBottomSheet visible={visible} onClose={onClose}>
      <RecordDetailContent {...content} />
    </BackofficeBottomSheet>
  )
}
