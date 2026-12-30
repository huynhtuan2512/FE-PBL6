import { useEffect, useState } from 'react'
import { Button, Empty, Popconfirm, Progress, Tag, Typography } from 'antd'
import { Trash } from '@phosphor-icons/react'
import DataState from '../common/DataState'
import { useOrderDetails } from '../../hooks/useOrderDetails'
import { assetUrl, getErrorMessage } from '../../services/api'
import { cancelOrderDetail } from '../../services/orderService'
import { formatCallAge, formatWaitingTime, parseApiDate } from '../../utils/format'

const FILTERS = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'WAITING', label: 'Chờ robot giao' },
  { key: 'ON_ROBOT', label: 'Robot đang giao' },
  { key: 'DELIVERED', label: 'Đã giao' },
]

function safeQuantity(value) {
  const parsed = Number(value ?? 1)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1
}

function getDelivery(detail, robotTasks) {
  const quantity = safeQuantity(detail.quantity)
  const parsedServed = Number(detail.served_quantity)
  const servedQuantity = Math.max(
    detail.served_status ? quantity : 0,
    Number.isFinite(parsedServed)
      ? Math.min(quantity, Math.max(0, Math.trunc(parsedServed)))
      : 0,
  )
  const taskEntry = robotTasks.find(({ task }) => String(task.detail_id) === String(detail.detail_id))
  const taskStatus = taskEntry?.task.task_status
  const state = servedQuantity >= quantity || taskStatus === 'DELIVERED'
    ? 'DELIVERED'
    : taskStatus === 'DELIVERING'
      ? 'ON_ROBOT'
      : 'WAITING'

  return { quantity, servedQuantity, state, taskEntry, taskStatus }
}

