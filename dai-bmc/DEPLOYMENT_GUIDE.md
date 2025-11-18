# Deployment Guide - Firebase Hosting

This guide walks you through deploying the Democritus-AI Business Model Canvas to Firebase Hosting.

## ✅ Pre-Deployment Checklist

Before deploying, ensure you have:

- [x] Built the application (`npm run build` - ✅ Completed)
- [x] Firebase project created (`dai-bmc-98139875-d03f2` - ✅ Configured)
- [x] Firebase CLI installed (`firebase-tools` - ✅ Installed)
- [x] Firebase configuration files ready:
  - `firebase.json` - ✅ Configured
  - `.firebaserc` - ✅ Created
  - `database.rules.json` - ✅ Ready
- [x] Build output in `dist/` folder - ✅ Generated

## 🚀 Deployment Steps

### Step 1: Authenticate with Firebase

Open a **new terminal** (outside of Cursor) and run:

```bash
cd C:\Code\bmc\dai-bmc
firebase login
```

This will:
1. Open your browser
2. Ask you to sign in with Google
3. Grant Firebase CLI permissions
4. Display: "✔ Success! Logged in as your-email@gmail.com"

**Note**: You only need to do this once per machine.

### Step 2: Verify Project Configuration

```bash
firebase use dai-bmc-98139875-d03f2
```

Expected output:
```
Now using project dai-bmc-98139875-d03f2
```

### Step 3: Deploy to Firebase

Deploy everything (hosting + database rules):

```bash
firebase deploy
```

Or deploy separately:

**Deploy only hosting:**
```bash
firebase deploy --only hosting
```

**Deploy only database rules:**
```bash
firebase deploy --only database
```

### Step 4: Verify Deployment

After successful deployment, you'll see:

```
✔ Deploy complete!

Project Console: https://console.firebase.google.com/project/dai-bmc-98139875-d03f2/overview
Hosting URL: https://dai-bmc-98139875-d03f2.web.app
```

## 📋 Quick Deployment Command

For subsequent deployments after initial setup:

```bash
cd C:\Code\bmc\dai-bmc
npm run build
firebase deploy
```

Or create an npm script in `package.json`:

```json
{
  "scripts": {
    "deploy": "npm run build && firebase deploy"
  }
}
```

Then simply run:
```bash
npm run deploy
```

## 🌐 Access Your Deployed Application

After deployment, your app will be available at:

**Primary URL:**
- https://dai-bmc-98139875-d03f2.web.app

**Alternative URL:**
- https://dai-bmc-98139875-d03f2.firebaseapp.com

**Custom Domain** (optional):
- Set up in Firebase Console → Hosting → Add custom domain

## 🔧 Deployment Configuration

### Firebase Hosting Configuration

The `firebase.json` file configures:

```json
{
  "hosting": {
    "public": "dist",           // Serves files from dist/
    "rewrites": [
      {
        "source": "**",         // All routes redirect to index.html
        "destination": "/index.html"  // Enables SPA routing
      }
    ],
    "headers": [
      {
        "source": "**/*.@(js|css)",
        "headers": [
          {
            "key": "Cache-Control",
            "value": "max-age=31536000"  // Cache static assets for 1 year
          }
        ]
      }
    ]
  },
  "database": {
    "rules": "database.rules.json"  // Realtime Database security rules
  }
}
```

### Key Features:

1. **SPA Routing**: All URLs serve `index.html` for client-side routing
2. **Asset Caching**: JavaScript and CSS cached for optimal performance
3. **Database Rules**: Deployed automatically with hosting

## 🔐 Security: Database Rules Deployment

When you run `firebase deploy`, the database rules in `database.rules.json` are automatically deployed.

**Verify rules in Firebase Console:**
1. Go to: https://console.firebase.google.com/project/dai-bmc-98139875-d03f2/database/rules
2. Check that rules match your `database.rules.json`

**Current Rules Summary:**
- ✅ Workspace-based data isolation
- ✅ Structure and type validation
- ⚠️ Public read/write access (no authentication)

**For production**, consider adding Firebase Authentication (see FIREBASE_IMPLEMENTATION.md).

## 📊 Monitor Your Deployment

### Firebase Console

**Hosting:**
- https://console.firebase.google.com/project/dai-bmc-98139875-d03f2/hosting

View:
- Deployment history
- Usage statistics
- Custom domains
- Rollback to previous versions

**Database:**
- https://console.firebase.google.com/project/dai-bmc-98139875-d03f2/database

Monitor:
- Real-time data
- Connection activity
- Read/write operations
- Bandwidth usage

**Usage & Billing:**
- https://console.firebase.google.com/project/dai-bmc-98139875-d03f2/usage

Track:
- Storage usage
- Bandwidth consumption
- Database operations
- Hosting requests

## 🔄 Continuous Deployment

### Option 1: Manual Deployment

Whenever you make changes:

```bash
npm run build
firebase deploy
```

### Option 2: GitHub Actions (Recommended for teams)

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Firebase

on:
  push:
    branches:
      - main

jobs:
  deploy:
    runs-on: ubuntu-latest
    
    steps:
      - uses: actions/checkout@v2
      
      - name: Setup Node.js
        uses: actions/setup-node@v2
        with:
          node-version: '16'
      
      - name: Install dependencies
        run: |
          cd dai-bmc
          npm install --legacy-peer-deps
      
      - name: Build
        run: |
          cd dai-bmc
          npm run build
      
      - name: Deploy to Firebase
        uses: w9jds/firebase-action@master
        with:
          args: deploy --only hosting
        env:
          FIREBASE_TOKEN: ${{ secrets.FIREBASE_TOKEN }}
          PROJECT_PATH: ./dai-bmc
