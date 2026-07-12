const HOST_ORIGIN =
"http://localhost:3000";
const status =
document.getElementById(
    "status"
);

window.addEventListener(
"message",
(event)=>{

    if(
        event.origin !== HOST_ORIGIN
    ){
        return;
    }
    const data =
        event.data;
    if(!data?.type){
        return;
    }
    switch(data.type){
        case "FOCUS_GRANTED":
            status.textContent =
            "Управление передано игре";
        break;
        case "INIT":
            console.log(
                "Получены параметры",
                data.payload
            );
        break;
    }
});
function notifyReady(){
    window.parent.postMessage(
        {
            type:
            "GAME_READY"
        },
        HOST_ORIGIN
    );
}

document
.getElementById("exit")
.addEventListener("click",()=>{
    window.parent.postMessage(
        {
            type:
            "GAME_CLOSE"
        },
        HOST_ORIGIN
    );
});
setTimeout(()=>{
    status.textContent =
    "Игра готова";
    notifyReady();
},1500);
