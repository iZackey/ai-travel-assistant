# server/Dockerfile — Express.js 后端服务

FROM node:22-slim

WORKDIR /app

# 先复制依赖声明文件，利用 Docker 层缓存
COPY package.json .

# 仅安装生产依赖（排除 nodemon 等开发依赖）
RUN npm ci --omit=dev

# 复制源码
COPY . .

EXPOSE 3000

CMD ["node", "src/index.js"]
