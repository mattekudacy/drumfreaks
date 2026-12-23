/** Play each recording while it is in view, unless the visitor paused it or prefers less motion. */
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

for (const clip of document.querySelectorAll<HTMLElement>(".clip")) {
  const video = clip.querySelector("video")!;
  const button = clip.querySelector("button")!;
  const label = video.getAttribute("aria-label");
  let wanted = !calm;
  const play = () => void video.play().catch(() => {}); // refused, for example, in low-power mode
  const show = () => {
    clip.classList.toggle("playing", !video.paused);
    button.setAttribute("aria-label", `${video.paused ? "Play" : "Pause"} the recording: ${label}`);
  };
  video.muted = true;
  video.addEventListener("play", show);
  video.addEventListener("pause", show);
  button.addEventListener("click", () => {
    wanted = video.paused;
    if (wanted) play();
    else video.pause();
  });
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && wanted) play();
    else if (!entry.isIntersecting) video.pause();
  }, { threshold: 0.35 }).observe(video);
}
