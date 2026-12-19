export const formatVND = (amount) => `${new Intl.NumberFormat('vi-VN').format(amount ?? 0)}đ`

export const parseApiDate = (value) => {
  if (value instanceof Date) return new Date(value)
  if (typeof value !== 'string') return new Date(value)

  const normalized = /(?:Z|[+-]\d{2}:\d{2})$/i.test(value) ? value : `${value}Z`
  return new Date(normalized)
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
