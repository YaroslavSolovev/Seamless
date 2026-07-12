import "../launcher-module/game-launcher.js";
const button =
document.getElementById("launch");
button.addEventListener("click",()=>{const launcher =
document.createElement("game-launcher");
launcher.setAttribute("src","http://localhost:3001");
document.body.appendChild(launcher);
}
);
