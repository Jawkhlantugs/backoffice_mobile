import { useState } from 'react'

import type { LinkedRecord } from '@/hooks/use-linked-record'

import { AppText } from './app-text'
import { BackofficeBottomSheet } from './backoffice-bottom-sheet'
import { RecordDetailContent } from './record-detail-content'
import type { RecordView } from './record-view'
import { StateView } from './state-view'

/**
 * Push-аас ирсэн `?refId=` бичлэгийн дэлгэрэнгүй. Ачаалж байх ба алдааг ч
 * нэг хавтан дотор — хоёр Modal солигдвол iOS дээр хоёр дахь нь гарахгүй.
 */
export function LinkedRecordSheet<T>({
  linked,
  record,
}: {
  linked: LinkedRecord<T>
  record: (item: T) => RecordView
}) {
  const { refId, query } = linked
  const [closedRefId, setClosedRefId] = useState<string>()

  if (!refId) return null
  const view = query.data === undefined ? undefined : record(query.data)

  return (
    <BackofficeBottomSheet
      visible={refId !== closedRefId}
      onClose={() => setClosedRefId(refId)}
    >
      {view ? (
        <RecordDetailContent
          title={view.title}
          status={view.status}
          amount={view.amount}
          fields={[...(view.fields ?? []), ...(view.details ?? [])]}
          actions={view.actions}
        />
      ) : (
        <>
          <AppText variant="title" selectable>
            {refId}
          </AppText>
          <StateView
            loading={query.isPending}
            error={query.error}
            onRetry={() => query.refetch()}
            className="flex-none"
          >
            {null}
          </StateView>
        </>
      )}
    </BackofficeBottomSheet>
  )
}
