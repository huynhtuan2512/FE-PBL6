import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Alert, Button, Card, Col, Descriptions, Empty, Image, Input, Popconfirm, Progress, Row,
  Select, Space, Statistic, Steps, Table, Tag, Typography, Upload,
} from 'antd'
import { CloudArrowUp, Cpu, RocketLaunch, UploadSimple } from '@phosphor-icons/react'
import SectionHeader from '../common/SectionHeader'
import { useApi } from '../../hooks/useApi'
import { assetUrl, getErrorMessage } from '../../services/api'
import { getAdminDishes } from '../../services/dishService'
import {
  deployModel, getOtaRobots, getTrainingJob, getTrainingJobs, startTraining, uploadTrainingImages,
} from '../../services/otaService'
import { parseApiDate } from '../../utils/format'

const MIN_IMAGES = 5
const MAX_IMAGES = 200
const ACTIVE_DEPLOY = ['PENDING', 'WAITING_IDLE', 'DOWNLOADING', 'INSTALLING']

const JOB_STATUS = {
  UPLOADED: { color: 'default', label: 'Đã upload ảnh' },
  TRAINING: { color: 'processing', label: 'Đang train' },
  TRAINED: { color: 'success', label: 'Đã train xong' },
  FAILED: { color: 'error', label: 'Train lỗi' },
}

const DEPLOY_STATUS = {
  PENDING: { color: 'default', label: 'Chờ robot nhận lệnh' },
  WAITING_IDLE: { color: 'warning', label: 'Chờ robot rảnh' },
  DOWNLOADING: { color: 'processing', label: 'Đang tải model' },
  INSTALLING: { color: 'processing', label: 'Đang thay model' },
  DONE: { color: 'success', label: 'Đã cập nhật' },
  FAILED: { color: 'error', label: 'OTA lỗi' },
  CANCELLED: { color: 'default', label: 'Đã huỷ' },
}

const DEPLOY_STEPS = ['PENDING', 'DOWNLOADING', 'INSTALLING', 'DONE']

