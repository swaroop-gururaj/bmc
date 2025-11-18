# Google Workspace SSO Setup Guide

This guide explains how to set up and configure Google Workspace Single Sign-On (SSO) for secure authentication.

## ✅ What's Been Implemented

The application now includes:

1. **Firebase Authentication** with Google Sign-In
2. **Login page** with Google SSO button
3. **Protected routes** - users must sign in to access the app
4. **Secure database rules** - requires authentication for read/write
5. **User profile** display in header menu
6. **Sign out functionality**

## 🔧 Firebase Console Setup

### Step 1: Enable Google Authentication

1. **Go to Firebase Console**:
   - https://console.firebase.google.com/project/dai-bmc-98139875-d03f2

2. **Navigate to Authentication**:
   - Click "Authentication" in the left sidebar
   - Click "Get Started" (if first time)
   - Click "Sign-in method" tab

3. **Enable Google Provider**:
   - Click on "Google" in the providers list
   - Toggle "Enable"
   - **Project support email**: Select your email from dropdown
   - Click "Save"

### Step 2: Configure Authorized Domains

Still in the Authentication section:

1. Click "Settings" tab
2. Scroll to "Authorized domains"
3. Ensure these are listed:
   - `localhost` (for development)
   - `dai-bmc-98139875-d03f2.web.app` (your hosting domain)
   - `dai-bmc-98139875-d03f2.firebaseapp.com` (alternative domain)

**Add custom domain** if you have one:
- Click "Add domain"
- Enter your custom domain
- Follow verification steps

### Step 3: Deploy Database Rules

The security rules have been updated to require authentication:

```bash
cd dai-bmc
firebase deploy --only database
```

Expected output:
```
✔  database: rules file database.rules.json compiled successfully
✔  Deploy complete!
```

### Step 4: Verify Rules Deployment

1. Go to Firebase Console → Realtime Database → Rules
2. Verify the rules show:
```json
{
  "rules": {
    "workspaces": {
      "$workspaceId": {
        ".read": "auth != null",
        ".write": "auth != null"
      }
    }
  }
}
```

## 🏢 Google Workspace Domain Restriction (Optional)

To restrict sign-in to only users from your Google Workspace domain:

### In firebase.ts

Uncomment and update this line:

```typescript
googleProvider.setCustomParameters({
  prompt: 'select_account',
  hd: 'yourdomain.com'  // Replace with your domain (e.g., 'company.com')
});
```

### Additional Configuration

For stricter control, implement server-side validation:

1. **Add domain check in database rules**:

```json
{
  "rules": {
    "workspaces": {
      "$workspaceId": {
        ".read": "auth != null && auth.token.email.endsWith('@yourdomain.com')",
        ".write": "auth != null && auth.token.email.endsWith('@yourdomain.com')"
      }
    }
  }
}
```

2. **Or add client-side check** in `useAuth.ts`:

```typescript
const signInWithGoogle = async (): Promise<void> => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    
    // Check domain
    const email = result.user.email;
    if (email && !email.endsWith('@yourdomain.com')) {
      await firebaseSignOut(auth);
      throw new Error('Please sign in with a @yourdomain.com email address');
    }
  } catch (error) {
    // Handle error
  }
};
```

## 🧪 Testing Authentication

### Local Testing

1. **Build and run locally**:
```bash
npm run build
npm run dev
```

2. **Open browser**: http://localhost:3000/

3. **Expected flow**:
   - See login page with "Sign in with Google" button
   - Click button → Google sign-in popup
   - Select account → Grant permissions
   - Redirected to app → See workspace

4. **Test sign out**:
   - Click menu (☰) in header
   - See your email at the top
   - Click "Sign Out"
   - Redirected to login page

### Production Testing

1. **Deploy everything**:
```bash
npm run deploy
```

2. **Open deployed site**:
   - https://dai-bmc-98139875-d03f2.web.app

3. **Test authentication flow**:
   - Sign in with Google
   - Create/edit workspace
   - Open same URL in incognito → should require sign in
   - Share workspace link with team member → they need to sign in

## 🔒 Security Features

### Current Implementation

✅ **Authentication Required**: Users must sign in to access the app
✅ **Database Protection**: All data requires authentication to read/write
✅ **Google OAuth**: Secure authentication via Google
✅ **Session Management**: Firebase handles token refresh automatically
✅ **Sign Out**: Users can sign out securely

### Security Best Practices

1. **HTTPS Only**:
   - Firebase Hosting automatically provides HTTPS
   - Never disable HTTPS redirect

