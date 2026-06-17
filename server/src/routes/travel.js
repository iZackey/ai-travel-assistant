import { Router } from 'express'

const router = Router()

// 健康检查
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: '服务运行正常',
    timestamp: new Date().toISOString(),
    modelProvider: '商汤',
  })
})

export default router
