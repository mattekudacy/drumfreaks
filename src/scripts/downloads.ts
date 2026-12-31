/** Point each button at the newest release's file, and pick the visitor's system. */
import { DOWNLOADS, REPO } from "../site";
import { highlights } from "./notes";

const buttons = [...document.querySelectorAll<HTMLAnchorElement>("[data-file]")];
const main = document.querySelector<HTMLAnchorElement>("#get");

const agent = navigator.userAgent;
const phone = /Android|iPhone|iPad|Mobile/.test(agent) || (/Mac/.test(agent) && navigator.maxTouchPoints > 1);
// A browser doesn't say which processor a Mac has, so a Mac gets sent to the list.
const mine = phone ? undefined : DOWNLOADS.find((d) => (/Windows/.test(agent) ? d.id === "windows" : /Linux/.test(agent) && d.id === "linux"));
if (main) {
  if (mine) main.textContent = `Download for ${mine.name}`;
  else if (!phone && /Mac/.test(agent)) main.textContent = "Download for Mac";
}

try {
  const reply = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`);
  if (reply.status === 404) {
    document.querySelector<HTMLElement>("#unreleased")!.hidden = false;
    if (main) main.textContent = "How to get it"; // nothing to download yet
  } else if (reply.ok) {
    const release: { tag_name: string; body: string | null; html_url: string; assets: { name: string; size: number; browser_download_url: string }[] } = await reply.json();
    for (const button of buttons) {
      const asset = release.assets.find((a) => a.name === button.dataset.file);
      if (!asset) continue;
      button.href = asset.browser_download_url;
      button.closest("li")!.querySelector(".size")!.textContent = `, ${Math.round(asset.size / 1e6)} MB`;
      if (main && button.dataset.file === mine?.file) main.href = asset.browser_download_url;
    }
    const version = release.tag_name.replace(/^v/, "");
    document.querySelector("#version")!.textContent = `Version ${version}. `;

    const changes = highlights(release.body ?? "");
    if (changes.length) {
      document.querySelector("#news-version")!.textContent = version;
      document.querySelector("#news-list")!.replaceChildren(
        ...changes.map((words) => Object.assign(document.createElement("li"), { textContent: words })),
      );
      document.querySelector<HTMLAnchorElement>("#news-link")!.href = release.html_url;
      document.querySelector<HTMLElement>("#news")!.hidden = false;
    }
  }
} catch {
  // Offline or rate-limited: the buttons still lead to the releases page.
}
