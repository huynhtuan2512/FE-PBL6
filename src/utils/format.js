export const formatVND = (amount) => `${new Intl.NumberFormat('vi-VN').format(amount ?? 0)}đ`

export const parseApiDate = (value) => {
  if (value instanceof Date) return new Date(value)
  if (typeof value !== 'string') return new Date(value)

  const trimmed = value.trim()
  if (!trimmed) return new Date(NaN)

  // Backend trả datetime MySQL không có hậu tố timezone.
  // Không thêm Z (UTC), để trình duyệt hiểu theo giờ địa phương.
  const hasTimezone = /(?:Z|[+-]\d{2}:\d{2})$/i.test(trimmed)
  if (hasTimezone) return new Date(trimmed)

  // Hỗ trợ cả định dạng ISO và định dạng SQL "YYYY-MM-DD HH:mm:ss".
  return new Date(trimmed.includes('T') ? trimmed : trimmed.replace(' ', 'T'))
}

export const formatClock = (iso) => {
  const date = iso ? parseApiDate(iso) : new Date()
  return Number.isNaN(date.getTime()) ? '--:--:--' : date.toLocaleTimeString('vi-VN', { hour12: false })
}

export const minutesSince = (iso) => {
  const diff = Date.now() - parseApiDate(iso).getTime()
  return Number.isFinite(diff) ? Math.max(0, Math.floor(diff / 60000)) : 0
}

export const formatTimeAgo = (iso) => {
  const minutes = minutesSince(iso)
  if (minutes < 60) return `${minutes} phút trước`
  if (minutes < 1440) {
    const hours = Math.floor(minutes / 60)
    const remainingMinutes = minutes % 60
    return remainingMinutes
      ? `${hours} giờ ${remainingMinutes} phút trước`
      : `${hours} giờ trước`
  }

  const days = Math.floor(minutes / 1440)
  return `${days} ngày trước`
}

export const formatWaitingTime = (iso) => {
  if (!iso) return 'Chưa rõ thời gian chờ'

  const date = parseApiDate(iso)
  if (Number.isNaN(date.getTime())) return 'Chưa rõ thời gian chờ'

  const minutes = minutesSince(iso)
  if (minutes < 1) return 'Chờ 0 phút'
  if (minutes < 60) return `Chờ ${minutes} phút`

  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60
  return remainingMinutes
    ? `Chờ ${hours} giờ ${remainingMinutes} phút`
    : `Chờ ${hours} giờ`
}

export const formatCallAge = (iso) => {
  if (!iso) return 'chưa rõ thời gian'

  const date = parseApiDate(iso)
  if (Number.isNaN(date.getTime())) return 'chưa rõ thời gian'

  const minutes = minutesSince(iso)
  if (minutes < 1) return 'cách đây 0 phút'
  if (minutes < 60) return `cách đây ${minutes} phút`

  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60
  return remainingMinutes
    ? `cách đây ${hours} giờ ${remainingMinutes} phút`
    : `cách đây ${hours} giờ`
}