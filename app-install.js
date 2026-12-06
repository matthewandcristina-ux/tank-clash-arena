(() => {
  if (!/^https?:$/.test(location.protocol)) return;
  const button = document.getElementById("installApp");
  const help = document.getElementById("installHelp");
  const standalone = matchMedia("(display-mode: standalone)");
  const updateButton = document.getElementById("checkUpdates");
  const updateStatus = document.getElementById("updateStatus");
  const build = document.querySelector('meta[name="tank-clash-build"]')?.content || "current";
  const signature = (doc) => JSON.stringify([
    doc.querySelector('meta[name="tank-clash-build"]')?.content,
    [...doc.querySelectorAll("style")].map((style) => style.textContent),
    [...doc.scripts].map((script) => [script.getAttribute("src"), script.textContent])
  ]);
  const loadedSignature = signature(document);
  let checking = false;
  let lastCheck = 0;
  let registration = null;
  let prompt = null;

  function saveBeforeReload() {
    for (const name of ["saveAccounts", "saveSelectedAccountIds", "saveProgress", "saveAirBrains"]) {
      try { window[name]?.(); } catch {}
    }
  }

  async function checkForUpdate(manual = false) {
    if (checking || document.hidden || (!manual && Date.now() - lastCheck < 1500)) return;
    checking = true;
    lastCheck = Date.now();
    if (updateButton) updateButton.disabled = true;
    if (manual && updateStatus) updateStatus.textContent = "Checking for updates...";
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      registration?.update().catch(() => {});
      const url = new URL("./", location.href);
      url.searchParams.set("check", String(Date.now()));
      const response = await fetch(url, { cache: "no-store", signal: controller.signal });
      if (!response.ok) throw new Error("Update check failed");
      const latest = new DOMParser().parseFromString(await response.text(), "text/html");
      if (latest.title !== "Tank Clash Arena" || !latest.querySelector("canvas")) throw new Error("Invalid game page");
      const latestSignature = signature(latest);
      if (latestSignature === loadedSignature) {
        if (updateStatus) updateStatus.textContent = `Build ${build} / Up to date`;
        return;
      }
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(latestSignature));
      const release = [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("").slice(0, 16);
      const destination = new URL(location.href);
      // A unique navigation bypasses an older worker or HTTP cache without erasing saves.
      if (!manual && destination.searchParams.get("update") === release) {
        if (updateStatus) updateStatus.textContent = "Update available. Try Check for Updates again.";
        return;
      }
      saveBeforeReload();
      destination.searchParams.set("update", release);
      destination.searchParams.delete("check");
      if (manual) destination.searchParams.set("reload", String(Date.now()));
      location.replace(destination.href);
    } catch {
      if (updateStatus) updateStatus.textContent = `Build ${build} / ${navigator.onLine ? "Update check unavailable" : "Offline"}`;
    } finally {
      clearTimeout(timeout);
      checking = false;
      if (updateButton) updateButton.disabled = false;
    }
  }

  updateButton?.addEventListener("click", () => checkForUpdate(true));
  addEventListener("pagehide", saveBeforeReload);
  addEventListener("pageshow", (event) => { if (event.persisted) checkForUpdate(); });
  addEventListener("visibilitychange", () => { if (!document.hidden) checkForUpdate(); });
  addEventListener("online", () => checkForUpdate());
  setTimeout(() => checkForUpdate(), 1000);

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
    navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).then((worker) => {
      registration = worker;
    }).catch(() => {});
  }
})();
