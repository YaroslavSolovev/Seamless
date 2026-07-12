import "../launcher-module/game-launcher.js";
const button = 
document.getElementById(
    "launchGame"
);
button.addEventListener(
    "click",
    () => {
        const launcher =
            document.createElement(
                "game-launcher"
            );
        launcher.setAttribute(
            "src",
            "http://localhost:3001"
        );
        /*
            доп параметры,которые можно передать игре
        */
        launcher.setAttribute(
            "token",
            "demo-user-token"
        );
        launcher.setAttribute(
            "lang",
            "ru"
        );
        launcher.setAttribute(
            "theme",
            "light"
        );
        document.body.appendChild(
            launcher
        );
    }
);
