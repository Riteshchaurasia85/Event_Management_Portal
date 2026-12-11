# Deployment Guide — EventFlow Platform

## 1. Prerequisites
- **MongoDB Atlas** cluster (M0 free tier or dedicated cluster)
- **Cloudinary** account for event banners, logos, and attachments
- **SMTP Provider** (e.g., Resend SMTP, SendGrid SMTP, Brevo, or Gmail App Password)
- **Hosting**:
  - Frontend: **Vercel** (Next.js App Router)
  - Backend: **Render**, **Railway**, **Fly.io**, or **AWS ECS / EC2**

---

## 2. MongoDB Atlas Setup
1. Sign in to MongoDB Atlas and create a free cluster.
2. Create a database user with read/write access to your `eventflow` database.
3. Under **Network Access**, whitelist your backend host IP (or `0.0.0.0/0` for dynamic PaaS IPs).
4. Copy theSRV connection string into `MONGODB_URI` in `backend/.env`.
5. Ensure `USE_IN_MEMORY_DB=false`.

---

## 3. Cloudinary Setup
1. Create a Cloudinary account and open the Dashboard.
2. Copy **Cloud Name**, **API Key**, and **API Secret**.
3. Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in `backend/.env`.

---

## 4. Email Service (Nodemailer SMTP) Setup
1. Obtain SMTP credentials from your provider (e.g., `smtp.resend.com:587`, `smtp.gmail.com:587`).
2. Set `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASSWORD`, and `EMAIL_FROM` in `backend/.env`.

---

## 5. Backend Production Deployment (Render / Railway / VPS)
1. Root directory: `backend/`
2. Build Command: `npm install && npm run build`
3. Start Command: `npm start`
4. Required Environment Variables:
   - `NODE_ENV=production`
   - `PORT=5000`
   - `MONGODB_URI=<your-atlas-uri>`
   - `USE_IN_MEMORY_DB=false`
   - `JWT_SECRET=<random-64-char-secret>`
   - `JWT_REFRESH_SECRET=<random-64-char-secret>`
   - `CLIENT_URL=https://your-frontend-domain.vercel.app`
   - `FRONTEND_URL=https://your-frontend-domain.vercel.app`
   - `ADMIN_EMAIL=<your-admin-email>`
   - `ADMIN_PASSWORD=<your-strong-admin-password>`
   - Cloudinary & SMTP credentials
5. Run `npm run seed:admin` once (or rely on startup bootstrap when `ADMIN_EMAIL` and `ADMIN_PASSWORD` are set).

---

## 6. Frontend Production Deployment (Vercel)
1. Import repository in Vercel and set Root Directory to `frontend`.
2. Build Command: `npm run build`
3. Environment Variable:
   - `NEXT_PUBLIC_API_URL=https://your-backend-domain.onrender.com/api/v1`
   - `NEXT_PUBLIC_APP_URL=https://your-frontend-domain.vercel.app`
4. Deploy and verify `/api/v1/health` connectivity.
