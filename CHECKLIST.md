# ✅ Botify Deployment Checklist

## Before Deploying to Netlify

###  Firebase Setup (REQUIRED)

- [ ] **Firestore Rules** - Set to public
  - Go to: https://console.firebase.google.com/project/dc-bot-seller/firestore/rules
  - Paste the rules and click **Publish**

- [ ] **Firebase Auth** - Enable Email/Password
  - Go to: https://console.firebase.google.com/project/dc-bot-seller/authentication
  - Enable **Email/Password** sign-in method

- [ ] **Create Admin Account**
  - After deploy, visit: `https://your-site.netlify.app/create-admin`
  - OR create manually in Firebase Console

---

##  Deploy to Netlify (5 Minutes)

### Option A: Drag & Drop (Fastest)

- [ ] Run `npm run build` ✅ (Done!)
- [ ] Go to https://app.netlify.com/drop
- [ ] Drag the `dist` folder to Netlify
- [ ] Wait for upload
- [ ] Copy your live URL
- [ ] Change site name in Settings

### Option B: Git Deploy (Best for Updates)

- [ ] Push code to GitHub
- [ ] Connect GitHub to Netlify
- [ ] Auto-deploy on every push

---

##  After Deployment

- [ ] Test homepage loads
- [ ] Test signup works
- [ ] Test login works
- [ ] Test chat functionality
- [ ] Test admin panel
- [ ] Create admin account
- [ ] Delete `/create-admin` page (security)

---

##  Google SEO

- [ ] Submit to Google Search Console
- [ ] Wait 1-4 weeks for indexing
- [ ] Share on social media

---

##  Your Live Site Will Be At:

```
https://botify-pkr.netlify.app
https://botify-discord.netlify.app
https://botify-hosting.netlify.app
```

(Choose any available name in Netlify settings)

---

**Ready to Deploy!** 🚀
