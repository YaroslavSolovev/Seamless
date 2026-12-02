import "../launcher-module/game-launcher.js";

const button = document.getElementById("launchGame");
const partnerUrl = new URL("http://localhost:3001/");
const partnerPort = new URLSearchParams(location.search).get("partnerPort") ?? "";
if (/^\d{1,5}$/.test(partnerPort) && Number(partnerPort) > 0 && Number(partnerPort) <= 65535) {
    partnerUrl.port = partnerPort;
}

button.addEventListener("click", () => {
    if (document.querySelector("game-launcher")) return;

    const launcher = document.createElement("game-launcher");
    launcher.setAttribute("src", partnerUrl.href);
    launcher.setAttribute("token", "demo-user-token");
    launcher.setAttribute("lang", "ru");
    launcher.setAttribute("theme", "light");
    button.focus({ preventScroll: true });
    document.body.append(launcher);
});
