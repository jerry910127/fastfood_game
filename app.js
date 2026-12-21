(() => {
  const SWF_URL = `McDonalds_fixed.swf?v=${Date.now()}`;

  const container = document.getElementById("ruffle-container");
  const playerFrame = document.getElementById("player-frame");
  const loadingOverlay = document.getElementById("loading-overlay");
  const statusText = document.getElementById("status-text");

  const btnMute = document.getElementById("btn-mute");
  const btnRestart = document.getElementById("btn-restart");
  const btnGuide = document.getElementById("btn-guide");
  const btnCloseGuide = document.getElementById("btn-close-guide");
  const btnFullscreen = document.getElementById("btn-fullscreen");
  const guidePanel = document.getElementById("guide-panel");

  let player = null;
  let isMuted = true;

  function setStatus(message) {
    statusText.textContent = `狀態：${message}`;
  }

  function updateMuteButton() {
    const iconEl = btnMute.querySelector(".icon");
    const labelEl = btnMute.querySelector(".label");
    iconEl.textContent = isMuted ? "🔇" : "🔊";
    labelEl.textContent = isMuted ? "音效：關" : "音效：開";
    btnMute.setAttribute("aria-pressed", String(isMuted));
  }

  async function mountGame() {
    if (!window.RufflePlayer) {
      setStatus("無法載入 Ruffle 引擎，請確認 ruffle/ruffle.js 是否存在");
      return;
    }

    loadingOverlay.classList.remove("is-hidden");
    setStatus("載入 SWF 遊戲中…");

    window.RufflePlayer.config = {
      publicPath: "./ruffle/",
      autoplay: "on",
      unmuteOverlay: "hidden",
      letterbox: "on",
      scale: "showAll",
      quality: "high",
      backgroundColor: "#141210",
      splashScreen: false,
      contextMenu: "on",
      allowScriptAccess: true,
      fontSources: ["./fonts/cjk.ttf"],
      defaultFonts: {
        sans: ["Microsoft JhengHei"],
        serif: ["Microsoft JhengHei"],
        typewriter: ["Microsoft JhengHei"],
      },
    };

    const ruffle = window.RufflePlayer.newest();
    container.innerHTML = "";
    player = ruffle.createPlayer();
    player.style.width = "100%";
    player.style.height = "100%";
    container.appendChild(player);

    try {
      await player.load({ url: SWF_URL });
      player.volume = isMuted ? 0 : 1;
      loadingOverlay.classList.add("is-hidden");
      setStatus("遊戲執行中");
    } catch (err) {
      console.error("Failed to load SWF:", err);
      setStatus("遊戲載入失敗，請確認是否透過本機伺服器或網站開啟");
      loadingOverlay.querySelector("p").textContent =
        "無法載入遊戲。請使用本機 HTTP 伺服器（如 npm start）開啟此頁面。";
    }
  }

  btnMute.addEventListener("click", () => {
    isMuted = !isMuted;
    if (player) {
      player.volume = isMuted ? 0 : 1;
    }
    updateMuteButton();
  });

  btnRestart.addEventListener("click", () => {
    mountGame();
  });

  btnFullscreen.addEventListener("click", async () => {
    try {
      if (!document.fullscreenElement) {
        await playerFrame.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (err) {
      console.warn("Fullscreen request failed:", err);
    }
  });

  document.addEventListener("fullscreenchange", () => {
    const labelEl = btnFullscreen.querySelector(".label");
    labelEl.textContent = document.fullscreenElement ? "離開全螢幕" : "全螢幕";
  });

  function toggleGuide(forceState) {
    const nextOpen =
      typeof forceState === "boolean" ? forceState : guidePanel.hidden;
    guidePanel.hidden = !nextOpen;
    btnGuide.setAttribute("aria-expanded", String(nextOpen));
  }

  btnGuide.addEventListener("click", () => toggleGuide());
  btnCloseGuide.addEventListener("click", () => toggleGuide(false));

  window.addEventListener("DOMContentLoaded", () => {
    updateMuteButton();
    mountGame();
  });
})();
