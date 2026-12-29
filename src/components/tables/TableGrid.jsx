import { useState } from 'react'
import { Armchair, Plus, Timer } from '@phosphor-icons/react'
import { Empty, Tag, Typography } from 'antd'
import { formatVND, parseApiDate } from '../../utils/format'

const states = {
  EMPTY: { label: 'Trống', color: 'success' },
  OCCUPIED: { label: 'Đang dùng', color: 'processing' },
  RESERVED: { label: 'Đã đặt', color: 'warning' },
  CLEANING: { label: 'Đang dọn', color: 'default' },
}

const filters = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'EMPTY', label: 'Trống' },
  { key: 'OCCUPIED', label: 'Đang dùng' },
]

export default function TableGrid({
  tables,
  orders = [],
  onSelectTable,
  onViewTable,
  onSelectPaymentOrder,
}) {
  const [activeFilter, setActiveFilter] = useState('ALL')
  if (!tables.length) return <Empty description="Chưa có bàn trong hệ thống." />

  const visibleTables = activeFilter === 'ALL'
    ? tables
    : tables.filter((table) => table.status === activeFilter)

  return (
    <div className="staff-table-overview">
      <div className="staff-table-filters" role="group" aria-label="Lọc trạng thái bàn">
        {filters.map((filter) => {
          const count = filter.key === 'ALL'
            ? tables.length
            : tables.filter((table) => table.status === filter.key).length
          return (
            <button
              className={`staff-table-filter${activeFilter === filter.key ? ' is-active' : ''}`}
              key={filter.key}
              type="button"
              aria-pressed={activeFilter === filter.key}
              onClick={() => setActiveFilter(filter.key)}
            >
              {filter.label} ({count})
            </button>
          )
        })}
      </div>
      <div className="staff-table-grid">
        {visibleTables.map((table) => {
          const tableOrders = orders.filter((order) =>
            String(order.table_id) === String(table.table_id)
            && !['COMPLETED', 'CANCELLED'].includes(order.order_status),
          )
          const details = tableOrders.flatMap((order) => order.order_details ?? [])
          const itemCount = details.reduce((sum, detail) => sum + Number(detail.quantity ?? 0), 0)
          const totalAmount = tableOrders.reduce((sum, order) => sum + Number(order.total_amount ?? 0), 0)
          const paymentPending = tableOrders.some((order) => order.order_status === 'DELIVERING')
          const paymentOrder = tableOrders.find((order) => order.order_status === 'DELIVERING')
          const earliestOrder = tableOrders
            .filter((order) => order.created_at)
            .sort((a, b) => parseApiDate(a.created_at) - parseApiDate(b.created_at))[0]
          const state = paymentPending
            ? { label: 'Chờ thanh toán', color: 'orange' }
            : states[table.status] ?? { label: table.status, color: 'default' }
          const actionable = ['EMPTY', 'OCCUPIED'].includes(table.status)
          const actionLabel = paymentPending
            ? 'Thanh toán'
            : table.status === 'EMPTY' ? 'Đặt món' : 'Xem đơn / Gọi món'
          const className = [
            'staff-table-item',
            actionable && 'staff-table-button',
            `is-${String(table.status ?? 'unknown').toLowerCase()}`,
            paymentPending && 'is-payment-pending',
          ].filter(Boolean).join(' ')
          const content = (
            <>
              <div className="staff-table-card-heading">
                <Armchair size={21} aria-hidden="true" />
                <Typography.Text strong>Bàn {String(table.table_number).padStart(2, '0')}</Typography.Text>
                {earliestOrder && (
                  <span className="staff-table-duration">
                    <Timer size={14} aria-hidden="true" />
                    {formatElapsed(earliestOrder.created_at)}
                  </span>
                )}
              </div>
              <Tag color={state.color}>{state.label}</Tag>
              <Typography.Text className="staff-table-summary" type="secondary">
                {table.capacity ?? 4} chỗ
                {itemCount > 0 && ` · ${itemCount} món`}
                {tableOrders.length > 0 && ` · ${formatVND(totalAmount)}`}
              </Typography.Text>
              {actionable && (
                <span className="staff-table-action">
                  {table.status === 'EMPTY' && !paymentPending && <Plus size={15} aria-hidden="true" />}
                  {actionLabel}
                </span>
              )}
            </>
          )

          return actionable
            ? (
              <button
                className={className}
                key={table.table_id}
                type="button"
                aria-label={`${actionLabel} cho bàn ${String(table.table_number).padStart(2, '0')}`}
                onClick={() => paymentPending && paymentOrder
                  ? onSelectPaymentOrder?.(paymentOrder.order_id)
                  : table.status === 'OCCUPIED'
                    ? onViewTable?.(table)
                    : onSelectTable(table)}
              >
                {content}
              </button>
            )
            : (
              <article className={className} key={table.table_id}>
                {content}
              </article>
            )
        })}
      </div>
    </div>
  )
}

function formatElapsed(createdAt) {
  const timestamp = parseApiDate(createdAt).getTime()
  const minutes = Number.isFinite(timestamp)
    ? Math.max(0, Math.floor((Date.now() - timestamp) / 60000))
    : 0
  if (minutes < 60) return `${minutes} phút`
  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60
  return remainingMinutes ? `${hours} giờ ${remainingMinutes} phút` : `${hours} giờ`
}
