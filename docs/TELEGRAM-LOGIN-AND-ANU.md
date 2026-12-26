# Telegram login and ANu

## Redirect login

For login without the external widget script, open the bot in BotFather's
Login Widget settings. Register the website origin and exact callback URL,
for example `https://www.mybizflow.in` and
`https://www.mybizflow.in/api/auth/telegram/callback`.
Set `TELEGRAM_OIDC_CLIENT_ID` and `TELEGRAM_OIDC_CLIENT_SECRET` to the
values shown there, and set `NEXT_PUBLIC_SITE_URL` to the same origin.
These credentials are separate from the bot token. Redeploy after setting
them. The redirect flow uses PKCE, state, nonce and signed ID-token validation.
The legacy widget remains available when only the bot token is configured.

Apply the Telegram identity migration before linking accounts. Password
login uses an explicit account selection and does not require the new
identity column to read a partner. If a login still fails, inspect the
server's `[partner-login]` log and database connectivity.

Set `TELEGRAM_BOT_TOKEN` in the server environment. In @BotFather, use
`/setdomain` for the same bot and the exact public login hostname. Telegram
documents this requirement for the legacy widget used here.

After deploying the Prisma migration, owners sign in with their existing
password and open Settings → Telegram login to verify and link their personal
Telegram identity. Existing notification chats do not grant login access.
Group chats cannot be used for owner login.

ANu support requires `TELEGRAM_WEBHOOK_SECRET` and a webhook registered at
`https://<public-host>/api/telegram/webhook` with the same secret as Telegram's
`secret_token`. Configure the ops chat or admin chat IDs in the existing
Telegram settings. Inspect Telegram's `getWebhookInfo` for delivery errors.
Reply directly to the ticket's message in the configured chat so the webhook
can identify the ticket. The ANu widget refreshes when opened, when the tab
regains focus, or when Refresh is selected.

If an external bot sends the reply, Telegram normally filters bot messages.
Check Telegram's Bot-to-Bot Communication Mode and group privacy settings
for the applicable chat. Test with a human admin reply first. See
https://core.telegram.org/api/bots/bot-to-bot for the supported cases.

The AN Logistics integration requires the HTTPS `AN_LOGISTICS_URL` and the
same server-side secret in `AN_LOGISTICS_INTEGRATION_KEY` here and
`MY_BIZ_FLOW_INTEGRATION_KEY` in AN Logistics. Deploy both apps and their
migrations, then verify activation, booking, tracking, documents and invoices
with two separate partner accounts.
