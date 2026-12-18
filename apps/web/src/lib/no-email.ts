/**
 * Accounts created without an email (first-run setup) get a placeholder in the reserved `.invalid`
 * domain (RFC 2606), because the auth schema needs a unique email. Never send mail to it; show "No email".
 */
export const NO_EMAIL_DOMAIN = "no-email.invalid";
export const placeholderEmail = (username: string) => `${username.toLowerCase()}@${NO_EMAIL_DOMAIN}`;
export const hasRealEmail = (email: string) => !email.toLowerCase().endsWith(`@${NO_EMAIL_DOMAIN}`);
