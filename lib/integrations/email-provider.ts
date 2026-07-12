import "server-only";

export type EmailMessage = {
  to: string;
  subject: string;
  body: string;
};

export type EmailSendResult = { ok: boolean; error?: string };

/** Contract for custom transactional email delivery — alert notifications
 * (Sprint 9) only. Supabase Auth's own confirmation/password-reset emails are
 * a separate, already-functional system (Supabase's built-in mailer) and are
 * unaffected by this provider either way. */
export interface EmailProvider {
  readonly id: string;
  isConfigured(): boolean;
  send(message: EmailMessage): Promise<EmailSendResult>;
}

/** Active provider while SMTP credentials are unset. Never silently drops a
 * send — returns a clear failure so calling code can surface it. */
class UnavailableEmailProvider implements EmailProvider {
  readonly id = "unavailable";

  isConfigured(): boolean {
    return false;
  }

  async send(): Promise<EmailSendResult> {
    return { ok: false, error: "Email delivery is not configured (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD are required)." };
  }
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD);
}

export function getEmailProvider(): EmailProvider {
  return new UnavailableEmailProvider();
}
