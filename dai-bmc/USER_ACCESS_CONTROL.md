# User Access Control Guide

This guide explains how to restrict access to specific users or domains.

## 🔒 Three Ways to Restrict Access

### Option 1: Allowlist Specific Email Addresses ✅ **Recommended for Small Teams**

Only allow specific users by their email addresses.

### Option 2: Restrict to Google Workspace Domain ✅ **Recommended for Organizations**

Allow anyone from your organization's domain to sign in.

### Option 3: Combined Approach ✅ **Recommended for Large Teams**

Allow your entire domain PLUS specific external users.

## 📝 Configuration

### Step 1: Edit `config/allowedUsers.ts`

Open `dai-bmc/config/allowedUsers.ts` and configure access:

```typescript
// Example 1: Allow only specific users
export const ALLOWED_EMAILS: string[] | null = [
  'alice@example.com',
  'bob@example.com',
  'charlie@example.com',
];

export const ALLOWED_DOMAIN: string | null = null;

// Example 2: Allow entire domain
export const ALLOWED_EMAILS: string[] | null = null;

export const ALLOWED_DOMAIN: string | null = 'yourcompany.com';

// Example 3: Domain + specific external users
export const ALLOWED_EMAILS: string[] | null = [
  'contractor@external.com',
  'consultant@partner.com',
];

export const ALLOWED_DOMAIN: string | null = 'yourcompany.com';

// Example 4: Admins + domain
export const ALLOWED_EMAILS: string[] | null = null;

export const ALLOWED_DOMAIN: string | null = 'yourcompany.com';

export const ADMIN_EMAILS: string[] | null = [
  'admin@yourcompany.com',
  'owner@yourcompany.com',
];
```

### Step 2: Update Database Rules (For Server-Side Security)

The database rules also need to be updated to enforce access control on the server side.

**Option A: Use Domain Restriction Only**

Edit `database.rules.json`:

```json
{
  "rules": {
    "workspaces": {
      "$workspaceId": {
        ".read": "auth != null && auth.token.email.matches(/.*@yourdomain\\.com$/)",
        ".write": "auth != null && auth.token.email.matches(/.*@yourdomain\\.com$/)",
        // ... rest of rules
      }
    }
  }
}
```

**Option B: Use Email Allowlist**

Edit `database.rules.json`:

```json
{
  "rules": {
    "workspaces": {
      "$workspaceId": {
        ".read": "auth != null && (
          auth.token.email == 'user1@example.com' ||
          auth.token.email == 'user2@example.com' ||
          auth.token.email == 'user3@example.com'
        )",
        ".write": "auth != null && (
          auth.token.email == 'user1@example.com' ||
          auth.token.email == 'user2@example.com' ||
          auth.token.email == 'user3@example.com'
        )",
        // ... rest of rules
      }
    }
  }
}
```

**Option C: Combined (Domain + Specific Emails)**

```json
{
  "rules": {
    "workspaces": {
      "$workspaceId": {
        ".read": "auth != null && (
          auth.token.email.matches(/.*@yourdomain\\.com$/) ||
          auth.token.email == 'external@partner.com' ||
          auth.token.email == 'contractor@vendor.com'
        )",
        ".write": "auth != null && (
          auth.token.email.matches(/.*@yourdomain\\.com$/) ||
          auth.token.email == 'external@partner.com' ||
          auth.token.email == 'contractor@vendor.com'
        )",
        // ... rest of rules
      }
    }
  }
}
```

### Step 3: Rebuild and Deploy

```bash
cd dai-bmc
npm run build
firebase deploy --only database
firebase deploy --only hosting
```

Or use the convenience script:

```bash
npm run deploy
```

## 🎯 Examples

### Example 1: Small Team (5 users)

**config/allowedUsers.ts:**
```typescript
export const ALLOWED_EMAILS: string[] | null = [
  'alice@example.com',
  'bob@example.com',
  'charlie@example.com',
  'diana@example.com',
  'eve@example.com',
];

export const ALLOWED_DOMAIN: string | null = null;
```

**database.rules.json:**
```json
".read": "auth != null && (
  auth.token.email == 'alice@example.com' ||
  auth.token.email == 'bob@example.com' ||
  auth.token.email == 'charlie@example.com' ||
  auth.token.email == 'diana@example.com' ||
  auth.token.email == 'eve@example.com'
)"
```

### Example 2: Company Domain Only

**config/allowedUsers.ts:**
```typescript
export const ALLOWED_EMAILS: string[] | null = null;

export const ALLOWED_DOMAIN: string | null = 'acmecorp.com';
```

**database.rules.json:**
```json
".read": "auth != null && auth.token.email.matches(/.*@acmecorp\\.com$/)"
```

### Example 3: Domain + Contractors

**config/allowedUsers.ts:**
```typescript
export const ALLOWED_EMAILS: string[] | null = [
  'contractor@vendor.com',
  'consultant@agency.com',
];

export const ALLOWED_DOMAIN: string | null = 'acmecorp.com';
```

