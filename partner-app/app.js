const HOST_ORIGIN = "http://localhost:3000";
const status = document.getElementById("status");
let initialized = false;

window.addEventListener("message", event => {
    if (event.source !== window.parent || event.origin !== HOST_ORIGIN) return;

    switch (event.data?.type) {
        case "INIT":
            if (initialized) return;
            initialized = true;
            setTimeout(() => {
                status.textContent = "Игра готова";
                window.parent.postMessage({ type: "GAME_READY" }, HOST_ORIGIN);
            }, 1500);
            break;
        case "FOCUS_GRANTED":
            status.textContent = "Управление передано игре";
            break;
    }
});

document.getElementById("exit").addEventListener("click", () => {
    window.parent.postMessage({ type: "GAME_CLOSE" }, HOST_ORIGIN);
});
