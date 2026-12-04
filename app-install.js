(() => {
  if (!/^https?:$/.test(location.protocol)) return;
  const button = document.getElementById("installApp");
  const help = document.getElementById("installHelp");
  const standalone = matchMedia("(display-mode: standalone)");
  let prompt = null;

  if (!standalone.matches && !navigator.standalone) button.hidden = false;
  addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    prompt = event;
    if (!standalone.matches) button.hidden = false;
  });
  addEventListener("appinstalled", () => {
    prompt = null;
    button.hidden = true;
    help.hidden = true;
  });
  button.addEventListener("click", async () => {
    if (prompt) {
      const request = prompt;
      prompt = null;
      try {
        const { outcome } = await request.prompt();
        if (outcome === "accepted") button.hidden = true;
        return;
      } catch {}
    }
    const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    help.textContent = apple ? "In Safari, tap Share, then Add to Home Screen. Turn on Open as Web App if shown."
      : "Open your browser menu and choose Install app or Add to Home screen.";
    help.hidden = false;
  });

  if (window.isSecureContext && "serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
})();
