import Link from "@/components/NoPrefetchLink";
import { AppShell } from "@/components/AppShell";
import { TelegramLoginWidget } from "@/app/login/TelegramLoginWidget";
import { getSessionPartnerId } from "@/lib/requirePartnerSession";
import { prisma } from "@/lib/prisma";
import { env, telegramLoginConfigured } from "@/lib/env";
import { setTelegramLoginIdentity } from "@/lib/telegramLoginActions";
import { telegramOidcConfigured } from "@/lib/telegramOidc";

export const dynamic = "force-dynamic";
export default async function TelegramLoginSettings({ params }: { params: Promise<{ partnerId: string }> }) {
  const { partnerId } = await params;
  if (await getSessionPartnerId() !== partnerId) return <AppShell topbarTitle="Telegram login"><p>Sign in as the partner owner.</p></AppShell>;
  const partner = await prisma.partner.findUnique({ where: { id: partnerId }, select: { telegramLoginUserId: true } });
  const botId = env.telegramLoginBotId();
  return <AppShell topbarTitle="Telegram login"><section className="card space-y-3 p-5">
    <h1 className="text-xl font-bold">Telegram login</h1>
    <p>Link your personal Telegram account to sign in. Notification chats and groups remain separate.</p>
    {partner?.telegramLoginUserId ? <><p>Telegram login is linked.</p>
      <form action={async () => { "use server"; await setTelegramLoginIdentity(null); }}><button className="btn-outline">Remove Telegram login</button></form></> :
      telegramOidcConfigured() ? <a className="btn-outline" href="/api/auth/telegram/start?mode=link">Verify and link Telegram</a> :
      telegramLoginConfigured() && botId ? <><p>Select the Telegram button to verify your account.</p><TelegramLoginWidget botId={botId} mode="link"/></> :
      <p role="alert">Telegram login is not configured. Contact your administrator.</p>}
    <Link href={"/partner/" + partnerId + "/settings"} className="btn-outline">Back to settings</Link>
  </section></AppShell>;
}