2. **Token Security**:
   - Firebase handles token security
   - Tokens automatically refresh
   - Expired tokens trigger re-authentication

3. **Data Validation**:
   - Database rules validate data structure
   - Type checking prevents invalid data
   - Required fields enforced

## 👥 User Management

### View Authenticated Users

1. **Firebase Console → Authentication → Users**
2. See list of all users who have signed in
3. Filter by email, creation date, last sign-in
4. Manually disable users if needed

### Monitor Sign-ins

Authentication logs are available in:
- Firebase Console → Authentication → Users
- Each user shows "Last sign-in" timestamp
- Use for audit trails

## 🚨 Troubleshooting

### Issue: "Unauthorized domain"

**Cause**: Domain not in authorized domains list

**Solution**:
1. Firebase Console → Authentication → Settings → Authorized domains
2. Add the domain you're accessing from
3. Wait 1-2 minutes for propagation

### Issue: "Authentication popup blocked"

**Cause**: Browser blocked popup

**Solution**:
1. Allow popups for your domain
2. Or use redirect instead of popup (modify `useAuth.ts`)

### Issue: "Permission denied" after sign-in

**Cause**: Database rules not deployed or incorrect

**Solution**:
```bash
firebase deploy --only database
```

Verify in Firebase Console → Database → Rules

### Issue: Sign-in works but data doesn't load

**Cause**: Rules too restrictive or workspace ID issue

**Solution**:
1. Check browser console for errors
2. Verify rules allow authenticated users
3. Check workspaceId is being set correctly

## 📱 Mobile Considerations

Firebase Auth works on mobile browsers:

- ✅ iOS Safari
- ✅ Android Chrome
- ✅ Mobile Firefox
- ✅ In-app browsers (with limitations)

**Note**: Some in-app browsers (Facebook, Instagram, etc.) may have issues with popups. Consider implementing redirect-based auth for better mobile support.

## 🔄 Migration from Public Access

If you have existing workspaces from before authentication:

1. **Users need to sign in** to access existing workspaces
2. **Workspace IDs remain the same**
3. **No data is lost** - it's just protected now
4. **Share links still work** - but recipients must sign in

## 🎯 Next Steps

### Recommended Enhancements

1. **Add Workspace Ownership**:
   - Track who created each workspace
   - Allow owner to manage permissions
   - See implementation below

2. **Role-Based Access**:
   - Owner, Editor, Viewer roles
   - Implement in database rules
   - UI for managing permissions

3. **Workspace Sharing**:
   - Invite specific users by email
   - Share with domain
   - Access control lists

4. **Audit Logging**:
   - Track who made changes
   - Store change history
   - Use Firebase Functions

### Advanced: Workspace Ownership

Add to database structure:

```typescript
interface WorkspaceData {
  // ...existing fields...
  owner: string;  // User ID of creator
  members: { [userId: string]: 'owner' | 'editor' | 'viewer' };
  createdAt: number;
  createdBy: string;  // User email
}
```

Update database rules:

```json
{
  "workspaces": {
    "$workspaceId": {
      ".read": "auth != null && (
        data.child('owner').val() === auth.uid ||
        data.child('members').child(auth.uid).exists()
      )",
      ".write": "auth != null && (
        !data.exists() ||
        data.child('owner').val() === auth.uid ||
        data.child('members').child(auth.uid).val() === 'owner' ||
        data.child('members').child(auth.uid).val() === 'editor'
      )"
    }
  }
}
```

## 📚 Resources

- **Firebase Authentication Docs**: https://firebase.google.com/docs/auth
- **Google Sign-In**: https://firebase.google.com/docs/auth/web/google-signin
- **Security Rules**: https://firebase.google.com/docs/database/security
- **Best Practices**: https://firebase.google.com/docs/auth/web/start

## ✅ Deployment Checklist

- [ ] Enable Google Auth in Firebase Console
- [ ] Configure authorized domains
- [ ] Deploy database rules (`firebase deploy --only database`)
- [ ] Build application (`npm run build`)
- [ ] Deploy hosting (`firebase deploy --only hosting`)
- [ ] Test sign-in flow on deployed site
- [ ] Test sign-out functionality
- [ ] Verify data protection (incognito can't access without sign-in)
- [ ] Test workspace sharing with team members
- [ ] (Optional) Configure domain restriction
- [ ] (Optional) Add custom domain
- [ ] Monitor first few sign-ins in Firebase Console

---

**Status**: ✅ Google SSO is implemented and ready to deploy
**Security**: 🔒 Authentication required for all operations
**Next Action**: Deploy to production and enable Google Auth in Firebase Console

