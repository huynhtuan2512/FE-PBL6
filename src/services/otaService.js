import { api, unwrap } from './api'

const BASE = '/admin/ota'

export const getOtaRobots = () => api.get(`${BASE}/robots`).then(unwrap)
export const getTrainingJobs = (limit = 20) => api.get(`${BASE}/training-jobs`, { params: { limit } }).then(unwrap)
export const getTrainingJob = (jobId) => api.get(`${BASE}/training-jobs/${encodeURIComponent(jobId)}`).then(unwrap)

export const uploadTrainingImages = ({ dishLabel, dishId, files }, onProgress) => {
  const form = new FormData()
  form.append('dish_label', dishLabel)
  if (dishId !== undefined && dishId !== null) form.append('dish_id', String(dishId))
  files.forEach((file) => form.append('files', file))
  return api.post(`${BASE}/training-jobs`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 120000,
    onUploadProgress: (event) => {
      if (onProgress && event.total) onProgress(Math.round((event.loaded / event.total) * 100))
    },
  }).then(unwrap)
}

export const startTraining = (jobId) =>
  api.post(`${BASE}/training-jobs/${encodeURIComponent(jobId)}/train`).then(unwrap)

export const deployModel = (jobId, robotId) =>
  api.post(`${BASE}/training-jobs/${encodeURIComponent(jobId)}/deploy`, { robot_id: robotId }).then(unwrap)
