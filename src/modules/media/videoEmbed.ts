/**
 * Zamienia link wideo (zweryfikowany już przez `videoEmbedUrlSchema`) na
 * bezpieczny adres do osadzenia w `<iframe>`. Działa tylko dla zamkniętej
 * listy dozwolonych serwisów (prompt.md pkt 9 — "legalne osadzanie filmów").
 */
export function getVideoEmbedSrc(videoUrl: string): string | null {
  let url: URL;
  try {
    url = new URL(videoUrl);
  } catch {
    return null;
  }

  if (url.hostname === "youtu.be") {
    const id = url.pathname.replace("/", "");
    return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
  }

  if (url.hostname.endsWith("youtube.com")) {
    const id = url.searchParams.get("v");
    return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
  }

  if (url.hostname === "vimeo.com" || url.hostname === "player.vimeo.com") {
    const id = url.pathname.split("/").filter(Boolean).pop();
    return id ? `https://player.vimeo.com/video/${id}` : null;
  }

  if (url.hostname === "www.facebook.com" || url.hostname === "fb.watch") {
    return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(videoUrl)}&show_text=false`;
  }

  return null;
}
