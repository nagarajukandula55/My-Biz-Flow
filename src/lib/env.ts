/**
 * Central place for reading required environment variables. Reads are
 * lazy (checked when the value is actually used, not at import time) —
 * a partner who never sets CENTRAL_API_URL/CENTRAL_API_KEY should still be
 * able to use every other page; only the actual AN-Accounting sync calls
 * (notifyCentralApiSale, notifyCentralApiBillingInvoice in centralApi.ts)
 * throw, and they catch that themselves and no-op.
 * Once a variable is actually consumed somewhere, its getter here is the
 * only place that should read `process.env` directly for it — don't
 * reach for `process.env.X` ad hoc elsewhere, so there's exactly one
 * place to update if a var is renamed or a default is added.
 *
 * DATABASE_URL is the one exception: Prisma reads it directly via
 * `env("DATABASE_URL")` in prisma/schema.prisma (both the CLI and the
 * generated client require this — Prisma doesn't accept a value threaded
 * through app code), so `env.databaseUrl()` below exists for any
 * non-Prisma code that wants the same value, not as the source of truth.
 */

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${name}. Copy .env.example to .env.local and set it.`
    );
  }
  return value;
}

export const env = {
  superAdminSecret: () => requireEnv("SUPER_ADMIN_SECRET"),
  /** Optional parent-domain cookie scope (e.g. ".mybizflow.in") for the
   * Super Admin session cookie — set on My Biz Flow Admin (which now owns
   * the only real /admin/login) so the cookie it sets is also readable on
   * this app's own domain, keeping the admin-can-view-any-partner bypass
   * in requirePartnerSession.ts working across the two separate
   * deployments. Unset (e.g. on localhost) means a host-only cookie, same
   * as before. */
  adminCookieDomain: () => process.env.ADMIN_COOKIE_DOMAIN || undefined,
  /** Where the separate My Biz Flow Admin app is deployed — src/middleware.ts
   * redirects any /admin/* request here now that this app has no admin
   * pages of its own. Defaults to a placeholder subdomain; set
   * ADMIN_APP_URL once the admin app has a real domain. */
  /**
 * Super Admin application URLs.
 * The first URL is the primary destination.
 * Additional URLs are retained as approved deployment addresses.
 */
  adminAppUrls: () =>
    (process.env.ADMIN_APP_URLS ||
      process.env.ADMIN_APP_URL ||
      "https://mbf.angroup.in")
      .split(",")
      .map((url) => url.trim().replace(/\/+$/, ""))
      .filter(Boolean),
  /** Signing secret for the partner session JWT (src/lib/partnerSession.ts).
   * Required — there is no insecure fallback. Without this set, every
   * partner login/session-check throws rather than silently issuing an
   * unsigned or default-keyed cookie. */
  partnerSessionSecret: () => requireEnv("PARTNER_SESSION_SECRET"),
  databaseUrl: () => requireEnv("DATABASE_URL"),
  centralApiUrl: () => requireEnv("CENTRAL_API_URL"),
  centralApiKey: () => requireEnv("CENTRAL_API_KEY"),
  /** AN-Accounting's wallet (ANy Pay) credit endpoint — full URL, e.g.
   * https://your-an-accounting-app.vercel.app/api/external/wallet. The
   * endpoint selects the credit operation from the request action.
   * Same Bearer key as CENTRAL_API_KEY (Settings -> Sales API in that app
   * authorizes both the sales and wallet APIs for a business). Optional:
   * referral commission crediting just no-ops (logged, reviewable) until
   * this is set, same posture as Razorpay above. */
  centralApiWalletCreditUrl: () => process.env.CENTRAL_API_WALLET_CREDIT_URL,
  /** Same AN-Accounting business, read/withdraw side of the wallet API —
   * e.g. .../api/external/wallet. The current Admin app exposes statement
   * reads on this shared route. Withdrawal requests require a separate
   * endpoint before the withdrawal UI can be enabled. */
  centralApiWalletStatementUrl: () => process.env.CENTRAL_API_WALLET_STATEMENT_URL,
  centralApiWalletWithdrawalUrl: () => process.env.CENTRAL_API_WALLET_WITHDRAWAL_URL,
  /** ANy Pay phase toggles — the wallet code is always present and the
   * wallet page always renders (an empty/zero wallet is harmless to
   * show), but these two gate the money-moving actions so the whole
   * rollout can go live in phases without a code change:
   *   - walletCommissionEnabled: whether a referred partner's first
   *     payment actually queues a referral-commission credit at all.
   *   - walletWithdrawalEnabled: whether a partner/agent can submit a
   *     withdrawal request (crediting can be live while withdrawals
   *     stay off, so balances accrue before cash-out opens up).
   * Both default OFF — explicit opt-in once you're ready for that phase. */
  walletCommissionEnabled: () => process.env.FEATURE_WALLET_COMMISSION === "true",
  walletWithdrawalEnabled: () => process.env.FEATURE_WALLET_WITHDRAWAL === "true",
  /** Payment gateway — optional until a Super Admin/the business owner adds real Razorpay keys
   * (Vercel env vars). Unset returns undefined rather than throwing, so the rest of the app keeps
   * working before the gateway is configured; only the actual checkout/verify calls need it. */
  razorpayKeyId: () => process.env.RAZORPAY_KEY_ID,
  razorpayKeySecret: () => process.env.RAZORPAY_KEY_SECRET,
  razorpayWebhookSecret: () => process.env.RAZORPAY_WEBHOOK_SECRET,
  /** Public key id, exposed to the browser for the Razorpay Checkout widget — same value as RAZORPAY_KEY_ID. */
  razorpayPublicKeyId: () => process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
  /** Optional bearer secret Vercel Cron (or the GitHub Actions workflow that has
   * replaced it — see .github/workflows/cron.yml) sends as `Authorization: Bearer <value>`.
   * Unset means the route runs unauthenticated, e.g. in local dev. */
  cronSecret: () => process.env.CRON_SECRET,
  /** Bearer secret the separate My Biz Flow Admin app uses to call this app's
   * /api/admin/* service routes server-to-server (e.g. triggering a partner-facing
   * transactional email — see /api/admin/send-partner-email). Resend is only ever
   * called from THIS app; the Admin app never sends partner-facing email directly,
   * it only edits the templates (shared EmailTemplate table) and asks this app to
   * send. Same shared-secret convention as TELEGRAM_WEBHOOK_SECRET/CRON_SECRET.
   * Named ADMIN_BRIDGE_SECRET (not ADMIN_SERVICE_SECRET, its original name) —
   * renamed 2026-09-18 after ADMIN_SERVICE_SECRET was confirmed correctly set
   * in Vercel (screenshot-verified: right project, right domain, Production
   * scope, fresh deploy, no CDN caching) yet the running deployment still
   * never saw it, even after a delete+re-add under the same key — a rename
   * sidesteps whatever Vercel-side state was stuck under the old name. */
  adminServiceSecret: () => process.env.ADMIN_BRIDGE_SECRET,
  /** SMS "ping" for Field Force job offers — optional, cost-free by default.
   * Unset means src/lib/sms.ts no-ops (logs only) instead of throwing, same
   * graceful-degradation posture as the Razorpay keys above. */
  smsApiKey: () => process.env.SMS_API_KEY,
  smsSenderId: () => process.env.SMS_SENDER_ID,
  /** Set on a SEPARATE deployment (its own Vercel project/domain, same repo
   * + DB) that should expose ONLY the Field Force Customer/Provider
   * self-serve app — nothing else in My Biz Flow. See src/middleware.ts. */
  fieldForceStandalone: () => process.env.FIELD_FORCE_STANDALONE === "true",
  /** Which partner's Field Force storefront this standalone deployment is
   * for — a dedicated app deployment serves exactly one partner's brand. */
  fieldForcePartnerId: () => process.env.FIELD_FORCE_PARTNER_ID,
  /** Legal entity behind the "My Biz Flow" brand — used ONLY on the platform's
   * own subscription billing documents (the invoices/receipts/checkout screens
   * My Biz Flow issues to partners for their platform subscription charges).
   * Every OTHER invoice in this app (Service Centre, Billing module, etc.) is
   * issued by the partner to their own customer and must NOT show this name —
   * see AGENTS.md / the Service Centre & Billing scope notes.
   * Confirmed (2026-09-18, owner): "AN Group" is the correct legal/GSTIN-
   * holding entity name; "My Biz Flow" is its registered brand/trade name
   * on that same GST registration — the "My Biz Flow — a unit of AN Group"
   * pattern this drives is a standard, compliant way to show a trade name
   * alongside the GSTIN-holding legal name. */
  platformLegalEntityName: () => process.env.PLATFORM_LEGAL_ENTITY_NAME || "AN Group",
  /** Cloudinary — Service Centre before/after job photos, KYC docs, signed agreements
   * (beforePhotos/afterPhotos/kycDocRef/agreementDocRef fields in
   * src/lib/sample-data/service-centre*.ts). No SDK installed and no upload route wired up
   * yet; these getters are placeholders ahead of that follow-up work, ported from AN-CRM. */
  cloudinaryCloudName: () => process.env.CLOUDINARY_CLOUD_NAME,
  cloudinaryApiKey: () => process.env.CLOUDINARY_API_KEY,
  cloudinaryApiSecret: () => process.env.CLOUDINARY_API_SECRET,
  /** Resend — transactional email for platform-to-partner messages, password resets, OTPs and module events. The sender is implemented in src/lib/email.ts and src/lib/email/*.ts; unset credentials log instead of sending so local development remains safe. */
  resendApiKey: () => process.env.RESEND_API_KEY,
  resendFrom: () => process.env.RESEND_FROM,
  /** Web push (VAPID) — job/workorder notifications, ported from AN-CRM. No web-push SDK
   * installed yet; placeholder ahead of that follow-up. */
  vapidPublicKey: () => process.env.VAPID_PUBLIC_KEY,
  vapidPrivateKey: () => process.env.VAPID_PRIVATE_KEY,
  vapidSubject: () => process.env.VAPID_SUBJECT,
  /** WhatsApp Business/Cloud API — sending is implemented in src/lib/whatsapp.ts
   * (used by the Telecalling module's template messages, src/lib/telecalling/messaging.ts),
   * same graceful-degradation posture as sms.ts: unset means it logs instead of sending.
   * phoneNumberId/accessToken are from the Meta developer dashboard (WhatsApp > API Setup);
   * verifyToken is an arbitrary secret you choose and register with Meta for webhook
   * verification (no inbound webhook route exists yet — outbound sending only so far). */
  whatsappBusinessPhoneNumberId: () => process.env.WHATSAPP_BUSINESS_PHONE_NUMBER_ID,
  whatsappAccessToken: () => process.env.WHATSAPP_ACCESS_TOKEN,
  whatsappVerifyToken: () => process.env.WHATSAPP_VERIFY_TOKEN,
  /** Name/language of the Meta-approved WhatsApp AUTHENTICATION-category
   * template used to deliver login OTP codes (see src/lib/whatsappOtp.ts) —
   * a login OTP is a cold send (the partner/customer hasn't messaged this
   * WhatsApp number first), so it can only go out as an approved template,
   * never sendWhatsAppMessage's free-form text. Create this template in
   * Meta Business Manager > WhatsApp Manager > Message Templates, category
   * "Authentication", with a single body variable for the code (Meta's
   * built-in one-time-passcode template wizard produces exactly this
   * shape). Unset means requestPartnerLoginOtp/requestCustomerLoginOtp
   * no-op (same graceful-degradation posture as the rest of whatsapp.ts).
   */
  whatsappOtpTemplateName: () => process.env.WHATSAPP_OTP_TEMPLATE_NAME,
  whatsappOtpTemplateLang: () => process.env.WHATSAPP_OTP_TEMPLATE_LANG || "en_US",
  /** Telegram bot token (see src/lib/telegram.ts) — per-partner chatId/alert-type settings
   * are real and persisted (TelegramSettings), but actual delivery needs a real bot token,
   * which isn't set up here yet; unset means sendPartnerTelegramAlert() logs instead of
   * sending, same graceful-degradation posture as sms.ts. From @BotFather on Telegram. */
  telegramBotToken: () => process.env.TELEGRAM_BOT_TOKEN,
  /** Bot's own @username (no leading @), e.g. "MyBizFlowAlertsBot" — the token alone doesn't
   * tell you the bot's handle, and the "Connect Telegram" deep link
   * (https://t.me/<username>?start=<partnerId>) needs it. Set from @BotFather ("/mybots" ->
   * your bot -> shows its @username). Unset means the Connect button on the Telegram Alerts
   * page can't render a real link yet. */
  telegramBotUsername: () => process.env.TELEGRAM_BOT_USERNAME,
  /** Shared secret registered as `secret_token` on Telegram's setWebhook call — Telegram
   * echoes it back as the `X-Telegram-Bot-Api-Secret-Token` header on every webhook POST
   * (see src/app/api/telegram/webhook/route.ts), which is this route's ONLY verification
   * that a request genuinely came from Telegram (Telegram doesn't sign webhook bodies the
   * way Razorpay does). Unset means the webhook rejects every request — set this to any
   * random string and pass the SAME value as `secret_token` in the setWebhook call below. */
  telegramWebhookSecret: () => process.env.TELEGRAM_WEBHOOK_SECRET,
  /** MY BIZ FLOW's OWN ops Telegram chat (a Super Admin's DM or an internal
   * ops group with the bot added) — where platform-facing alerts go, e.g.
   * "new_partner_application" (see telegramTemplateDefs.ts): nobody's own
   * Partner.chatId applies since no Partner even exists for that event yet.
   * Uses sendRawTelegramMessage() directly (src/lib/telegram.ts), bypassing
   * per-partner TelegramSettings routing entirely. Unset means these ops
   * alerts silently no-op, same graceful-degradation posture as every other
   * Telegram send here. */
  telegramOpsChatId: () => process.env.TELEGRAM_OPS_CHAT_ID,
  /** Extra admin chat ids (personal DMs, additional staff) that get full
   * admin command access (/sendreport, /announce, /status) and every ops
   * notification ALONGSIDE the main ops group (TELEGRAM_OPS_CHAT_ID /
   * platformSettings.opsChatId) — not a replacement for it. Comma-separated,
   * e.g. "123456789,987654321". See getAdminChatIds() in platformSettings.ts,
   * which is what actually combines this with the main ops chat id. */
  telegramAdminChatIds: () =>
    (process.env.TELEGRAM_ADMIN_CHAT_IDS || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  /** Platform Super Admin's own WhatsApp number for partners reaching MY BIZ FLOW support
   * (the support-ticket widget's "message us on WhatsApp" link — see
   * src/components/SupportWidget.tsx). NOT a partner's own supportHotline (that's the
   * partner's number shown to THEIR customers, stored per-partner on Partner.supportHotline) —
   * this is the one platform-wide number partners message when they need help from us.
   * Digits only, with country code, no "+" or spaces (e.g. "919876543210"), matching the
   * wa.me deep-link format. Unset means the widget hides the WhatsApp button. */
  platformSupportWhatsappNumber: () => process.env.PLATFORM_SUPPORT_WHATSAPP_NUMBER,
  /** Google OAuth (Sign in with Google on /login — src/app/api/auth/google/*).
   * From the Google Cloud Console (APIs & Services > Credentials > OAuth
   * client ID, type "Web application"). Both optional: unset means the
   * "Sign in with Google" button doesn't render (see googleOAuthConfigured()
   * below) rather than linking to a route that would 500. redirect_uri
   * registered on that OAuth client must exactly match
   * `${NEXT_PUBLIC_SITE_URL}/api/auth/google/callback`. */
  googleClientId: () => process.env.GOOGLE_CLIENT_ID,
  googleClientSecret: () => process.env.GOOGLE_CLIENT_SECRET,
  /** Bot's own @username (no leading @) for the Telegram Login Widget on
   * /login (see telegram-widget.js docs) — distinct helper name from
   * telegramBotUsername() above (the existing "Connect Telegram" deep-link
   * one) even though it may hold the same value, since a partner could in
   * principle run a different bot for login vs. notifications. Unset means
   * the widget doesn't render. */
  telegramLoginBotUsername: () => process.env.TELEGRAM_LOGIN_BOT_USERNAME || process.env.TELEGRAM_BOT_USERNAME,
  /** Numeric bot id for Telegram's `Telegram.Login.auth({bot_id, ...})` JS
   * API — used to render a fully custom (e.g. circular icon) login button
   * instead of Telegram's own pre-rendered widget, which only offers
   * large/medium/small sizes with a baked-in text label and no icon-only
   * mode. A bot token is always formatted "<numeric id>:<hash>", so this
   * is derived from the existing TELEGRAM_BOT_TOKEN rather than needing a
   * new env var. */
  telegramLoginBotId: () => process.env.TELEGRAM_BOT_TOKEN?.split(":")[0],
};

/** True only when both Google OAuth env vars are set — gates rendering the
 * "Sign in with Google" button so it never links to a route that would 500. */
export function googleOAuthConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

/** True only when a bot token is set (reused from the existing Telegram
 * notification integration, TELEGRAM_BOT_TOKEN) — gates rendering the
 * Telegram login button. The button's own Telegram.Login.auth() call only
 * needs the numeric bot id (derived from the token, see
 * env.telegramLoginBotId), and the callback route needs the same token to
 * verify the payload hash — one env var covers both, no separate username
 * needed since this button is fully custom rather than Telegram's widget. */
export function telegramLoginConfigured(): boolean {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN);
}

/** True only when WhatsApp sending AND the login OTP template are all
 * configured — gates rendering the "Login with WhatsApp OTP" tab on
 * /login so it never offers a method that would just silently fail to
 * send. */
export function whatsappOtpLoginConfigured(): boolean {
  return Boolean(
    process.env.WHATSAPP_BUSINESS_PHONE_NUMBER_ID &&
      process.env.WHATSAPP_ACCESS_TOKEN &&
      process.env.WHATSAPP_OTP_TEMPLATE_NAME
  );
}

