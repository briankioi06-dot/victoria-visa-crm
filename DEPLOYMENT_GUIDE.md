# 🚀 Victoria Visa CRM - Deployment Guide (Supabase + Vercel)

## 📋 Architecture
- **Frontend**: Vercel (React)
- **Backend**: Vercel Serverless Functions (`/api`)
- **Database**: Supabase PostgreSQL
- **Email**: Gmail (Nodemailer)

**No Render needed - everything in Vercel!**

---

## 🎯 STEP 1: Setup Supabase Database

1. Go to [supabase.com](https://supabase.com) → Create Account
2. Create new project with PostgreSQL
3. Go to **SQL Editor** and run this:
   ```sql
   -- Copy entire content from: backend/config/supabase_schema.sql
   ```
4. Get your **Connection String**:
   - Settings → Database → Connection Strings → Node.js
   - Format: `postgresql://user:password@host:5432/postgres`
   - **Save this** - you'll need it next

---

## 🎯 STEP 2: Push Code to GitHub

Your client needs the code on GitHub:

```bash
cd "/path/to/victoria-visa-crm"
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/victoria-visa-crm.git
git push -u origin main
```

---

## 🎯 STEP 3: Deploy Backend + Frontend on Vercel

### Create Vercel Account
1. Go to [vercel.com](https://vercel.com)
2. Sign up with GitHub
3. Click **Add New** → **Project**
4. Select your `victoria-visa-crm` repo

### Configure Project
- **Framework**: React
- **Build Command**: `npm run build`
- **Output Directory**: `build`

### Add Environment Variables (Click "Environment Variables")

```
DATABASE_URL=postgresql://user:password@host:5432/postgres
JWT_SECRET=your-secret-jwt-key-change-this
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
EMAIL_FROM=noreply@victoriavisaconsultants.com
FRONTEND_URL=https://your-project.vercel.app
NODE_ENV=production
```

**How to generate `JWT_SECRET`**:
```bash
openssl rand -base64 32
```

### Deploy!
Click **Deploy** → Wait 2-3 minutes → Your app is live! 🎉

Your URLs:
- **Frontend**: `https://your-project.vercel.app`
- **Backend API**: `https://your-project.vercel.app/api/*`

---

## 📧 Setup Gmail App Password (IMPORTANT!)

1. Enable 2FA on your Gmail account
2. Go to [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords)
3. Select:
   - **App**: Mail
   - **Device**: Windows Computer (or your device)
4. Copy the 16-character password
5. Use it as `EMAIL_PASSWORD` in Vercel env vars

---

## ✅ Test Your Deployment

### Test Backend API
```bash
curl https://your-project.vercel.app/api/health
# Should return: {"status":"ok","service":"Victoria Visa CRM API",...}
```

### Test Login
- Visit `https://your-project.vercel.app`
- Try logging in (if you have users in database)
- Open DevTools (F12) → Network → verify API calls go to `/api`

---

## 🚀 What's Different from Render Setup?

| Feature | Vercel | Render |
|---------|--------|--------|
| Cost | Free tier included | Free tier limited |
| Deployment Speed | Instant | ~2 minutes |
| Backend Setup | Serverless Functions | Dedicated Service |
| Database | Supabase PostgreSQL | Same |
| Complexity | Simpler ✅ | More setup |

**Vercel is better for this project!**

---

## 📋 Vercel Deployment Checklist

- [ ] Supabase project created & schema imported
- [ ] Connection string copied
- [ ] Code pushed to GitHub
- [ ] Vercel project created & connected to GitHub
- [ ] Environment variables added to Vercel
- [ ] Gmail app password generated
- [ ] Deployment successful
- [ ] Backend API endpoint responds to `/api/health`
- [ ] Frontend accessible
- [ ] Login works

---

## 🔧 Updating Your Code After Deployment

```bash
git add .
git commit -m "Your changes"
git push origin main
```

Vercel automatically redeploys! ✨

---

## 🆘 Common Issues

| Issue | Solution |
|-------|----------|
| API 404 errors | Check `DATABASE_URL` is correct in Vercel |
| "Cannot connect to database" | Verify Supabase IP allowlist includes Vercel IPs |
| Email not sending | Verify Gmail app password & 2FA enabled |
| Frontend blank | Check browser console (F12) for errors |
| "CORS error" | All on same Vercel domain, should work |

---

## 📱 Support

- **Vercel Docs**: https://vercel.com/docs
- **Supabase Docs**: https://supabase.com/docs
- **Victoria CRM Backend**: Deployed on Vercel functions

---

**✨ Done! Your CRM is now live on the internet!**

Share this URL with your client: `https://your-project.vercel.app`

