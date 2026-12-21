// Convert the catalog's older fixed-width field blocks for mobile Telegram.
// Preserve free-form preformatted blocks that do not contain labelled fields.
export function compactTelegramTemplate(body: string): string {
  return body.replace(/<pre>\s*([\s\S]*?)\s*<\/pre>/g, (original, contents: string) => {
    const lines = contents.trim().split("\n").map(line => line.trim()).filter(Boolean);
    if (lines.length === 1 && /^\{\{\w+\}\}$/.test(lines[0])) return `<code>${lines[0]}</code>`;
    const fields = lines.map(line => /^(.*?) {2,}(.+)$/.exec(line));
    if (!fields.length || fields.some(field => !field)) return original;
    return fields.map(field => `<b>${field![1]}</b> · ${field![2]}`).join("\n");
  });
}
