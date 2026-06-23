# travel-h5/Dockerfile — Vue 3 前端两阶段构建

# ===================== Stage 1: 构建 =====================
FROM node:22-alpine AS builder

WORKDIR /app

# 先复制依赖声明文件，利用层缓存
COPY package.json .
RUN npm ci

# 复制源码并构建
COPY . .
RUN npm run build

# ===================== Stage 2: Nginx 服务静态文件 =====================
FROM nginx:alpine

# 移除默认 Nginx 配置，使用自定义配置
RUN rm /etc/nginx/conf.d/default.conf

# 复制自定义 Nginx 配置
COPY nginx.conf /etc/nginx/conf.d/default.conf

# 从 builder 阶段复制构建产物
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
