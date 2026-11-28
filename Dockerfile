# Chạy game trên VPS / máy chủ riêng:
#   docker build -t doan-nhac .
#   docker run -d -p 80:80 --name doan-nhac doan-nhac
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
