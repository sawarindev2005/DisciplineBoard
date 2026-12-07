# ---------- ขั้นที่ 1: build ด้วย Node ----------
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
# VITE_API_URL ถูกฝังลงในไฟล์ตอน build (ไม่ใช่ตอนรัน) จึงต้องรับผ่าน ARG
ARG VITE_API_URL=http://localhost:8080
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

# ---------- ขั้นที่ 2: เสิร์ฟไฟล์ที่ build แล้วด้วย nginx ----------
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
