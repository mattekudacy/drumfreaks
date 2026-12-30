/** Everything you are likely to change lives here. */
export const REPO = "mattekudacy/dtx-python";
export const RELEASES = `https://github.com/${REPO}/releases`;

/** The trailer on the page. Put another file in public/media and name it here. */
export const TRAILER = { video: "media/trailer.mp4", poster: "media/trailer.webp" };

/** File names must match .github/workflows/installers.yml in the game's repo. */
export const DOWNLOADS = [
  {
    id: "windows",
    name: "Windows",
    needs: "64-bit installer",
    file: "DrumFreaks-windows-x64-setup.exe",
    steps: "If you see “Windows protected your PC”, choose More info, then Run anyway.",
  },
  {
    id: "mac-arm",
    name: "Mac with Apple silicon",
    needs: "M1 or newer, not yet tried on a real Mac",
    file: "DrumFreaks-macos-arm64.dmg",
    steps: "Drag it to Applications and open it. If macOS blocks it, go to System Settings, Privacy & Security, and choose Open Anyway.",
  },
  {
    id: "mac-intel",
    name: "Mac with Intel",
    needs: "Intel processor",
    file: "DrumFreaks-macos-x64.dmg",
    steps: "Drag it to Applications and open it. If macOS blocks it, go to System Settings, Privacy & Security, and choose Open Anyway.",
  },
  {
    id: "linux",
    name: "Linux",
    needs: "x86_64 AppImage",
    file: "DrumFreaks-linux-x86_64.AppImage",
    steps: "In the file’s properties, allow it to run as a program. Then double-click it.",
  },
];