**database.rules.json:**
```json
".read": "auth != null && (
  auth.token.email.matches(/.*@acmecorp\\.com$/) ||
  auth.token.email == 'contractor@vendor.com' ||
  auth.token.email == 'consultant@agency.com'
)"
```

## 🔐 Security Best Practices

### ✅ Do This

1. **Always update BOTH files**:
   - `config/allowedUsers.ts` (client-side check)
   - `database.rules.json` (server-side enforcement)

2. **Use domain restriction** when possible (easier to manage)

3. **Keep lists in sync** between client and server

4. **Test access** with allowed and blocked users

5. **Document who has access** in a separate file

### ❌ Don't Do This

1. ❌ Only update client-side config (not secure!)
2. ❌ Only update database rules (bad UX - users see access denied late)
3. ❌ Use wildcards in email allowlist (use domain instead)
4. ❌ Commit sensitive allowlists to public repos (consider environment variables)

## 🧪 Testing Access Control

### Test Allowed User

1. Sign in with allowed email address
2. Should see app load successfully
3. Should be able to read/write data

### Test Blocked User

1. Sign in with blocked email address
2. Should see "Access denied" message
3. Should be signed out immediately
4. Should NOT be able to access any data

### Test Domain Restriction

1. Sign in with `user@alloweddomain.com` → ✅ Should work
2. Sign in with `user@otherdomain.com` → ❌ Should be blocked

## 🔄 Adding/Removing Users

### Add a User

1. **Edit `config/allowedUsers.ts`**:
   ```typescript
   export const ALLOWED_EMAILS: string[] | null = [
     'existing@example.com',
     'newuser@example.com',  // Add here
   ];
   ```

2. **Edit `database.rules.json`**:
   ```json
   ".read": "auth != null && (
     auth.token.email == 'existing@example.com' ||
     auth.token.email == 'newuser@example.com'  // Add here
   )"
   ```

3. **Rebuild and deploy**:
   ```bash
   npm run deploy
   ```

### Remove a User

1. Remove email from `config/allowedUsers.ts`
2. Remove email from `database.rules.json`
3. Rebuild and deploy
4. User will be signed out on next page load

## 🚨 Troubleshooting

### Issue: User can sign in but gets "Permission denied"

**Cause**: Database rules not updated

**Solution**:
1. Check `database.rules.json` includes the user
2. Redeploy rules: `firebase deploy --only database`
3. User may need to refresh page

### Issue: User sees "Access denied" but should be allowed

**Cause**: Email mismatch (case sensitivity, typos)

**Solution**:
1. Check exact email address (case-insensitive check is implemented)
2. Verify email in Firebase Console → Authentication → Users
3. Ensure email matches exactly in both files

### Issue: Domain restriction not working

**Cause**: Domain format incorrect in rules

**Solution**:
- Use: `auth.token.email.matches(/.*@domain\\.com$/)`
- Note: Domain needs double backslash `\\.` for regex
- Test regex: `.*@domain\.com$`

### Issue: Admin users not getting access

**Cause**: Admin check happens before domain/email check

**Solution**:
- Admins are checked first and should always have access
- Verify `ADMIN_EMAILS` array is configured correctly
- Check email matches exactly

## 📊 Access Control Matrix

| Configuration | Who Can Access |
|--------------|----------------|
| `ALLOWED_EMAILS = null`, `ALLOWED_DOMAIN = null` | All authenticated users (no restriction) |
| `ALLOWED_EMAILS = ['a@x.com']`, `ALLOWED_DOMAIN = null` | Only `a@x.com` |
| `ALLOWED_EMAILS = null`, `ALLOWED_DOMAIN = 'x.com'` | Anyone from `@x.com` |
| `ALLOWED_EMAILS = ['b@y.com']`, `ALLOWED_DOMAIN = 'x.com'` | Anyone from `@x.com` OR `b@y.com` |
| `ADMIN_EMAILS = ['admin@x.com']` | Admin has access regardless of other restrictions |

## 🎯 Recommended Setup by Use Case

### Small Team (2-10 users)
→ **Email allowlist** in `ALLOWED_EMAILS`

### Medium Team (10-50 users)
→ **Domain restriction** with `ALLOWED_DOMAIN`

### Large Organization (50+ users)
→ **Domain restriction** + **Admin list** for super users

### Mixed (Company + External)
→ **Domain restriction** + **Email allowlist** for externals

## 📝 Quick Reference

**Files to edit:**
- `config/allowedUsers.ts` - Client-side access control
- `database.rules.json` - Server-side security enforcement

**After changes:**
```bash
npm run deploy
```

**Verify:**
1. Test with allowed user ✅
2. Test with blocked user ❌
3. Check Firebase Console → Database → Rules

---

**Status**: ✅ Access control is implemented and ready to configure
**Next Step**: Edit `config/allowedUsers.ts` with your allowed users/domain

