let deferredInstall = null;
const instBtn = document.getElementById("inst");
addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredInstall = e;
  instBtn.hidden = false;
});
instBtn.addEventListener("click", async () => {
  if (!deferredInstall) return;
  deferredInstall.prompt();
  await deferredInstall.userChoice;
  deferredInstall = null;
  instBtn.hidden = true;
});
addEventListener("appinstalled", () => {
  instBtn.hidden = true;
});
