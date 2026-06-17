import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import travelRouter from './routes/travel.js'

const app = express()

app.use(cors({ origin: process.env.ALLOWED_ORIGIN || '*' }))
app.use(express.json())

app.use('/api', travelRouter)

const PORT = process.env.PORT || 3000
app.listen(PORT, () => {
  console.log(`✅ 服务运行在 http://localhost:${PORT}`)
})
