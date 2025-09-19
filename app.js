// ---------- CONFIG ----------
const YT_API_KEY = "xxx"; // REQUIRED
const FIXED_QUERY = "old people relaxation videos";
const MAX_RESULTS = 5;

// ---------- ELEMENTS ----------
const homeView = document.getElementById("homeView");
const youtubeView = document.getElementById("youtubeView");
const openYouTubeBtn = document.getElementById("openYouTube");
const backBtn = document.getElementById("backBtn");
const videoListEl = document.getElementById("videoList");

// Modal elements
const modal = document.getElementById("videoModal");
const modalBackdrop = modal.querySelector(".modal-backdrop");
const modalDialog = modal.querySelector(".modal-dialog");
const modalTitle = document.getElementById("modalTitle");
const playerIframe = document.getElementById("ytPlayer");
const closePlayerBtn = document.getElementById("closePlayer");

// ---------- NAV ----------
openYouTubeBtn.addEventListener("click", async () => {
  homeView.hidden = true;
  youtubeView.hidden = false;
  youtubeView.classList.add("active-view");
  await searchAndRender(FIXED_QUERY);
  window.scrollTo({ top: 0, behavior: "smooth" });
});

backBtn.addEventListener("click", () => {
  closeModal();
  youtubeView.hidden = true;
  homeView.hidden = false;
  homeView.classList.add("active-view");
});

// ---------- YOUTUBE SEARCH ----------
async function searchAndRender(query) {
  setBusy(true);
  videoListEl.innerHTML = "";
  try {
    if (!YT_API_KEY || YT_API_KEY.includes("PUT_YOUR_")) {
      throw new Error("Missing YouTube API key. Edit app.js and set YT_API_KEY.");
    }

    const url = new URL("https://www.googleapis.com/youtube/v3/search");
    url.searchParams.set("key", YT_API_KEY);
    url.searchParams.set("part", "snippet");
    url.searchParams.set("type", "video"); // strictly videos
    url.searchParams.set("maxResults", String(MAX_RESULTS));
    url.searchParams.set("q", query);
    url.searchParams.set("safeSearch", "moderate");
    url.searchParams.set("relevanceLanguage", "en");
    url.searchParams.set("order", "relevance");

    const res = await fetch(url.toString());
    if (!res.ok) throw new Error(`YouTube API error ${res.status}`);

    const data = await res.json();
    const items = Array.isArray(data.items) ? data.items : [];
    if (items.length === 0) {
      videoListEl.appendChild(pEl("No videos found."));
      return;
    }

    for (const it of items) {
      const vid = it.id?.videoId;
      if (!vid) continue;
      const title = decodeEntities(it.snippet?.title ?? "Video");

      const thumb =
        it.snippet?.thumbnails?.high?.url ||
        it.snippet?.thumbnails?.medium?.url ||
        it.snippet?.thumbnails?.default?.url ||
        `https://img.youtube.com/vi/${vid}/hqdefault.jpg`;

      const card = document.createElement("article");
      card.className = "video-card";

      const img = document.createElement("img");
      img.className = "video-thumb";
      img.src = thumb;
      img.alt = `Thumbnail: ${title}`;

      const body = document.createElement("div");
      body.className = "video-body";

      const h4 = document.createElement("h4");
      h4.className = "video-title";
      h4.textContent = title;

      body.appendChild(h4);
      card.appendChild(img);
      card.appendChild(body);

      card.addEventListener("click", () => openModal(vid, title));

      videoListEl.appendChild(card);
    }
  } catch (err) {
    console.error(err);
    videoListEl.appendChild(pEl("Failed to load videos."));
  } finally {
    setBusy(false);
  }
}

// ---------- MODAL / PLAYER ----------
function openModal(videoId, title) {
  modalTitle.textContent = title;

  // Build autoplaying embed with JS API enabled
  const src = `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1&playsinline=1&autoplay=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;

  // Ensure playing once loaded
  playerIframe.onload = () => {
    try {
      playerIframe.contentWindow.postMessage(
        JSON.stringify({ event: "command", func: "playVideo", args: [] }),
        "*"
      );
    } catch {}
  };
  playerIframe.src = src;

  modal.hidden = false;
  // focus the strong close for accessibility
  closePlayerBtn.focus();
}

function closeModal() {
  // Stop playback
  try {
    playerIframe.contentWindow.postMessage(
      JSON.stringify({ event: "command", func: "stopVideo", args: [] }),
      "*"
    );
  } catch {}
  playerIframe.src = "";
  modal.hidden = true;
}

// Close handlers
closePlayerBtn.addEventListener("click", closeModal);
modalBackdrop.addEventListener("click", (e) => {
  if (e.target.dataset.close === "true") closeModal();
});
window.addEventListener("keydown", (e) => {
  if (!modal.hidden && e.key === "Escape") closeModal();
});

// ---------- HELPERS ----------
function setBusy(busy) { videoListEl.setAttribute("aria-busy", busy ? "true" : "false"); }
function pEl(text) { const p = document.createElement("p"); p.textContent = text; return p; }
function decodeEntities(s) { const el = document.createElement("textarea"); el.innerHTML = s; return el.value; }

// Placeholder connect button
document.getElementById("connectBtn").addEventListener("click", () => {
  alert("Connect action placeholder. Implement your device logic here.");
});
