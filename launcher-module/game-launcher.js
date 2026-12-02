class GameLauncher extends HTMLElement {
    #shadow;

    constructor() {
        super();
        this.#shadow = this.attachShadow({ mode: "closed" });
        this.state = "idle";
        this.handleMessage = this.handleMessage.bind(this);
    }

    connectedCallback() {
        if (this.state !== "idle") return;

        this.state = "loading";
        this.session = new AbortController();
        this.render();
        this.lockPage();

        const src = this.getAttribute("src");
        let url;
        try {
            url = new URL(src);
        } catch {
            this.showError("Укажите полный URL приложения");
            return;
        }

        if (!["http:", "https:"].includes(url.protocol) || url.origin === window.location.origin) {
            this.showError("Приложению нужен HTTP(S)-адрес на другом origin");
            return;
        }

        this.origin = url.origin;
        const { signal } = this.session;
        window.addEventListener("message", this.handleMessage, { signal });
        this.loadTimer = setTimeout(() => this.showError("Приложение не отвечает"), 15000);

        const iframe = document.createElement("iframe");
        iframe.title = "Приложение партнёра";
        iframe.setAttribute("sandbox", "allow-scripts allow-forms allow-same-origin");
        iframe.addEventListener("load", () => {
            this.send({
                type: "INIT",
                payload: {
                    token: this.getAttribute("token") || "",
                    lang: this.getAttribute("lang") || "en",
                    theme: this.getAttribute("theme") || "light"
                }
            });
        }, { signal });
        iframe.addEventListener("error", () => this.showError("Ошибка загрузки приложения"), { signal });
        iframe.src = url.href;
        this.iframe = iframe;
        this.overlay.append(iframe);
    }

    disconnectedCallback() {
        if (this.state === "idle") return;

        this.state = "idle";
        clearTimeout(this.loadTimer);
        this.session.abort();
        this.#shadow.replaceChildren();
        this.iframe = null;
        this.overlay = null;
        this.unlockPage();
    }

    render() {
        this.#shadow.innerHTML = `
            <style>
                :host {
                    position: fixed;
                    inset: 0;
                    z-index: 2147483647;
                    display: block;
                }
                .overlay {
                    position: absolute;
                    inset: 0;
                    display: grid;
                    place-items: center;
                    background: rgba(245, 245, 245, .96);
                }
                .loader {
                    width: 48px;
                    height: 48px;
                    border: 5px solid #ddd;
                    border-top-color: #555;
                    border-radius: 50%;
                    animation: spin .8s linear infinite;
                }
                iframe {
                    position: absolute;
                    inset: 0;
                    width: 100%;
                    height: 100%;
                    border: 0;
                    visibility: hidden;
                    opacity: 0;
                    transition: opacity .25s ease;
                }
                iframe.ready {
                    visibility: visible;
                    opacity: 1;
                }
                .error {
                    padding: 20px;
                    color: #444;
                    font-family: sans-serif;
                    text-align: center;
                }
                @keyframes spin {
                    to { transform: rotate(360deg); }
                }
                @media (prefers-reduced-motion: reduce) {
                    .loader { animation: none; }
                    iframe { transition: none; }
                }
            </style>
            <div class="overlay">
                <div class="loader" role="status" aria-label="Загрузка приложения"></div>
            </div>
        `;
        this.overlay = this.#shadow.querySelector(".overlay");
    }

    handleMessage(event) {
        if (event.source !== this.iframe?.contentWindow || event.origin !== this.origin) return;

        const data = event.data;
        switch (data?.type) {
            case "GAME_READY":
                this.onReady();
                break;
            case "GAME_CLOSE":
                this.remove();
                break;
            case "GAME_RESIZE":
                this.resize(data.payload);
                break;
            case "GAME_ERROR":
                this.showError(data.payload?.message);
                break;
        }
    }

    onReady() {
        if (this.state !== "loading") return;

        clearTimeout(this.loadTimer);
        this.state = "ready";
        this.#shadow.querySelector(".loader").remove();
        this.iframe.classList.add("ready");
        this.iframe.focus();
        this.send({ type: "FOCUS_GRANTED" });
    }

    send(message) {
        this.iframe?.contentWindow?.postMessage(message, this.origin);
    }

    resize(payload) {
        const { width, height } = payload ?? {};
        if (Number.isFinite(width) && width > 0) this.iframe.style.width = `${width}px`;
        if (Number.isFinite(height) && height > 0) this.iframe.style.height = `${height}px`;
    }

    lockPage() {
        const { body, documentElement } = document;
        this.pageState = {
            overflow: body.style.overflow,
            paddingRight: body.style.paddingRight,
            overscrollBehavior: documentElement.style.overscrollBehavior,
            touchAction: documentElement.style.touchAction,
            scrollX: window.scrollX,
            scrollY: window.scrollY,
            focus: document.activeElement
        };

        const scrollbarWidth = window.innerWidth - documentElement.clientWidth;
        if (scrollbarWidth > 0) {
            const padding = getComputedStyle(body).paddingRight;
            body.style.paddingRight = `calc(${padding} + ${scrollbarWidth}px)`;
        }
        body.style.overflow = "hidden";
        documentElement.style.overscrollBehavior = "none";
        documentElement.style.touchAction = "none";

        const preventScroll = event => event.preventDefault();
        const options = { passive: false, signal: this.session.signal };
        document.addEventListener("wheel", preventScroll, options);
        document.addEventListener("touchmove", preventScroll, options);
        document.addEventListener("gesturestart", preventScroll, options);
    }

    unlockPage() {
        const state = this.pageState;
        const { body, documentElement } = document;
        body.style.overflow = state.overflow;
        body.style.paddingRight = state.paddingRight;
        documentElement.style.overscrollBehavior = state.overscrollBehavior;
        documentElement.style.touchAction = state.touchAction;
        window.scrollTo({ left: state.scrollX, top: state.scrollY, behavior: "instant" });
        if (state.focus?.isConnected) state.focus.focus({ preventScroll: true });
        this.pageState = null;
    }

    showError(message) {
        if (this.state === "error") return;

        this.state = "error";
        clearTimeout(this.loadTimer);
        this.iframe = null;

        const content = document.createElement("div");
        content.className = "error";
        const heading = document.createElement("h3");
        heading.textContent = typeof message === "string" && message ? message : "Ошибка игры";
        const close = document.createElement("button");
        close.type = "button";
        close.textContent = "Закрыть";
        close.addEventListener("click", () => this.remove(), { signal: this.session.signal });

        content.append(heading, close);
        this.overlay.replaceChildren(content);
        close.focus();
    }
}

customElements.define("game-launcher", GameLauncher);
