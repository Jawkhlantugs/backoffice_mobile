import { View } from 'react-native'

import { cn } from '@/lib/cn'

import { AmountText } from './amount-text'
import { AppText } from './app-text'
import { Avatar } from './avatar'
import { CopyButton } from './copy-button'
import type { TableCell, TableColumn } from './record-table'
import { StatusPill, TONE_TEXT } from './status-pill'

const EMPTY = '—'

/** Хүснэгтийн нэг нүд — текст, дүн (tabular) эсвэл статус pill. */
export function DataTableCell({
  cell,
  column,
}: {
  cell: TableCell | undefined
  column: Pick<TableColumn, 'width' | 'align'>
}) {
  return (
    <View
      style={{ width: column.width }}
      className={cn(
        'justify-center px-3',
        column.align === 'right' && 'items-end',
      )}
    >
      <CellContent cell={cell} />
    </View>
  )
}

function CellContent({ cell }: { cell: TableCell | undefined }) {
  if (!cell) {
    return <AppText variant="caption">{EMPTY}</AppText>
  }
  switch (cell.kind) {
    case 'status':
      return <StatusPill label={cell.label} tone={cell.tone} />
    case 'amount':
      return (
        <AmountText
          amount={cell.amount}
          variant="caption"
          numberOfLines={1}
          className={cell.tone ? TONE_TEXT[cell.tone] : 'text-foreground'}
        />
      )
    case 'text': {
      const text = (
        <AppText
          variant="caption"
          numberOfLines={1}
          className={cn(
            'text-foreground',
            (cell.copyable || cell.avatar) && 'shrink',
          )}
        >
          {cell.text}
        </AppText>
      )
      if (!cell.copyable && !cell.avatar) return text
      return (
        <View className="flex-row items-center gap-1">
          {cell.avatar ? (
            <Avatar
              source={cell.text}
              imageUrl={cell.avatar.imageUrl}
              size="sm"
              className="mr-1"
            />
          ) : null}
          {text}
          {cell.copyable ? <CopyButton value={cell.text} /> : null}
        </View>
      )
    }
  }
}
