# 🚀 Restrict Access to Specific Users - Quick Start

Your app now supports restricting access to specific users or domains! Here's how to set it up in 2 minutes.

## ✅ What's Implemented

- ✅ Email allowlist (specific users)
- ✅ Domain restriction (entire organization)
- ✅ Admin users (override restrictions)
- ✅ Client-side + server-side validation
- ✅ Automatic sign-out for unauthorized users

## 🎯 Quick Setup (Choose One)

### Option 1: Allow Only Specific Users

**Edit `config/allowedUsers.ts`:**

```typescript
export const ALLOWED_EMAILS: string[] | null = [
  'alice@example.com',
  'bob@example.com',
  'charlie@example.com',
];

export const ALLOWED_DOMAIN: string | null = null;
```

**Edit `database.rules.json` (lines 5-6):**

```json
".read": "auth != null && (
  auth.token.email == 'alice@example.com' ||
  auth.token.email == 'bob@example.com' ||
  auth.token.email == 'charlie@example.com'
)",
".write": "auth != null && (
  auth.token.email == 'alice@example.com' ||
  auth.token.email == 'bob@example.com' ||
  auth.token.email == 'charlie@example.com'
)"
```

### Option 2: Allow Entire Domain (Easiest!)

**Edit `config/allowedUsers.ts`:**

```typescript
export const ALLOWED_EMAILS: string[] | null = null;

export const ALLOWED_DOMAIN: string | null = 'yourcompany.com';
// Replace 'yourcompany.com' with your actual domain
```

**Edit `database.rules.json` (lines 5-6):**

```json
".read": "auth != null && auth.token.email.matches(/.*@yourcompany\\.com$/)",
".write": "auth != null && auth.token.email.matches(/.*@yourcompany\\.com$/)"
```

**⚠️ Important**: Replace `yourcompany.com` with your actual domain, and use `\\.` (double backslash dot) in the regex!

### Option 3: Domain + Specific External Users

**Edit `config/allowedUsers.ts`:**

```typescript
export const ALLOWED_EMAILS: string[] | null = [
  'contractor@vendor.com',
  'consultant@agency.com',
];

export const ALLOWED_DOMAIN: string | null = 'yourcompany.com';
```

**Edit `database.rules.json` (lines 5-6):**

```json
".read": "auth != null && (
  auth.token.email.matches(/.*@yourcompany\\.com$/) ||
  auth.token.email == 'contractor@vendor.com' ||
  auth.token.email == 'consultant@agency.com'
)",
".write": "auth != null && (
  auth.token.email.matches(/.*@yourcompany\\.com$/) ||
  auth.token.email == 'contractor@vendor.com' ||
  auth.token.email == 'consultant@agency.com'
)"
```

## 📦 Deploy

After editing both files:

```bash
cd dai-bmc
npm run deploy
```

This builds and deploys everything with your access restrictions.

## ✅ Test

1. **Test allowed user**: Sign in with allowed email → ✅ Should work
2. **Test blocked user**: Sign in with blocked email → ❌ Should see "Access denied"
3. **Test domain**: Sign in with `user@alloweddomain.com` → ✅ Should work
4. **Test other domain**: Sign in with `user@otherdomain.com` → ❌ Should be blocked

## 🔐 Current Status

**Right now** (if you haven't configured anything):
- ✅ **No restrictions** - Anyone with Google account can access
- ⚠️ **Open to all authenticated users**

**After configuration**:
- 🔒 **Only allowed users/domain can access**
- 🔒 **Unauthorized users automatically signed out**
- 🔒 **Database rules enforce access server-side**

## 📝 Example Configurations

### Small Team (5 users)
```typescript
// config/allowedUsers.ts
ALLOWED_EMAILS: ['alice@x.com', 'bob@x.com', 'charlie@x.com', 'diana@x.com', 'eve@x.com']
ALLOWED_DOMAIN: null
```

### Medium Company
```typescript
// config/allowedUsers.ts
ALLOWED_EMAILS: null
ALLOWED_DOMAIN: 'acmecorp.com'
```

### Large Org with Admins
```typescript
// config/allowedUsers.ts
ALLOWED_EMAILS: null
ALLOWED_DOMAIN: 'acmecorp.com'
ADMIN_EMAILS: ['admin@acmecorp.com', 'owner@acmecorp.com']
```

## ⚠️ Important Notes

1. **Update BOTH files**:
   - `config/allowedUsers.ts` (client-side check)
   - `database.rules.json` (server-side enforcement)

2. **Domain regex**: Use `\\.` (double backslash dot) in database rules

3. **Case insensitive**: Email checks are case-insensitive

4. **Test before deploying**: Test locally first if possible

5. **Document access**: Keep a list of who has access elsewhere

## 🐛 Troubleshooting

**"Access denied" but should be allowed?**
- Check exact email spelling
- Verify in both files
- Check domain format in rules (`\\.` not just `.`)

**Domain restriction not working?**
- Verify regex format: `/.*@domain\\.com$/`
- Test regex separately
- Check domain matches exactly

**Database permission denied?**
- Rules not updated → Redeploy: `firebase deploy --only database`
- Rules format wrong → Check JSON syntax

## 📚 Full Documentation

See **[USER_ACCESS_CONTROL.md](USER_ACCESS_CONTROL.md)** for:
- Detailed examples
- Security best practices
- Advanced configurations
- Troubleshooting guide

## 🎯 Recommended for Most Cases

**For Google Workspace organizations**: Use **Option 2** (Domain restriction)

It's:
- ✅ Easiest to manage
- ✅ Automatic for new employees
- ✅ Less maintenance
- ✅ More secure than email list

---

**Status**: ✅ Ready to configure!
**Time**: 2 minutes to set up
**Files**: `config/allowedUsers.ts` and `database.rules.json`