function OrderItems({ order, dishById, robotTasks, filter, showOrderHeading, onChanged, onNotify }) {
  const [cancelingId, setCancelingId] = useState('')
  const { details, loading: detailsLoading, error: detailsError, retry } = useOrderDetails(order)
  const visibleDetails = details.filter((detail) => getDelivery(detail, robotTasks).state === filter || filter === 'ALL')

  const cancelDetail = async (detailId) => {
    setCancelingId(detailId)
    try {
      const updatedOrder = await cancelOrderDetail(detailId)
      onNotify(updatedOrder.order_status === 'CANCELLED'
        ? 'Đơn đã hủy vì tất cả món đã được hủy.'
        : 'Đã hủy món chưa giao.')
      await onChanged()
    } catch (requestError) {
      onNotify(getErrorMessage(requestError), 'danger')
    } finally {
      setCancelingId('')
    }
  }

  if (detailsLoading) return <DataState status="loading" message="Đang tải chi tiết món..." />
  if (detailsError) {
    return (
      <DataState
        status="error"
        message="Không thể tải chi tiết món của đơn này."
        error={detailsError}
        onRetry={retry}
      />
    )
  }
  if (!visibleDetails.length) return null

  return (
    <div className="kds-order-items">
      {showOrderHeading && (
        <div className="kds-order-subheading">
          <Typography.Text strong>Đợt gọi món</Typography.Text>
          {order.created_at && <Typography.Text type="secondary">Đợt gọi món {formatCallAge(order.created_at)}</Typography.Text>}
        </div>
      )}
      {visibleDetails.map((detail) => {
        const { quantity, servedQuantity, state, taskEntry, taskStatus } = getDelivery(detail, robotTasks)
        const dish = dishById[detail.dish_id]
        const image = assetUrl(dish?.image_url)
        const canCancel = !servedQuantity
          && !['DELIVERING', 'DELIVERED'].includes(taskStatus)
          && !['DELIVERING', 'COMPLETED', 'CANCELLED'].includes(order.order_status)
        const status = state === 'DELIVERED'
          ? { label: 'Đã giao', color: 'success' }
          : state === 'ON_ROBOT'
            ? { label: `Robot đang giao${taskEntry?.robot.robot_id ? ` · ${taskEntry.robot.robot_id}` : ''}`, color: 'gold' }
            : taskStatus === 'FAILED'
              ? { label: 'Robot gặp lỗi', color: 'error' }
              : servedQuantity > 0
                ? { label: `Đã giao ${servedQuantity}/${quantity}`, color: 'processing' }
                : { label: 'Chờ robot giao', color: 'blue' }

        return (
          <div className="kds-dish-row" key={`${order.order_id}-${detail.detail_id}`}>
            <div className="kds-dish-image">
              {image ? <img src={image} alt={dish?.dish_name ?? 'Món ăn'} /> : <span aria-hidden="true">🍽</span>}
            </div>
            <div className="kds-dish-info">
              <Typography.Text strong>{quantity} × {dish?.dish_name ?? `Món ${detail.dish_id}`}</Typography.Text>
              {order.created_at && (
                <Typography.Text type="secondary">{formatWaitingTime(order.created_at)}</Typography.Text>
              )}
              {detail.notes && <Typography.Text type="secondary">Ghi chú: {detail.notes}</Typography.Text>}
              {taskEntry && taskStatus === 'DELIVERING' && (
                <Typography.Text type="secondary">Đang di chuyển · Robot {taskEntry.robot.robot_id}</Typography.Text>
              )}
              {taskEntry && taskStatus === 'DELIVERED' && (
                <Typography.Text type="secondary">Đã giao bởi Robot {taskEntry.robot.robot_id}</Typography.Text>
              )}
            </div>
            <div className="kds-dish-actions">
              <Tag color={status.color}>{status.label}</Tag>
              {canCancel && (
                <Popconfirm
                  title="Hủy món này?"
                  description="Chỉ món chưa được robot giao mới có thể hủy."
                  okText="Hủy món"
                  cancelText="Không"
                  okButtonProps={{ danger: true }}
                  onConfirm={() => cancelDetail(detail.detail_id)}
                >
                  <Button
                    size="small"
                    danger
                    disabled={Boolean(cancelingId)}
                    loading={cancelingId === detail.detail_id}
                  >
                    Hủy món
                  </Button>
                </Popconfirm>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default function KitchenKDS({
  orders,
  dishes,
  onChanged,
  onRetry,
  onNotify,
  loading,
  error,
  robots,
  tables = [],
}) {
  const [activeFilter, setActiveFilter] = useState('ALL')
  const [, setClockTick] = useState(0)

  useEffect(() => {
    const timer = window.setInterval(() => {
      setClockTick((tick) => tick + 1)
    }, 30000)

    return () => window.clearInterval(timer)
  }, [])

  const dishById = Object.fromEntries((dishes ?? []).map((dish) => [dish.dish_id, dish]))
  const robotTasks = (robots ?? [])
    .flatMap((robot) => (robot.tasks ?? []).map((task) => ({ robot, task })))
  const tableById = Object.fromEntries(tables.map((table) => [String(table.table_id), table]))
  const activeOrders = (orders ?? [])
    .filter((order) => !['COMPLETED', 'CANCELLED'].includes(order.order_status))
    .sort((a, b) => parseApiDate(a.created_at) - parseApiDate(b.created_at))
  const groupsByTable = new Map()
  activeOrders.forEach((order) => {
    const tableId = String(order.table_id)
    if (!groupsByTable.has(tableId)) groupsByTable.set(tableId, [])
    groupsByTable.get(tableId).push(order)
  })

  const allItems = activeOrders.flatMap((order) => (order.order_details ?? []).map((detail) => ({
    order,
    ...getDelivery(detail, robotTasks),
  })))
  const counts = {
    ALL: allItems.length,
    WAITING: allItems.filter((item) => item.state === 'WAITING').length,
    ON_ROBOT: allItems.filter((item) => item.state === 'ON_ROBOT').length,
    DELIVERED: allItems.filter((item) => item.state === 'DELIVERED').length,
  }
  const waitingQuantity = allItems
    .filter((item) => item.state === 'WAITING')
    .reduce((sum, item) => sum + Math.max(0, item.quantity - item.servedQuantity), 0)
  const totalQuantity = allItems.reduce((sum, item) => sum + item.quantity, 0)
  const groups = [...groupsByTable.entries()]
    .map(([tableId, tableOrders]) => {
      const items = allItems.filter((item) => String(item.order.table_id) === tableId)
      const visibleItems = activeFilter === 'ALL'
        ? items
        : items.filter((item) => item.state === activeFilter)
      const quantity = items.reduce((sum, item) => sum + item.quantity, 0)
      const servedQuantity = items.reduce((sum, item) => sum + item.servedQuantity, 0)
      const table = tableById[tableId]
      const taskTable = items.find((item) => item.taskEntry?.task.table_number)?.taskEntry?.task.table_number
      return {
        tableId,
        tableOrders,
        visibleItems,
        quantity,
        servedQuantity,
        tableNumber: table?.table_number ?? taskTable ?? tableOrders[0]?.table_id,
      }
    })
    .filter((group) => activeFilter === 'ALL' || group.visibleItems.length > 0)
    .sort((a, b) => Number(a.tableNumber) - Number(b.tableNumber))
  if (loading && orders === null) {
    return <DataState status="loading" message="Đang tải trạng thái phục vụ..." />
  }
  if (error && orders === null) {
    return <DataState status="error" error={error} onRetry={onRetry} />
  }
  return (
    <div className="staff-kds-content">
      <div className="kds-board-summary">
        <div>
          <Typography.Text strong>
            Món đang phục vụ theo bàn ({groupsByTable.size} bàn · {totalQuantity} món)
          </Typography.Text>
          <Typography.Text type="secondary">Theo dõi tiến độ giao từng món theo bàn.</Typography.Text>
        </div>
        <Tag color="processing">{waitingQuantity} món chờ giao</Tag>
      </div>

      <div className="kds-filters" role="group" aria-label="Lọc trạng thái phục vụ món">
        {FILTERS.map((filter) => (
          <button
            className={`kds-filter${activeFilter === filter.key ? ' is-active' : ''}`}
            key={filter.key}
            type="button"
            aria-pressed={activeFilter === filter.key}
            onClick={() => setActiveFilter(filter.key)}
          >
            {filter.label} ({counts[filter.key]})
          </button>
        ))}
      </div>

      {groups.length === 0 ? (
        <Empty description="Không có món ở trạng thái này." />
      ) : (
        <div className="kds-list">
          {groups.map((group) => {
            const percent = group.quantity
              ? Math.round((group.servedQuantity / group.quantity) * 100)
              : 0
            const visibleOrderIds = new Set(group.visibleItems.map((item) => item.order.order_id))
            const visibleOrders = activeFilter === 'ALL'
              ? group.tableOrders
              : group.tableOrders.filter((order) => visibleOrderIds.has(order.order_id))
            return (
              <article className="kds-table-card" key={group.tableId}>
                <header className="kds-table-card-header">
                  <div className="kds-table-card-title">
                    <Typography.Text strong>
                      Bàn {String(group.tableNumber).padStart(2, '0')} · {group.quantity} món
                    </Typography.Text>
                    <Typography.Text type="secondary">
                      Đã giao {group.servedQuantity}/{group.quantity} ({percent}%)
                    </Typography.Text>
                  </div>
                  <Progress percent={percent} showInfo={false} size="small" />
                </header>
                <div className="kds-table-card-items">
                  {visibleOrders.map((order) => (
                    <OrderItems
                      key={order.order_id}
                      order={order}
                      dishById={dishById}
                      robotTasks={robotTasks}
                      filter={activeFilter}
                      showOrderHeading
                      onChanged={onChanged}
                      onNotify={onNotify}
                    />
                  ))}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