```

**Generate Firebase Token:**
```bash
firebase login:ci
```

Add the token to GitHub Secrets as `FIREBASE_TOKEN`.

### Option 3: Deploy Script

Create `dai-bmc/deploy.sh`:

```bash
#!/bin/bash

echo "🚀 Starting deployment process..."

# Build
echo "📦 Building application..."
npm run build

if [ $? -ne 0 ]; then
    echo "❌ Build failed!"
    exit 1
fi

echo "✅ Build successful!"

# Deploy
echo "🌐 Deploying to Firebase..."
firebase deploy

if [ $? -eq 0 ]; then
    echo "✅ Deployment successful!"
    echo "🌐 Your app is live at: https://dai-bmc-98139875-d03f2.web.app"
else
    echo "❌ Deployment failed!"
    exit 1
fi
```

Make executable and run:
```bash
chmod +x deploy.sh
./deploy.sh
```

## 🐛 Troubleshooting

### Issue: "Failed to authenticate"

**Solution:**
```bash
firebase logout
firebase login
```

### Issue: "No project active"

**Solution:**
```bash
firebase use dai-bmc-98139875-d03f2
```

### Issue: "Permission denied"

**Solution:**
Ensure you're logged in with the correct Google account that has access to the Firebase project.

### Issue: Build files not found

**Solution:**
```bash
npm run build
# Verify dist/ folder exists
ls dist/
```

### Issue: Database rules not updating

**Solution:**
```bash
firebase deploy --only database
```

Then verify in Firebase Console.

### Issue: Old version still showing after deployment

**Solutions:**
1. **Clear browser cache**: Ctrl+Shift+R (hard refresh)
2. **Check deployment history** in Firebase Console
3. **Verify deployment completed** without errors
4. **Wait 1-2 minutes** for CDN propagation

## 📈 Performance Optimization

### After Deployment, Check:

1. **Lighthouse Score** (in Chrome DevTools):
   - Performance
   - Accessibility
   - Best Practices
   - SEO

2. **Firebase Performance Monitoring**:
   - Add Firebase Performance SDK (optional)
   - Monitor page load times
   - Track user interactions

3. **Bundle Size**:
   - Current: ~876 KB (main.js)
   - Consider code splitting for optimization
   - Use dynamic imports for large features

## 🔒 Production Checklist

Before going to production:

- [ ] Test the deployed site thoroughly
- [ ] Test with multiple browsers (Chrome, Firefox, Safari, Edge)
- [ ] Test on mobile devices
- [ ] Verify real-time sync works across devices
- [ ] Test workspace sharing functionality
- [ ] Verify database rules are deployed correctly
- [ ] Set up error tracking (Sentry, Firebase Crashlytics)
- [ ] Configure Firebase Analytics (optional)
- [ ] Set up alerts for Firebase quota usage
- [ ] Consider adding Firebase Authentication
- [ ] Update README with production URL
- [ ] Set up custom domain (if needed)
- [ ] Configure HTTPS (automatic with Firebase Hosting)
- [ ] Test data backup/export functionality
- [ ] Document for users how to access the app

## 💰 Cost Estimation

### Firebase Free Tier Limits:

**Hosting:**
- Storage: 10 GB
- Bandwidth: 360 MB/day (~10 GB/month)
- Build time: Unlimited

**Realtime Database:**
- Storage: 1 GB
- Bandwidth: 10 GB/month
- Connections: Unlimited

**Your Estimated Usage:**
- Build size: ~2 MB
- Typical workspace: 50-100 KB
- 1000 workspaces: ~100 MB
- 10 concurrent users: ~1 MB bandwidth/hour

**Conclusion**: Well within free tier for typical usage.

### Upgrade Triggers:

You'll need to upgrade to Blaze (pay-as-you-go) if:
- More than 10 GB/month bandwidth
- More than 1 GB database storage
- Need Firebase Functions
- Need more advanced features

## 📞 Support Resources

### Firebase Documentation:
- Hosting: https://firebase.google.com/docs/hosting
- Database: https://firebase.google.com/docs/database
- CLI: https://firebase.google.com/docs/cli

### Firebase Console:
- Project: https://console.firebase.google.com/project/dai-bmc-98139875-d03f2

### Stack Overflow:
- Tag: `firebase-hosting`, `firebase-realtime-database`

### Community:
- Firebase Slack
- Firebase Discord
- r/Firebase on Reddit

## 🎉 Post-Deployment

Once deployed, share your app:

1. **Send the URL** to your team:
   ```
   https://dai-bmc-98139875-d03f2.web.app
   ```

2. **Create a workspace** and share the link:
   ```
   https://dai-bmc-98139875-d03f2.web.app?workspace=ws_xxx
   ```

3. **Test real-time collaboration**:
   - Open in multiple browsers
   - Make changes and watch them sync

4. **Monitor usage** in Firebase Console

5. **Collect feedback** from users

## 📝 Deployment Checklist Summary

```bash
# 1. Authenticate
firebase login

# 2. Build
cd C:\Code\bmc\dai-bmc
npm run build

# 3. Deploy
firebase deploy

# 4. Verify
# Visit: https://dai-bmc-98139875-d03f2.web.app

# 5. Test
# Open in multiple browsers and test real-time sync
```

---

**Status**: ✅ Ready to deploy
**Build**: ✅ Completed
**Configuration**: ✅ Ready
**Next Step**: Run `firebase login` and `firebase deploy` in your terminal

