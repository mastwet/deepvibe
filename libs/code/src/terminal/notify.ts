/**
 * Light terminal notification (bell or OSC 777 when supported).
 */
export function notifyTerminal(title: string, body?: string): void {
  if (!process.stdout.isTTY) return;

  const label = body ? `${title}: ${body}` : title;
  const escaped = label.replace(/\\/g, "\\\\").replace(/"/g, '\\"');

  if (process.env.TERM_PROGRAM === "Apple_Terminal" || process.env.TERM_PROGRAM === "iTerm.app") {
    process.stdout.write(`\x1b]777;notify;${escaped}\x07`);
    return;
  }

  process.stdout.write("\x07");
}
