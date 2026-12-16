/** The authenticated Accounting response supplies the signed path. Never navigate to its host. */
export function walletCheckoutUrl(raw: unknown, topUpId: unknown, salesUrl: URL, publicOrigin?: string): string | undefined {
  if (typeof raw !== "string" || typeof topUpId !== "string" || !/^[A-Za-z0-9_-]+$/.test(topUpId)) return undefined;
  try {
    const returned = new URL(raw);
    const parts = returned.pathname.split("/");
    if (parts.length !== 4 || parts[1] !== "wallet-top-up" || parts[2] !== topUpId ||
        !/^[A-Za-z0-9_-]{40,50}$/.test(parts[3])) return undefined;
    const origin = publicOrigin
      ? new URL(publicOrigin)
      : new URL(salesUrl.hostname.endsWith(".vercel.app") ? "https://accounts.angroup.in" : salesUrl.origin);
    if (origin.protocol !== "https:" || origin.username || origin.password) return undefined;
    return new URL("/wallet-top-up/" + topUpId + "/" + parts[3], origin.origin).toString();
  } catch { return undefined; }
}

export function topUpServiceError(status: number, error: unknown): string {
  const message = typeof error === "string" ? error : "";
  if (status === 401 || status === 403 && !/disabled/i.test(message))
    return "Accounting could not authorize ANy Pay. Ask the administrator to check the Sales API connection.";
  if (status === 403 && /disabled/i.test(message))
    return "Wallet purchases are disabled in Accounting. Enable them in Settings → ANy Pay wallet.";
  if (status === 409 && /UPI/i.test(message))
    return "The merchant UPI ID is missing in Accounting. Save it in ANy Pay settings.";
  if (status === 503 && /public URL/i.test(message))
    return "Accounting's public checkout URL is not configured.";
  if (status === 429) return "Too many top-up requests. Please wait and retry.";
  return "Accounting could not create the top-up. Retry with the same request or contact Accounts.";
}
