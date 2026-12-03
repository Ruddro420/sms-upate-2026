# Server Deployment Guide (সার্ভারে হোস্ট করার গাইড)

এই প্রজেক্টটি **Single Server Architecture** (একই Node.js প্রসেস থেকে Frontend + Backend API + Local SQLite Database চলে), তাই যেকোনো সার্ভারে খুব সহজেই তোলা যায়।

---

## Option 1: Docker / Render.com / Railway / Koyeb (GitHub থেকে)
এই রিপোজিটরিতে `Dockerfile`, `render.yaml`, এবং cross-platform `package.json` রেডি করা আছে:

### Render.com-এ Deploy:
1. https://render.com এ লগইন করে **New -> Blueprint** (অথবা **Web Service**) সিলেক্ট করুন।
2. আপনার GitHub রিপোজিটরি `Ruddro420/sms-upate-2026` কানেক্ট করুন।
3. `Dockerfile` অটোমেটিক ডিটেক্ট হবে (`NODE_ENV=production`, `PORT=5000`, `Health Check: /api/health`)।
4. **গুরুত্বপূর্ণ (ডাটাবেস পার্সিস্টেন্স)**: Render Free প্ল্যানে রিস্টার্টের পর `.db` ফাইল রিসেট হতে পারে; স্থায়ী ডাটার জন্য Render Disk (`/app/backend/data`) অথবা নিচের **VPS / Cloudflare Tunnel** ব্যবহার করুন (এবং নিয়মিত Settings -> Download `.db` Backup রাখুন)।

### Railway / Fly.io / Coolify / Dokploy:
- সরাসরি `Dockerfile` থেকে Deploy করুন এবং `/app/backend/data` পাথে একটি **Volume** মাউন্ট করে দিন — তাহলে SQLite ডাটাবেস ১০০% স্থায়ী ও ফ্রি থাকবে!

---

## Option 2: Ubuntu VPS (DigitalOcean / Contabo / Hostinger / AWS EC2)
```bash
# 1. Install Node.js 24 LTS
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
sudo apt-get install -y nodejs git

# 2. Clone & Build
git clone https://github.com/Ruddro420/sms-upate-2026.git
cd sms-upate-2026
npm run build

# 3. Run permanently with PM2
sudo npm install -g pm2
pm2 start backend/src/index.js --name bd-sms
pm2 save
pm2 startup
```
*(এরপর Nginx দিয়ে `http://localhost:5000` এ ডোমেইন + ফ্রি SSL `certbot` সেট করতে পারবেন।)*

---

## Option 3: নিজের পিসি থেকেই ফ্রি লাইভ ডোমেইন/লিংক (Cloudflare Tunnel)
কোনো হোস্টিং খরচ ছাড়াই এই পিসির ডাটাবেস ও সার্ভার ইন্টারনেটে লাইভ করতে চাইলে:
1. Cloudflare Tunnel (`cloudflared`) ইনস্টল করে চালান:
   ```powershell
   cloudflared tunnel --url http://localhost:5000
   ```
2. সাথে সাথেই একটি ফ্রি HTTPS লিংক (`https://....trycloudflare.com`) পাবেন যেটা দিয়ে পৃথিবীর যেকোনো জায়গা থেকে অ্যাপটি চালানো যাবে!
