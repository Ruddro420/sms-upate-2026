# Server Deployment Guide (সার্ভারে হোস্ট করার গাইড)

এই প্রজেক্টটি আপনি **Spaceship Hosting (cPanel / VPS) + Vercel (Frontend)**, অথবা সম্পূর্ণ **একটি সার্ভারে (Spaceship / VPS / Render / Docker)** — দুইভাবেই চালাতে পারবেন।

---

## Option A: Spaceship Hosting (Backend + SQLite DB) + Vercel (Frontend) — আপনার পছন্দের সেটআপ

### ধাপ ১: Spaceship Hosting-এ Backend ও SQLite Database সেটআপ
1. Spaceship ড্যাশবোর্ড থেকে আপনার ডোমেইনের জন্য একটি সাব-ডোমেইন (যেমন `api.yourdomain.com`) তৈরি করুন অথবা মেইন ডোমেইন ব্যবহার করুন।
2. **cPanel -> File Manager**-এ গিয়ে একটি ফোল্ডার তৈরি করুন (যেমন `/home/username/sms-backend`) এবং আপনার প্রজেক্টের `backend/` ফোল্ডারের ফাইলগুলো (`app.cjs`, `package.json`, `src/`, এবং চাইলে বর্তমান ডাটাবেস `data/school.db`) আপলোড করুন।
3. **cPanel -> Setup Node.js App** ওপেন করে **Create Application** ক্লিক করুন:
   - **Node.js version:** `20.x` বা `22.x` বা `24.x` (Node 18+ যেকোনো ভার্সনেই অটোমেটিক `node:sqlite` অথবা `sql.js` দিয়ে কাজ করবে!)
   - **Application mode:** `Production`
   - **Application root:** `sms-backend`
   - **Application URL:** `api.yourdomain.com` (বা যেটা তৈরি করেছেন)
   - **Application startup file:** `app.cjs`
   - **Environment Variables** যোগ করুন:
     - `JWT_SECRET` = যেকোনো লম্বা গোপন কী (যেমন `my-school-secret-2026-xyz`)
4. **Create** ক্লিক করে **Run NPM Install** বাটনে ক্লিক করুন এবং তারপর **Restart** করুন।
5. ব্রাউজারে `https://api.yourdomain.com/api/health` ভিজিট করে দেখুন `{"status":"ok", ...}` আসছে কিনা।

*(টিপস: আপনি চাইলে একই Spaceship cPanel-এই `frontend` বিল্ড (`npm run build` এর `frontend/dist`) রেখে পুরো অ্যাপ এক জায়গা থেকেই চালাতে পারেন, অথবা নিচের মতো Vercel-এ ফ্রন্টএন্ড রাখতে পারেন।)*

---

### ধাপ ২: Vercel-এ Frontend হোস্ট করা
1. https://vercel.com এ লগইন করে **Add New -> Project** ক্লিক করে GitHub রিপোজিটরি `Ruddro420/sms-upate-2026` সিলেক্ট করুন।
2. **Configure Project**:
   - **Root Directory:** `frontend` (Edit ক্লিক করে `frontend` সিলেক্ট করুন)
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. **Environment Variables**-এ যোগ করুন:
   - Key: `VITE_API_URL`
   - Value: `https://api.yourdomain.com` *(Spaceship-এ হোস্ট করা ব্যাকএন্ড URL, শেষে `/` দেবেন না)*
4. **Deploy** ক্লিক করুন — ব্যস, আপনার Vercel ফ্রন্টএন্ড সরাসরি Spaceship-এর সার্ভার ও ফ্রি SQLite ডাটাবেসের সাথে কানেক্ট হয়ে কাজ করবে!

---

## Option B: Docker / Render.com / Railway / Ubuntu VPS (সব একসাথে)
- **Ubuntu VPS (PM2):**
  ```bash
  git clone https://github.com/Ruddro420/sms-upate-2026.git
  cd sms-upate-2026
  npm run build
  pm2 start backend/src/index.js --name bd-sms
  ```
- **Docker / Render / Railway:**
  - `Dockerfile` এবং `render.yaml` রেডি আছে।
  - স্থায়ী ডাটাবেসের জন্য `/app/backend/data` ভলিউম মাউন্ট করুন।
