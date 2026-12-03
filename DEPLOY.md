# Server Deployment & CI/CD Auto-Deploy Guide (সার্ভার ও অটো-ডিপ্লয় গাইড)

এই প্রজেক্টে **Spaceship Hosting (Backend + SQLite DB) + Vercel (Frontend) + GitHub Actions Auto-Deploy Pipeline** যুক্ত করা আছে।

একবার সেটআপ করলে পরবর্তীতে শুধু আপনার পিসি থেকে **`deploy.bat`** ডাবল-ক্লিক (অথবা `.\deploy.ps1 "your message"`) করলেই:
1. কোড **GitHub (`main`)**-এ আপডেট হবে,
2. **GitHub Actions** ([deploy-spaceship.yml](file:///c:/Users/IT%20-%202026/Pictures/sms/.github/workflows/deploy-spaceship.yml)) অটোমেটিক আপনার **Spaceship সার্ভারে** ব্যাকএন্ড আপডেট ও রিস্টার্ট করবে *(লাইভ `data/school.db` অক্ষত রেখে!)*, এবং
3. **Vercel** অটোমেটিক ফ্রন্টএন্ড আপডেট করে লাইভ করে দেবে।

---

## Step 1: Spaceship cPanel-এ প্রথমবার Node.js App তৈরি
1. Spaceship **cPanel -> Setup Node.js App -> Create Application**:
   - **Node.js version:** `20.x` বা `22.x` (১৮+ যেকোনো ভার্সন — অটোমেটিক `node:sqlite` বা `sql.js` কাজ করবে)
   - **Application mode:** `Production`
   - **Application root:** `sms-backend`
   - **Application URL:** `api.yourdomain.com`
   - **Application startup file:** `app.cjs`
   - **Environment Variables:** `JWT_SECRET` = আপনার গোপন পাসওয়ার্ড/কী
2. **Create** ক্লিক করুন (প্রথমবার ফোল্ডার তৈরি ও `nodevenv` রেডি হওয়ার জন্য)।

---

## Step 2: Spaceship-এর সাথে GitHub Auto-Deploy Pipeline কানেক্ট করা (একবারই করতে হবে)

### ২.১ Spaceship cPanel-এ SSH Key তৈরি ও Authorize:
1. Spaceship **cPanel -> SSH Access -> Manage SSH Keys -> Generate a New Key** ক্লিক করে একটি Key তৈরি করুন (পাসওয়ার্ড ছাড়া)।
2. নতুন তৈরি করা **Public Key**-এর পাশে **Manage -> Authorize** ক্লিক করুন।
3. **Private Key**-টি **View/Download** করে কপি করে রাখুন।

### ২.২ GitHub Repository-তে Secrets যোগ করা:
আপনার GitHub রিপোজিটরি `https://github.com/Ruddro420/sms-upate-2026` -> **Settings -> Secrets and variables -> Actions -> New repository secret**-এ গিয়ে নিচের ৫টি Secret যোগ করুন:

| Secret Name | মান (Value) |
| :--- | :--- |
| `SPACESHIP_HOST` | আপনার Spaceship সার্ভারের Hostname বা IP (cPanel-এ পাবেন) |
| `SPACESHIP_PORT` | Spaceship SSH Port (যেমন `22` বা `21098` — cPanel SSH পেজে লেখা থাকে) |
| `SPACESHIP_USER` | আপনার cPanel Username |
| `SPACESHIP_APP_DIR` | `sms-backend` *(cPanel Node.js App-এ যে Application root দিয়েছেন)* |
| `SPACESHIP_SSH_KEY` | ২.১ ধাপে ডাউনলোড করা পুরো Private Key (`-----BEGIN ... KEY-----` সহ) |
| `SPACESHIP_HEALTH_URL` | *(ঐচ্ছিক)* `https://api.yourdomain.com/api/health` |

*(নোট: পাইপলাইনটি `rsync --exclude 'data/'` ব্যবহার করে, তাই প্রতিবার আপডেট হলেও Spaceship সার্ভারের আসল `school.db` ডাটাবেস কখনোই ডিলিট বা ওভাররাইট হবে না!)*

---

## Step 3: Vercel-এ Frontend কানেক্ট করা (একবারই করতে হবে)
1. https://vercel.com -> **Add New -> Project** -> **`Ruddro420/sms-upate-2026`**।
2. **Root Directory:** `frontend`
3. **Environment Variable:**
   - `VITE_API_URL` = `https://api.yourdomain.com` *(শেষে `/` ছাড়া)*
4. **Deploy**! এরপর থেকে `main` ব্রাঞ্চে পুশ করলেই Vercel নিজে থেকেই অটোমেটিক আপডেট হবে।

---

## প্রতিদিনের ব্যবহার (১-ক্লিক Deploy)
ভবিষ্যতে কোডে কোনো পরিবর্তন করলে শুধু প্রজেক্ট ফোল্ডারের **`deploy.bat`** ফাইলে ডাবল-ক্লিক করুন অথবা টার্মিনালে চালান:
```powershell
.\deploy.ps1 "new feature update"
```
এতেই GitHub + Spaceship + Vercel একসাথে আপডেট হয়ে যাবে!
