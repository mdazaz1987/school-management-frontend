/**
 * Puts a text on the clipboard. False when the browser does not allow it, and then the clipboard still holds
 * what was copied before, so the person has to be told.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Browsers have no clipboard for an address without https: use the old way
  }
  const button = document.activeElement as HTMLElement | null;
  const area = document.createElement('textarea');
  area.value = text;
  area.readOnly = true;
  area.style.position = 'fixed';
  area.style.opacity = '0';
  // Beside the button, because an open dialog takes the focus back from anything outside it
  (button?.parentElement || document.body).appendChild(area);
  try {
    area.select();
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    area.remove();
    button?.focus();
  }
}
