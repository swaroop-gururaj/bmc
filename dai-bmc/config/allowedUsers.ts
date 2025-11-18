/**
 * User Access Control Configuration
 * 
 * Configure who can access the application by email address or domain.
 * 
 * IMPORTANT: After updating this file, you must:
 * 1. Rebuild: npm run build
 * 2. Redeploy database rules: firebase deploy --only database
 * 3. Redeploy hosting: firebase deploy --only hosting
 */

/**
 * Option 1: Allowlist specific email addresses
 * Set to null to disable, or provide an array of allowed email addresses
 */
export const ALLOWED_EMAILS: string[] | null = [
  // Add allowed email addresses here, e.g.:
  'swaroop@democritus-ai.com',
  'ninad@democritus-ai.com',
  'siddharth@democritus-ai.com'
  // 'user2@example.com',
  // 'admin@yourcompany.com'
];

/**
 * Option 2: Restrict to a specific Google Workspace domain
 * Set to null to allow any domain, or provide your domain (e.g., 'yourcompany.com')
 * Note: Do NOT include '@' symbol - just the domain name
 */
export const ALLOWED_DOMAIN: string | null = null;
// Example: 'yourcompany.com'

/**
 * Option 3: Allow admin users (in addition to allowlist/domain)
 * Set to null to disable, or provide an array of admin email addresses
 * Admins can access regardless of allowlist/domain restrictions
 */
export const ADMIN_EMAILS: string[] | null = [
  // Add admin email addresses here, e.g.:
  // 'admin@yourcompany.com',
  // 'owner@yourcompany.com',
];

/**
 * Check if a user email is allowed to access the application
 * 
 * @param email - User's email address
 * @returns true if user is allowed, false otherwise
 */
export const isUserAllowed = (email: string | null | undefined): boolean => {
  if (!email) return false;

  const emailLower = email.toLowerCase();

  // Check if user is an admin (admins always allowed)
  if (ADMIN_EMAILS && ADMIN_EMAILS.length > 0) {
    const adminEmailsLower = ADMIN_EMAILS.map(e => e.toLowerCase());
    if (adminEmailsLower.includes(emailLower)) {
      return true;
    }
  }

  // Check domain restriction
  if (ALLOWED_DOMAIN) {
    const domainLower = ALLOWED_DOMAIN.toLowerCase().replace('@', '');
    const emailDomain = emailLower.split('@')[1];
    if (emailDomain === domainLower) {
      return true;
    }
  }

  // Check email allowlist
  if (ALLOWED_EMAILS && ALLOWED_EMAILS.length > 0) {
    const allowedEmailsLower = ALLOWED_EMAILS.map(e => e.toLowerCase());
    if (allowedEmailsLower.includes(emailLower)) {
      return true;
    }
  }

  // If no restrictions are configured, allow all authenticated users
  if (!ALLOWED_DOMAIN && (!ALLOWED_EMAILS || ALLOWED_EMAILS.length === 0)) {
    return true;
  }

  // User is not allowed
  return false;
};

/**
 * Get the domain from an email address
 */
export const getEmailDomain = (email: string): string | null => {
  const parts = email.split('@');
  return parts.length === 2 ? parts[1].toLowerCase() : null;
};

/**
 * Check if domain restriction is enabled
 */
export const isDomainRestricted = (): boolean => {
  return ALLOWED_DOMAIN !== null && ALLOWED_DOMAIN !== '';
};

/**
 * Check if email allowlist is enabled
 */
export const isEmailAllowlistEnabled = (): boolean => {
  return ALLOWED_EMAILS !== null && ALLOWED_EMAILS.length > 0;
};

