
(function () {
  const OVERLAY_ID = "file-overlay";
  let lastScan = 0;
  let isDragging = false;
  let offsetX, offsetY;

  function createOverlay() {
    if (document.getElementById(OVERLAY_ID)) return;

    const overlay = document.createElement("div");
    overlay.id = OVERLAY_ID;
    overlay.innerHTML = `
      <div class="header" id="drag-handle">📂 Chat Files</div>
      <div id="token-bar">
        <div id="token-fill"></div>
      </div>
      <div id="token-text">Tokens: 0</div>
      <div id="file-container"></div>
      <button id="refresh-btn">Refresh</button>
    `;

    document.body.appendChild(overlay);
    document.getElementById("refresh-btn").onclick = scanFiles;

    // Dragging
    const handle = document.getElementById("drag-handle");
    handle.onmousedown = (e) => {
      isDragging = true;
      offsetX = e.clientX - overlay.offsetLeft;
      offsetY = e.clientY - overlay.offsetTop;
    };

    document.onmousemove = (e) => {
      if (!isDragging) return;
      overlay.style.left = (e.clientX - offsetX) + "px";
      overlay.style.top = (e.clientY - offsetY) + "px";
      overlay.style.right = "auto";
      overlay.style.bottom = "auto";
    };

    document.onmouseup = () => isDragging = false;
  }

  function estimateTokens(text) {
    return Math.ceil(text.length / 4);
  }

  function updateTokenUI(totalTokens) {
    const max = 250000;
    const percent = Math.min((totalTokens / max) * 100, 100);

    const fill = document.getElementById("token-fill");
    const text = document.getElementById("token-text");

    fill.style.width = percent + "%";

    if (percent > 80) {
      fill.style.background = "red";
    } else if (percent > 50) {
      fill.style.background = "orange";
    } else {
      fill.style.background = "limegreen";
    }

    text.textContent = `Tokens: ${totalTokens.toLocaleString()} / 250,000`;
  }

  function scanFiles() {
    const now = Date.now();
    if (now - lastScan < 9000) return;
    lastScan = now;

    const container = document.getElementById("file-container");
    if (!container) return;

    container.innerHTML = "";

    const messages = document.querySelectorAll("[data-message-author-role]");

    let totalText = "";

    messages.forEach((msg, index) => {
      const files = new Map();

      const text = msg.innerText || "";
      totalText += text;

      const matches = text.match(/\b[\w\-. ]+\.(pdf|csv|txt|md|json|xlsx|docx|png|jpg|jpeg)\b/gi);
      if (matches) {
        matches.forEach(f => files.set(f, { name: f, type: "file" }));
      }

      const images = msg.querySelectorAll("img");
      images.forEach(img => {
        const alt = img.alt || "";
        const src = img.src || "";

        let name = "image attachment";
        if (alt.match(/\.(png|jpg|jpeg)/i)) name = alt;

        files.set(name + src, { name, type: "image", src });
      });

      const attachments = msg.querySelectorAll("a[href*='blob'], a[href*='file'], a[download]");
      attachments.forEach(a => {
        const name = a.innerText || a.getAttribute("download") || "file attachment";
        files.set(name, { name, type: "file" });
      });

      if (files.size === 0) return;

      const group = document.createElement("div");
      group.className = "file-group";

      const title = document.createElement("div");
      title.className = "file-group-title";
      title.textContent = `Message ${index + 1}`;

      // Scroll to message on click
      title.style.cursor = "pointer";
      title.onclick = () => {
        msg.scrollIntoView({ behavior: "smooth", block: "center" });
      };

      group.appendChild(title);

      files.forEach(file => {
        const item = document.createElement("div");
        item.className = "file-item";

        if (file.type === "image" && file.src) {
          const img = document.createElement("img");
          img.src = file.src;
          img.className = "thumb";
          item.appendChild(img);
        }

        const label = document.createElement("div");
        label.textContent = file.name;
        item.appendChild(label);

        group.appendChild(item);
      });

      container.appendChild(group);
    });

    // Token calculation
    const tokens = estimateTokens(totalText);
    updateTokenUI(tokens);
  }

  function init() {
    createOverlay();
    scanFiles();

    const observer = new MutationObserver(() => {
      setTimeout(scanFiles, 1000);
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  window.addEventListener("load", init);
})();
