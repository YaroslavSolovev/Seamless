class GameLauncher extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({
            mode: "closed"
        });
        this.shadow = this.shadowRoot;
        this.state = "created";
        this.iframe = null;
        this.overlay = null;
        this.scrollPosition = 0;
        this.origin = null;
        this.loadTimer = null;
        this.abortController =
            new AbortController();
        this.handleMessage =
            this.handleMessage.bind(this);
        this.blockHandlers = {};
    }
    connectedCallback() {
        if (this.state !== "created") {
            return;
        }
        this.state = "loading";
        this.startSession();
    }
    disconnectedCallback() {
        this.destroy();
    }
    startSession() {
        const src =
            this.getAttribute("src");
        if (!src) {
            console.error(
                "game-launcher: src required"
            );
            return;
        }
        const url =
            new URL(src);
        this.origin =
            url.origin;
        this.lockPage();
        this.render();
        window.addEventListener(
            "message",
            this.handleMessage,
            {
                signal:
                this.abortController.signal
            }
        );
        this.startTimeout();
    }
    render() {
        this.shadow.innerHTML = `
        <style>
        :host {
            position:fixed;
            inset:0;
            width:100vw;
            height:100vh;

            z-index:2147483647;

            display:block;

        }
        .overlay {

            position:absolute;

            inset:0;

            background:
            rgba(245,245,245,.96);

            display:flex;

            align-items:center;

            justify-content:center;
        }
        .loader {

            width:48px;

            height:48px;

            border-radius:50%;

            border:

            5px solid #ddd;

            border-top-color:#555;
            animation:
            spin .8s linear infinite;
        }
        iframe {
            position:absolute;

            inset:0;
            width:100%;

            height:100%;

            border:0;
            opacity:0;
            visibility:hidden;

            transition:
            opacity .25s ease;
        }
        .error {

            font-family:
            sans-serif;

            color:#444;

            text-align:center;

        }

        @keyframes spin {

            from {
                transform:rotate(0);
            }
            to {
                transform:rotate(360deg);
            }

        }


        </style>

        <div class="overlay">
            <div class="loader"></div>
            <iframe
              sandbox="
              allow-scripts
              allow-forms
              allow-same-origin
              "
            ></iframe>
        </div>

        `;
        this.overlay =
            this.shadow.querySelector(
                ".overlay"
            );
        this.iframe =
            this.shadow.querySelector(
                "iframe"
            );
        this.iframe.src =
            ;
        this.iframe.addEventListener('load', () => {
          this.send({
            type: 'INIT',
            payload: {
              token: this.getAttribute('token') || '',
              lang: this.getAttribute('lang') || 'en',
              theme: this.getAttribute('theme') || 'light'
            }
          });
        });    
        this.iframe.addEventListener(
            "error",
            ()=>{
                this.showError(
                    "Ошибка загрузки приложения"
                );
            }
        );

    }

    startTimeout() {
        this.loadTimer =
            setTimeout(()=>{
                if(
                    this.state === "loading"
                ){

                    this.showError(
                        "Приложение не отвечает"
                    );

                }

            },15000);

    }

    handleMessage(event) {
        if (
            event.source !==
            this.iframe?.contentWindow
        ) {
            return;
        }
        if (
            event.origin !==
            this.origin
        ) {
            return;
        }
        const data =
            event.data;

        if(!data?.type){
            return;
        }

        switch(data.type){
            case "GAME_READY":
                this.onReady();
            break;
            case "GAME_CLOSE":
                this.destroy();
                this.remove();
            break;
            case "GAME_RESIZE":
                this.resize(
                    data.payload
                );
            break;
            case "GAME_ERROR":
                this.showError(
                    data.payload?.message
                    ||
                    "Ошибка игры"
                );
            break;
        }
    }
    onReady(){
        clearTimeout(
            this.loadTimer
        );
        this.state =
            "ready";
        const loader =
            this.shadow.querySelector(
                ".loader"
            );
        loader?.remove();
        this.iframe.style.visibility =
            "visible";
        requestAnimationFrame(()=>{
            this.iframe.style.opacity =
                "1";
        });

        this.iframe.focus();

        this.send({

            type:
            "FOCUS_GRANTED"
        });
    }
    send(message){
        if(
            !this.iframe
        ){
            return;
        }
        this.iframe
            .contentWindow
            .postMessage(
                message,
                this.origin
            );
    }
    resize(payload){
        if(!payload){
            return;
        }
        if(payload.width){

            this.iframe.style.width =
                payload.width+"px";

        }

        if(payload.height){

            this.iframe.style.height =
                payload.height+"px";
        }
    }
    lockPage(){
        this.scrollPosition =
            window.scrollY;
        const scrollbarWidth =
            window.innerWidth -
            document.documentElement
            .clientWidth;
        this.oldBody = {

            overflow:
            document.body.style.overflow,
            paddingRight: document.body.style.paddingRight
        };
        document.body.style.overflow =
            "hidden";
        document.body.style.paddingRight =
            scrollbarWidth+"px";
        document.documentElement.style
            .overscrollBehavior =
            "none";
        document.documentElement.style.touchAction = 'none';
        this.blockHandlers.wheel =
            e=>e.preventDefault();
        this.blockHandlers.touch =
            e=>e.preventDefault();
        this.blockHandlers.gesture =
            e=>e.preventDefault();
        document.addEventListener(
            "wheel",
            this.blockHandlers.wheel,
            {
                passive:false
            }
        );
        document.addEventListener(
            "touchmove",
            this.blockHandlers.touch,
            {
                passive:false
            }
        );

        document.addEventListener(
            "gesturestart",
            this.blockHandlers.gesture,
            {
                passive:false
            }
        );


    }
    unlockPage(){
        document.body.style.overflow =
            this.oldBody?.overflow
            ||
            "";
        document.body.style.paddingRight = this.oldBody?.paddingRight || "";

        document.documentElement.style
            .overscrollBehavior =
            "";
        document.documentElement.style.touchAction = '';
        document.removeEventListener(
            "wheel",
            this.blockHandlers.wheel
        );
        document.removeEventListener(
            "touchmove",
            this.blockHandlers.touch
        );
        document.removeEventListener(
            "gesturestart",
            this.blockHandlers.gesture
        );
        window.scrollTo(
            0,
            this.scrollPosition
        );

    }
    showError(message){
        this.state =
            "error";
        this.overlay.innerHTML = `

        <div class="error">

            <h3>
            ${message}
            </h3>

            <button id="close">
            Закрыть
            </button>

        </div>

        `;
        this.shadow
            .querySelector("#close")
            .onclick =
            ()=>{

                this.destroy();
                this.remove();

            };
    }
    destroy(){
        if(
            this.state ===
            "destroyed"
        ){
            return;
        }
        this.state =
            "destroyed";
        clearTimeout(
            this.loadTimer
        );
        this.abortController
            .abort();
        this.unlockPage();
        if(this.iframe){
            this.iframe.src =
                "about:blank";
            this.iframe.remove();

        }
        this.shadow.innerHTML =
            "";
        this.iframe =
            null;
        this.overlay =
            null;
    }


}
customElements.define(
    "game-launcher",
    GameLauncher
);
