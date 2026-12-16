/** Accept only signed checkout paths from the configured accounting service. */
export function walletCheckoutUrl(raw: unknown, topUpId: unknown, salesUrl: URL, publicOrigin?: string): string | undefined {
  if (typeof raw !== "string" || typeof topUpId !== "string" || !/^[A-Za-z0-9_-]+$/.test(topUpId)) return undefined;
  try {
    const checkout = new URL(raw);
    const trusted = new Set([salesUrl.origin, "https://accounts.angroup.in"]);
    if (publicOrigin) {
      const configured = new URL(publicOrigin);
      if (configured.protocol !== "https:") return undefined;
      trusted.add(configured.origin);
    }
    const parts = checkout.pathname.split("/");
    if (checkout.protocol !== "https:" || !trusted.has(checkout.origin) || checkout.username || checkout.password ||
        parts.length !== 4 || parts[1] !== "wallet-top-up" || parts[2] !== topUpId ||
        !/^[A-Za-z0-9_-]{40,50}$/.test(parts[3]) || checkout.search || checkout.hash) return undefined;
    return checkout.toString();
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
