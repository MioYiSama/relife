/** Export the supplied 540×720 poster as a 1080×1440 PNG. */
export async function savePoster(node: HTMLElement, filename = "Re-LIFE.png"): Promise<void> {
  // Keep the poster renderer out of ordinary title/play downloads.
  const { createContext, destroyContext, domToPng } = await import("modern-screenshot");
  const document = node.ownerDocument;
  await document.fonts.ready;
  const context = await createContext(node, { scale: 2 });
  const sandbox = document.createElement("iframe");
  sandbox.setAttribute("aria-hidden", "true");
  sandbox.style.cssText = "position:fixed;width:0;height:0;visibility:hidden;pointer-events:none";
  document.body.append(sandbox);
  context.sandbox = sandbox;
  try {
    // Some Chromium versions reject the iframe realm's native method. The
    // owner realm can compute styles for the same blank-document elements.
    const owner = document.defaultView!;
    sandbox.contentWindow!.getComputedStyle = owner.getComputedStyle.bind(owner);
    const dataUrl = await domToPng(context);
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
  } finally {
    destroyContext(context);
  }
}
