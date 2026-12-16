/** Preserve the quoted gross when the taxable rate rounds to paise. */
export function anyPayInclusiveLines(description: string, amount: number, gstRatePercent: number, hsnCode: string) {
  const gross = Math.round(amount * 100);
  let taxable = Math.round(gross / (1 + gstRatePercent / 100));
  const total = (n: number) => n + Math.round(n * gstRatePercent / 100);
  while (total(taxable) > gross && taxable > 0) taxable--;
  const remainder = gross - total(taxable);
  const lines = [{ description, hsnCode, quantity: 1, rate: taxable / 100, gstRatePercent }];
  if (remainder) lines.push({ description: "Rounding adjustment", hsnCode: "", quantity: 1, rate: remainder / 100, gstRatePercent: 0 });
  return lines;
}