const pct = (value) => (value === null || value === undefined ? '—' : `${(value * 100).toFixed(1)}%`)
const formatBytes = (bytes) => {
  if (!bytes) return '—'
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}
const formatDateTime = (value) => {
  if (!value) return '—'
  const date = parseApiDate(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('vi-VN', { hour12: false })
}

export default function OtaAdmin({ onNotify }) {
  const jobsState = useApi(() => getTrainingJobs(20))
  const robotsState = useApi(getOtaRobots, { interval: 5000 })
  const dishesState = useApi(getAdminDishes)

  const [selectedJobId, setSelectedJobId] = useState(null)
  const [job, setJob] = useState(null)
  const [jobError, setJobError] = useState('')

  // Mặc định chọn job mới nhất
  useEffect(() => {
    if (!selectedJobId && jobsState.data?.length) setSelectedJobId(jobsState.data[0].job_id)
  }, [jobsState.data, selectedJobId])

  const selectedRef = useRef(selectedJobId)
  selectedRef.current = selectedJobId

  const loadJob = useCallback(async (jobId) => {
    if (!jobId) return
    try {
      const data = await getTrainingJob(jobId)
      if (selectedRef.current !== jobId) return   // đã chọn job khác trong lúc chờ
      setJob(data)
      setJobError('')
    } catch (error) {
      if (selectedRef.current === jobId) setJobError(getErrorMessage(error))
    }
  }, [])

  useEffect(() => {
    setJob(null)
    loadJob(selectedJobId)
  }, [selectedJobId, loadJob])

  const deployActive = ACTIVE_DEPLOY.includes(job?.latest_deployment?.status)
  const polling = job?.status === 'TRAINING' || deployActive
  const reloadJobs = jobsState.reload
  const reloadRobots = robotsState.reload
  const prevStatusRef = useRef(null)

  useEffect(() => {
    if (!polling || !selectedJobId) return undefined
    const timer = window.setInterval(() => loadJob(selectedJobId), 1500)
    return () => window.clearInterval(timer)
  }, [polling, selectedJobId, loadJob])

  // Báo khi train xong / OTA xong và làm mới danh sách
  useEffect(() => {
    if (!job) return
    const key = `${job.job_id}:${job.status}:${job.latest_deployment?.deployment_id ?? ''}:${job.latest_deployment?.status ?? ''}`
    const prev = prevStatusRef.current
    prevStatusRef.current = key
    if (!prev || !prev.startsWith(`${job.job_id}:`) || prev === key) return
    if (prev.includes(':TRAINING:') && job.status === 'TRAINED') {
      onNotify?.(`Đã train xong model ${job.model_version} cho món "${job.dish_label}".`)
    }
    const deployStatus = job.latest_deployment?.status
    if (deployStatus === 'DONE') onNotify?.(`Robot ${job.latest_deployment.robot_id} đã thay sang model ${job.latest_deployment.version}.`)
    if (deployStatus === 'FAILED') onNotify?.(`OTA xuống robot ${job.latest_deployment.robot_id} thất bại.`)
    reloadJobs({ silent: true })
    reloadRobots({ silent: true })
  }, [job, onNotify, reloadJobs, reloadRobots])

  return (
    <section className="admin-section ota-admin">
      <SectionHeader
        eyebrow="Model nhận diện món"
        title="Cập nhật model (OTA)"
        className="admin-section-header"
      />
      <Alert
        className="ota-intro"
        type="info"
        showIcon
        title="Train đang ở chế độ giả lập"
        description="Server mô phỏng quá trình train và đóng gói lại model đang chạy trên robot. Robot chỉ tải và thay model khi đang rảnh ở bếp, không ảnh hưởng chuyến giao đang chạy."
      />

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={9}>
          <UploadCard
            dishes={dishesState.data ?? []}
            onUploaded={(created) => {
              onNotify?.(`Đã upload ${created.image_count} ảnh món "${created.dish_label}".`)
              setSelectedJobId(created.job_id)
              setJob(created)
              reloadJobs({ silent: true })
            }}
          />
        </Col>
        <Col xs={24} xl={15}>
          {jobError && <Alert type="error" showIcon title={jobError} className="ota-block" />}
          {!selectedJobId && !jobsState.loading && (
            <Card className="ota-card"><Empty description="Chưa có lần train nào. Hãy upload ảnh món mới để bắt đầu." /></Card>
          )}
          {job && (
            <JobCard
              job={job}
              robots={robotsState.data ?? []}
              onChanged={(next) => {
                if (next) setJob(next)
                else loadJob(job.job_id)
                reloadJobs({ silent: true })
                reloadRobots({ silent: true })
              }}
              onNotify={onNotify}
            />
          )}
        </Col>
      </Row>

      <RobotModels robots={robotsState.data} />

      <Card className="ota-card" title="Lịch sử train & OTA" size="small">
        <Table
          className="admin-data-table admin-ota-history-table"
          rowKey="job_id"
          size="small"
          loading={jobsState.loading && !jobsState.data}
          dataSource={jobsState.data ?? []}
          pagination={{ pageSize: 5, showSizeChanger: false }}
          scroll={{ x: 760 }}
          rowClassName={(row) => (row.job_id === selectedJobId ? 'ota-row-selected' : '')}
          onRow={(row) => ({ onClick: () => setSelectedJobId(row.job_id) })}
          locale={{ emptyText: 'Chưa có lần train nào.' }}
          columns={[
            { title: 'Thời gian', dataIndex: 'created_at', render: formatDateTime },
            { title: 'Món', dataIndex: 'dish_label' },
            { title: 'Số ảnh', dataIndex: 'image_count', align: 'right' },
            { title: 'Trạng thái', dataIndex: 'status', render: (s) => <StatusTag map={JOB_STATUS} value={s} /> },
            { title: 'Phiên bản', dataIndex: 'model_version', render: (v) => v ?? '—' },
            { title: 'Độ chính xác', key: 'acc', align: 'right', render: (_, row) => (row.status === 'TRAINED' ? pct(row.metrics?.accuracy) : '—') },
            {
              title: 'OTA',
              key: 'ota',
              render: (_, row) => (row.latest_deployment
                ? <Space size={4}><StatusTag map={DEPLOY_STATUS} value={row.latest_deployment.status} /><span>{row.latest_deployment.robot_id}</span></Space>
                : '—'),
            },
          ]}
        />
      </Card>
    </section>
  )
}

function StatusTag({ map, value }) {
  const meta = map[value] ?? { color: 'default', label: value }
  return <Tag color={meta.color}>{meta.label}</Tag>
}

function UploadCard({ dishes, onUploaded }) {
  const [dishLabel, setDishLabel] = useState('')
  const [dishId, setDishId] = useState()
  const [fileList, setFileList] = useState([])
  const [uploading, setUploading] = useState(false)
  const [percent, setPercent] = useState(0)
  const [error, setError] = useState('')

  const dishOptions = useMemo(
    () => dishes.map((dish) => ({ value: dish.dish_id, label: `${dish.dish_name} (#${dish.dish_id})`, name: dish.dish_name })),
    [dishes],
  )

  const count = fileList.length
  const canUpload = dishLabel.trim() && count >= MIN_IMAGES && count <= MAX_IMAGES && !uploading

  const submit = async () => {
    setUploading(true)
    setError('')
    setPercent(0)
    try {
      const created = await uploadTrainingImages(
        { dishLabel: dishLabel.trim(), dishId, files: fileList.map((f) => f.originFileObj ?? f) },
        setPercent,
      )
      setFileList([])
      setDishLabel('')
      setDishId(undefined)
      onUploaded(created)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setUploading(false)
    }
  }

  return (
    <Card
      className="ota-card"
      title={<span className="admin-tab-label"><UploadSimple size={16} />1. Upload ảnh món mới</span>}
      size="small"
    >
      <Space direction="vertical" size="middle" className="ota-full">
        <div>
          <Typography.Text strong>Tên món (nhãn train)</Typography.Text>
          <Input
            placeholder="VD: Pho bo"
            maxLength={100}
            value={dishLabel}
            onChange={(e) => setDishLabel(e.target.value)}
          />
        </div>
        <div>
          <Typography.Text strong>Gắn với món trong thực đơn (tuỳ chọn)</Typography.Text>
          <Select
            className="ota-full"
            allowClear
            showSearch
            optionFilterProp="label"
            placeholder="Chọn món"
            options={dishOptions}
            value={dishId}
            onChange={(value, option) => {
              setDishId(value)
              if (option && !dishLabel.trim()) setDishLabel(option.name)
            }}
          />
        </div>
        <Upload.Dragger
          multiple
          accept="image/jpeg,image/png,image/webp,image/bmp"
          listType="picture-card"
          fileList={fileList}
          beforeUpload={() => false}
          onChange={({ fileList: next }) => setFileList(next.slice(0, MAX_IMAGES))}
          className="ota-dragger"
        >
          <p className="ota-dragger-icon"><CloudArrowUp size={32} /></p>
          <p>Kéo thả hoặc bấm để chọn ảnh</p>
          <Typography.Text type="secondary">Ít nhất {MIN_IMAGES} ảnh, tối đa {MAX_IMAGES} ảnh JPG/PNG/WEBP, mỗi ảnh ≤ 10 MB</Typography.Text>
        </Upload.Dragger>
        <Typography.Text type={count && count < MIN_IMAGES ? 'warning' : 'secondary'}>
          Đã chọn {count} ảnh{count && count < MIN_IMAGES ? ` (cần thêm ${MIN_IMAGES - count})` : ''}
        </Typography.Text>
        {uploading && <Progress percent={percent} size="small" />}
        {error && <Alert type="error" showIcon title={error} />}
        <Button type="primary" icon={<UploadSimple size={16} />} block disabled={!canUpload} loading={uploading} onClick={submit}>
          Upload ảnh
        </Button>
      </Space>
    </Card>
  )
}

function JobCard({ job, robots, onChanged, onNotify }) {
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [robotId, setRobotId] = useState()
  const deployment = job.latest_deployment

  useEffect(() => {
    if (!robotId && robots.length) setRobotId(robots[0].robot_id)
  }, [robots, robotId])

  const run = async (kind, action) => {
    setBusy(kind)
    setError('')
    try {
      await action()
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy('')
    }
  }

  const train = () => run('train', async () => {
    const next = await startTraining(job.job_id)
    onNotify?.(`Bắt đầu train món "${job.dish_label}".`)
    onChanged(next)
  })

  const deploy = () => run('deploy', async () => {
    const created = await deployModel(job.job_id, robotId)
    onNotify?.(`Đã gửi lệnh OTA ${created.version} xuống robot ${created.robot_id}.`)
    onChanged(null)
  })

  const stepIndex = job.status === 'UPLOADED' || job.status === 'FAILED'
    ? 1
    : job.status === 'TRAINING'
      ? 1
      : deployment?.status === 'DONE' ? 4 : deployment ? 3 : 2

  return (
    <Card
      className="ota-card"
      size="small"
      title={(
        <Space wrap>
          <span>{job.dish_label}</span>
          <StatusTag map={JOB_STATUS} value={job.status} />
          <Typography.Text type="secondary" className="ota-mono">{job.job_id}</Typography.Text>
        </Space>
      )}
    >
      <Steps
        size="small"
        className="ota-block"
        current={stepIndex}
        status={job.status === 'FAILED' || deployment?.status === 'FAILED' ? 'error' : undefined}
        items={[
          { title: 'Upload ảnh', description: `${job.image_count} ảnh` },
          { title: 'Train', description: job.status === 'TRAINING' ? `${job.progress}%` : undefined },
          { title: 'Báo cáo' },
          { title: 'OTA xuống robot' },
        ]}
      />

      <Image.PreviewGroup>
        <div className="ota-thumbs">
          {job.images.slice(0, 12).map((src) => (
            <Image key={src} src={assetUrl(src)} width={56} height={56} className="ota-thumb" fallback="data:image/gif;base64,R0lGODlhAQABAAAAACw=" />
          ))}
          {job.images.length > 12 && <span className="ota-thumb-more">+{job.images.length - 12}</span>}
        </div>
      </Image.PreviewGroup>

      {error && <Alert type="error" showIcon title={error} className="ota-block" />}
      {job.error_message && <Alert type="error" showIcon title={job.error_message} className="ota-block" />}

      {(job.status === 'UPLOADED' || job.status === 'FAILED') && (
        <Button type="primary" icon={<Cpu size={16} />} loading={busy === 'train'} onClick={train}>
          {job.status === 'FAILED' ? 'Train lại' : 'Train'}
        </Button>
      )}

      {job.status === 'TRAINING' && (
        <div className="ota-block">
          <Typography.Text>
            Đang train epoch {Math.min(job.current_epoch + 1, job.epochs)}/{job.epochs}
            {job.eta_seconds !== null && job.eta_seconds !== undefined ? ` · còn khoảng ${job.eta_seconds}s` : ''}
          </Typography.Text>
          <Progress percent={job.progress} status="active" />
          {job.metrics?.history?.length > 0 && <TrainingCharts history={job.metrics.history} epochs={job.epochs} />}
        </div>
      )}

      {job.status === 'TRAINED' && job.metrics && (
        <>
          <TrainingReport job={job} />
          <Card
            size="small"
            className="ota-deploy"
            title={<span className="admin-tab-label"><RocketLaunch size={16} />OTA xuống robot</span>}
          >
            <Space wrap className="ota-block">
              <Select
                className="ota-robot-select"
                placeholder="Chọn robot"
                value={robotId}
                onChange={setRobotId}
                options={robots.map((robot) => ({
                  value: robot.robot_id,
                  label: `${robot.robot_id} · ${robot.online ? 'online' : 'offline'} · model ${robot.current_version ?? 'gốc'}`,
                }))}
              />
              <Popconfirm
                title="Xác thực OTA"
                description={`Gửi model ${job.model_version} xuống robot ${robotId}? Robot sẽ thay model khi rảnh.`}
                okText="Xác thực"
                cancelText="Huỷ"
                onConfirm={deploy}
                disabled={!robotId}
              >
                <Button type="primary" icon={<RocketLaunch size={16} />} loading={busy === 'deploy'} disabled={!robotId}>
                  Xác thực OTA
                </Button>
              </Popconfirm>
            </Space>
            {deployment && <DeploymentStatus deployment={deployment} />}
          </Card>
        </>
      )}
    </Card>
  )
}

function TrainingReport({ job }) {
  const m = job.metrics
  return (
    <div className="ota-block">
      <Row gutter={[12, 12]} className="ota-block">
        <Col xs={12} md={6}><Card size="small"><Statistic title="Độ chính xác" value={m.accuracy * 100} precision={1} suffix="%" /></Card></Col>
        <Col xs={12} md={6}><Card size="small"><Statistic title="Precision" value={m.precision * 100} precision={1} suffix="%" /></Card></Col>
        <Col xs={12} md={6}><Card size="small"><Statistic title="Recall" value={m.recall * 100} precision={1} suffix="%" /></Card></Col>
        <Col xs={12} md={6}><Card size="small"><Statistic title="F1-score" value={m.f1_score * 100} precision={1} suffix="%" /></Card></Col>
      </Row>
      <Descriptions size="small" bordered column={{ xs: 1, md: 2 }} className="ota-block">
        <Descriptions.Item label="Phiên bản model"><span className="ota-mono">{job.model_version}</span></Descriptions.Item>
        <Descriptions.Item label="Kích thước">{formatBytes(job.model_size_bytes)}</Descriptions.Item>
        <Descriptions.Item label="Kiến trúc">{m.base_model}</Descriptions.Item>
        <Descriptions.Item label="Số lớp">{m.num_classes ?? '—'}</Descriptions.Item>
        <Descriptions.Item label="Ảnh train / kiểm tra">{m.train_images} / {m.val_images}</Descriptions.Item>
        <Descriptions.Item label="Val loss">{m.val_loss}</Descriptions.Item>
        <Descriptions.Item label={`Lớp mới "${m.new_class?.label}"`}>
          P {pct(m.new_class?.precision)} · R {pct(m.new_class?.recall)} · F1 {pct(m.new_class?.f1_score)}
        </Descriptions.Item>
        <Descriptions.Item label="Suy luận trên Pi">~{m.inference_ms_on_pi} ms/ảnh</Descriptions.Item>
        <Descriptions.Item label="Hoàn tất">{formatDateTime(job.train_finished_at)}</Descriptions.Item>
        <Descriptions.Item label="SHA-256"><span className="ota-mono ota-hash">{job.model_sha256 ?? '—'}</span></Descriptions.Item>
      </Descriptions>
      <TrainingCharts history={m.history} epochs={job.epochs} />
    </div>
  )
}

function DeploymentStatus({ deployment }) {
  const status = deployment.status
  const index = status === 'WAITING_IDLE' ? 0 : Math.max(DEPLOY_STEPS.indexOf(status), 0)
  const failed = status === 'FAILED'
  return (
    <div>
      <Steps
        size="small"
        current={status === 'DONE' ? 4 : index}
        status={failed ? 'error' : status === 'CANCELLED' ? 'wait' : undefined}
        items={[
          { title: status === 'WAITING_IDLE' ? 'Chờ robot rảnh' : 'Đã gửi lệnh' },
          { title: 'Pi đang tải' },
          { title: 'Thay model' },
          { title: 'Hoàn tất' },
        ]}
      />
      <div className="ota-deploy-meta">
        <StatusTag map={DEPLOY_STATUS} value={status} />
        <Typography.Text type="secondary">
          {deployment.robot_id} · {deployment.version} · cập nhật {formatDateTime(deployment.updated_at)}
        </Typography.Text>
      </div>
      {deployment.message && (
        <Typography.Paragraph type={failed ? 'danger' : 'secondary'} className="ota-deploy-message">
          {deployment.message}
        </Typography.Paragraph>
      )}
    </div>
  )
}

function RobotModels({ robots }) {
  if (!robots?.length) return null
  return (
    <Card className="ota-card" size="small" title="Model trên robot">
      <Space wrap size="middle">
        {robots.map((robot) => (
          <Card key={robot.robot_id} size="small" className="ota-robot-card">
            <Space direction="vertical" size={2}>
              <Space>
                <Typography.Text strong>{robot.robot_id}</Typography.Text>
                <Tag color={robot.online ? 'success' : 'default'}>{robot.online ? 'Online' : 'Offline'}</Tag>
              </Space>
              <Typography.Text>Model: <span className="ota-mono">{robot.current_version ?? 'bản gốc'}</span></Typography.Text>
              {robot.installed_at && <Typography.Text type="secondary">Cài lúc {formatDateTime(robot.installed_at)}</Typography.Text>}
              {robot.active_deployment && (
                <Space size={4}>
                  <StatusTag map={DEPLOY_STATUS} value={robot.active_deployment.status} />
                  <Typography.Text type="secondary">{robot.active_deployment.version}</Typography.Text>
                </Space>
              )}
            </Space>
          </Card>
        ))}
      </Space>
    </Card>
  )
}

// ---------------------------------------------------------------- Biểu đồ quá trình train
const SERIES_TRAIN = { color: '#257de0', label: 'Train' }
const SERIES_VAL = { color: '#f47230', label: 'Kiểm tra (val)' }

function TrainingCharts({ history, epochs }) {
  const [showTable, setShowTable] = useState(false)
  return (
    <div className="ota-charts">
      <div className="ota-chart-legend">
        <span><i style={{ background: SERIES_TRAIN.color }} />{SERIES_TRAIN.label}</span>
        <span><i style={{ background: SERIES_VAL.color }} />{SERIES_VAL.label}</span>
        <Typography.Text type="secondary" className="ota-chart-note">Số liệu mô phỏng</Typography.Text>
        <Button size="small" type="link" onClick={() => setShowTable((v) => !v)}>
          {showTable ? 'Xem biểu đồ' : 'Xem dạng bảng'}
        </Button>
      </div>
      {showTable ? (
        <Table
          size="small"
          rowKey="epoch"
          pagination={false}
          dataSource={history}
          scroll={{ x: 480 }}
          columns={[
            { title: 'Epoch', dataIndex: 'epoch' },
            { title: 'Train acc', dataIndex: 'train_accuracy', render: pct },
            { title: 'Val acc', dataIndex: 'val_accuracy', render: pct },
            { title: 'Train loss', dataIndex: 'train_loss' },
            { title: 'Val loss', dataIndex: 'val_loss' },
          ]}
        />
      ) : (
        <Row gutter={[12, 12]}>
          <Col xs={24} md={12}>
            <LineChart
              title="Độ chính xác theo epoch"
              history={history}
              epochs={epochs}
              keys={['train_accuracy', 'val_accuracy']}
              domain={[0, 1]}
              format={(v) => `${(v * 100).toFixed(1)}%`}
              ticks={[0, 0.25, 0.5, 0.75, 1]}
              tickFormat={(v) => `${v * 100}%`}
            />
          </Col>
          <Col xs={24} md={12}>
            <LineChart
              title="Loss theo epoch"
              history={history}
              epochs={epochs}
              keys={['train_loss', 'val_loss']}
              domain={[0, Math.max(2, ...history.map((h) => h.val_loss))]}
              format={(v) => v.toFixed(3)}
              ticks={[0, 0.5, 1, 1.5, 2]}
              tickFormat={(v) => v.toFixed(1)}
            />
          </Col>
        </Row>
      )}
    </div>
  )
}

function LineChart({ title, history, epochs, keys, domain, format, ticks, tickFormat }) {
  const [hover, setHover] = useState(null)
  const W = 360
  const H = 180
  const pad = { l: 40, r: 14, t: 10, b: 26 }
  const iw = W - pad.l - pad.r
  const ih = H - pad.t - pad.b
  const x = (epoch) => pad.l + ((epoch - 1) / Math.max(epochs - 1, 1)) * iw
  const y = (v) => pad.t + ih - ((v - domain[0]) / (domain[1] - domain[0])) * ih
  const series = [
    { key: keys[0], ...SERIES_TRAIN },
    { key: keys[1], ...SERIES_VAL },
  ]

  const onMove = (event) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const px = ((event.clientX - rect.left) / rect.width) * W
    const epoch = Math.round(((px - pad.l) / iw) * Math.max(epochs - 1, 1)) + 1
    const point = history.find((h) => h.epoch === Math.min(Math.max(epoch, 1), history.length))
    setHover(point ?? null)
  }

  return (
    <figure className="ota-chart">
      <figcaption>{title}</figcaption>
      <div className="ota-chart-wrap">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title} onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} className="ota-grid" />
              <text x={pad.l - 6} y={y(t) + 3} textAnchor="end" className="ota-axis">{tickFormat(t)}</text>
            </g>
          ))}
          {Array.from({ length: epochs }, (_, i) => i + 1)
            .filter((e) => e === 1 || e === epochs || e % Math.ceil(epochs / 5) === 0)
            .map((e) => (
              <text key={e} x={x(e)} y={H - 8} textAnchor="middle" className="ota-axis">{e}</text>
            ))}
          {series.map((s) => (
            <polyline
              key={s.key}
              fill="none"
              stroke={s.color}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
              points={history.map((h) => `${x(h.epoch)},${y(h[s.key])}`).join(' ')}
            />
          ))}
          {hover && (
            <g>
              <line x1={x(hover.epoch)} x2={x(hover.epoch)} y1={pad.t} y2={pad.t + ih} className="ota-crosshair" />
              {series.map((s) => (
                <circle key={s.key} cx={x(hover.epoch)} cy={y(hover[s.key])} r={4} fill={s.color} stroke="var(--color-surface, #fff)" strokeWidth={2} />
              ))}
            </g>
          )}
          <rect x={pad.l} y={pad.t} width={iw} height={ih} fill="transparent" />
        </svg>
        {hover && (
          <div
            className="ota-tooltip"
            style={{ left: `${(x(hover.epoch) / W) * 100}%` }}
          >
            <strong>Epoch {hover.epoch}</strong>
            {series.map((s) => (
              <div key={s.key}><i style={{ background: s.color }} />{s.label}: {format(hover[s.key])}</div>
            ))}
          </div>
        )}
      </div>
    </figure>
  )
}
