import { useState } from 'react'
import { Button, Empty, Modal, Popconfirm, Tag, Typography } from 'antd'
import { assetUrl, getErrorMessage } from '../../services/api'
import { cancelOrderDetail } from '../../services/orderService'
import { formatClock, formatTimeAgo, formatVND } from '../../utils/format'

const statusLabels = {
  PENDING: { label: 'Chờ bếp', color: 'gold' },
  PREPARING: { label: 'Đang chuẩn bị', color: 'processing' },
  PROCESSING: { label: 'Robot đang xử lý', color: 'processing' },
  DELIVERING: { label: 'Chờ thanh toán', color: 'orange' },
}

export default function TableOrdersModal({
  table,
  orders,
  dishes,
  robots,
  onClose,
  onAddItems,
  onChanged,
  onNotify,
}) {
  const [cancelingId, setCancelingId] = useState('')
  const dishById = Object.fromEntries((dishes ?? []).map((dish) => [dish.dish_id, dish]))
  const robotTasks = (robots ?? []).flatMap((robot) =>
    (robot.tasks ?? []).map((task) => ({ robot, task })),
  )
  const activeOrders = orders.filter((order) => !['CANCELLED', 'COMPLETED'].includes(order.order_status))
  const details = activeOrders.flatMap((order) => order.order_details ?? [])
  const itemCount = details.reduce((sum, detail) => sum + safeQuantity(detail.quantity), 0)
  const totalAmount = activeOrders.reduce((sum, order) => sum + Number(order.total_amount ?? 0), 0)
  const cancelDetail = async (detailId) => {
    setCancelingId(detailId)
    try {
      const updatedOrder = await cancelOrderDetail(detailId)
      onNotify?.(updatedOrder.order_status === 'CANCELLED'
        ? 'Đơn đã hủy vì tất cả món đã được hủy.'
        : 'Đã hủy món chưa giao.')
      await onChanged?.()
    } catch (requestError) {
      onNotify?.(getErrorMessage(requestError), 'danger')
    } finally {
      setCancelingId('')
    }
  }

  return (
    <Modal
      className="staff-table-orders-modal"
      open
      title={`CHI TIẾT ĐƠN — BÀN ${String(table.table_number).padStart(2, '0')}`}
      onCancel={onClose}
      footer={null}
      destroyOnHidden
      width={640}
    >
      <div className="staff-table-orders-summary">
        <div>
          <Typography.Text strong>
            Bàn {String(table.table_number).padStart(2, '0')} · {tableStatusLabel(table.status)}
            {table.capacity ? ` · ${table.capacity} chỗ` : ''}
          </Typography.Text>
        </div>
        <div className="staff-table-orders-totals">
          <Typography.Text strong>Tổng cộng: {itemCount} món</Typography.Text>
          <Typography.Text strong>Tạm tính: {formatVND(totalAmount)}</Typography.Text>
        </div>
      </div>

      {activeOrders.length === 0 ? (
        <Empty description="Chưa có đơn đang hoạt động tại bàn này." />
      ) : (
        <div className="staff-table-orders-list">
          {activeOrders.map((order, index) => {
            const status = statusLabels[order.order_status] ?? {
              label: order.order_status ?? 'Chưa xác định',
              color: 'default',
            }
            return (
              <section className="staff-table-order-card" key={order.order_id}>
                <div className="staff-table-order-heading">
                  <div className="staff-table-order-title">
                    <Typography.Text strong>Đơn {index + 1}</Typography.Text>
                    {order.created_at && (
                      <Typography.Text type="secondary">
                        Tạo lúc {formatClock(order.created_at)} · {formatTimeAgo(order.created_at)}
                      </Typography.Text>
                    )}
                  </div>
                  <Tag color={status.color}>{status.label}</Tag>
                </div>
                <div className="staff-table-order-items">
                  {(order.order_details ?? []).map((detail) => {
                    const quantity = safeQuantity(detail.quantity)
                    const parsedServed = Number(detail.served_quantity)
                    const servedQuantity = Math.max(
                      detail.served_status ? quantity : 0,
                      Number.isFinite(parsedServed)
                        ? Math.min(quantity, Math.max(0, Math.trunc(parsedServed)))
                        : 0,
                    )
                    const delivery = servedQuantity >= quantity
                      ? { label: 'Đã giao', color: 'success' }
                      : servedQuantity > 0
                        ? { label: `Đã giao ${servedQuantity}/${quantity}`, color: 'processing' }
                        : { label: 'Chờ robot giao', color: 'blue' }
                    const taskEntry = robotTasks.find(({ task }) => task.detail_id === detail.detail_id)
                    const taskStatus = taskEntry?.task.task_status
                    const itemStatus = servedQuantity >= quantity
                      ? { label: 'Đã giao xong', color: 'success' }
                      : servedQuantity > 0
                        ? { label: `Đã giao ${servedQuantity}/${quantity}`, color: 'processing' }
                        : taskStatus === 'DELIVERING'
                          ? { label: 'Đang giao', color: 'gold' }
                          : taskStatus === 'DELIVERED'
                            ? { label: 'Robot đã giao · đang đồng bộ', color: 'processing' }
                            : taskStatus === 'WAITING_FOR_DISH'
                              ? { label: 'Chờ robot giao', color: 'blue' }
                              : delivery
                    const canCancel = !servedQuantity
                      && !['DELIVERING', 'DELIVERED'].includes(taskStatus)
                      && !['DELIVERING', 'COMPLETED', 'CANCELLED'].includes(order.order_status)
                    const dish = dishById[detail.dish_id]
                    const dishImage = assetUrl(dish?.image_url)
                    const unitPrice = Number(detail.price_at_time ?? dish?.price ?? 0)

                    return (
                      <div className="staff-table-order-item" key={detail.detail_id}>
                        <div className="staff-table-order-dish-image">
                          {dishImage
                            ? <img src={dishImage} alt={dish?.dish_name ?? 'Món ăn'} />
                            : <span aria-hidden="true">🍽</span>}
                        </div>
                        <div className="staff-table-order-dish-info">
                          <div className="staff-table-order-dish-heading">
                            <Typography.Text strong>{dish?.dish_name ?? 'Món ăn'}</Typography.Text>
                          </div>
                          <Typography.Text type="secondary">
                            SL: {quantity} · Đơn giá: {formatVND(unitPrice)}
                          </Typography.Text>
                          {detail.notes && (
                            <Typography.Text type="secondary">Ghi chú: {detail.notes}</Typography.Text>
                          )}
                          {taskEntry && taskStatus === 'DELIVERING' && (
                            <Typography.Text type="secondary">
                              Robot {taskEntry.robot.robot_id} đang giao
                            </Typography.Text>
                          )}
                          {taskEntry && taskStatus === 'DELIVERED' && (
                            <Typography.Text type="secondary">
                              Đã giao bởi robot {taskEntry.robot.robot_id}
                            </Typography.Text>
                          )}
                        </div>
                        <div className="staff-table-order-dish-actions">
                          <Tag color={itemStatus.color}>{itemStatus.label}</Tag>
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
                                loading={cancelingId === detail.detail_id}
                                disabled={Boolean(cancelingId)}
                              >
                                Hủy món
                              </Button>
                            </Popconfirm>
                          )}
                        </div>
                      </div>
                    )
                  })}
                  {(order.order_details ?? []).length === 0 && (
                    <Typography.Text type="secondary">Chưa có chi tiết món.</Typography.Text>
                  )}
                </div>
              </section>
            )
          })}
        </div>
      )}
      <div className="staff-table-orders-actions">
        <Button onClick={onClose}>Đóng</Button>
        <Button
          type="primary"
          onClick={() => onAddItems(table)}
        >
          Gọi thêm món
        </Button>
      </div>
    </Modal>
  )
}

function safeQuantity(value) {
  const parsed = Number(value ?? 1)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1
}

function tableStatusLabel(status) {
  return {
    EMPTY: 'Trống',
    OCCUPIED: 'Đang dùng',
    RESERVED: 'Đã đặt',
    CLEANING: 'Đang dọn',
  }[status] ?? status ?? 'Chưa xác định'
}











