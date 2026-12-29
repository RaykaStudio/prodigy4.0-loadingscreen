(() => {
  const RESOURCE = "rayka-loadingscreen";
  const PHASES = ["INIT_CORE", "INIT_BEFORE_MAP_LOADED", "INIT_AFTER_MAP_LOADED", "INIT_SESSION"];
  const DEFAULT_SLIDES = ["13_Ivy_Delacroix.webp", "15_Pixel_Pete.webp"];
  const DEFAULT_BASE = "./assets/fallback/";
  const BOOT_DELAY = 3000;

  const pending = [];
  let handler = null;

  window.addEventListener("message", (event) => {
    const data = event.data;
    if (!data || typeof data !== "object") return;
    if (handler) handler(data);
    else pending.push(data);
  });

  const parseValue = (value) => {
    if (typeof value !== "string") return value;
    try {
      return JSON.parse(value);
    } catch (_) {
      return value;
    }
  };

  const post = (name) => {
    fetch(`https://${RESOURCE}/${name}`, { method: "POST", body: "{}" }).catch(() => {});
  };

  const openUrl = (url) => {
    if (window.invokeNative) window.invokeNative("openUrl", url);
    else window.open(url, "_blank", "noopener");
  };

  const authorFromFile = (name) =>
    name
      .replace(/\.[^.]+$/, "")
      .replace(/^\d+[_-]?/, "")
      .split("+")
      .map((part) => part.replace(/_+/g, " ").trim())
      .filter(Boolean)
      .join(" & ");

  const socialUrl = (platform, label) => {
    const value = String(label || "").trim();
    if (/^https?:\/\//i.test(value) || /^ts3server:\/\//i.test(value)) return value;
    if (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(value)) return `https://${value}`;
    const prefixes = {
      discord: "https://discord.gg/",
      website: "https://",
      youtube: "https://youtube.com/@",
      x: "https://x.com/",
      instagram: "https://instagram.com/",
      twitch: "https://twitch.tv/"
    };
    return (prefixes[platform] || "https://") + value.replace(/^@/, "");
  };

  const escapeHtml = (value) =>
    String(value).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

  const noticeHtml = (value) =>
    escapeHtml(value).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\n/g, "<br>");

  const logoPaths = `
    <path fill-rule="evenodd" clip-rule="evenodd" d="M136.8 0L29.3867 181L118.56 114.531L184.427 138.051L136.8 0ZM134.773 47.0396L152 101.237L104.373 81.8079L136.8 84.8757L134.773 47.0396Z"/>
    <path d="M228 13.2938L156.053 30.678L179.36 97.1469L175.307 59.3107L228 13.2938Z"/>
    <path d="M101.333 47.0396L63.84 108.395L0 88.9661L69.92 79.7627L101.333 47.0396Z"/>`;

  const icons = {
    discord: `<path fill="#5865F2" d="M20.3 4.4A18 18 0 0 0 15.8 3l-.6 1.2a16 16 0 0 0-6.4 0L8.2 3a18 18 0 0 0-4.5 1.4C1.2 8.3.5 12.1.9 15.8A18.2 18.2 0 0 0 6.4 18l1.1-1.5c-.6-.2-1.2-.5-1.7-.8l.4-.3c3.3 1.5 6.9 1.5 10.2 0l.4.3c-.5.3-1.1.6-1.7.8l1.1 1.5a18.2 18.2 0 0 0 5.5-2.2c.5-4.3-.8-8.1-2.4-11.4ZM8.7 13.9c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Zm6.6 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Z"/>`,
    website: `<circle cx="12" cy="12" r="9" fill="none" stroke="#8df35d" stroke-width="1.8"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" fill="none" stroke="#8df35d" stroke-width="1.2"/>`,
    teamspeak: `<circle cx="12" cy="12" r="9" fill="#d7e8ff"/><path d="M8 15v-5a4 4 0 0 1 8 0v5M6 13v2a6 6 0 0 0 12 0v-2M12 18v3" fill="none" stroke="#314a73" stroke-width="1.8" stroke-linecap="round"/>`
  };

  const style = `
    html,body,#root{width:100%;height:100%;margin:0;overflow:hidden;background:#000;color:#fff}
    #rayka-fallback{position:relative;width:100%;height:100%;background:#000;font-family:RaykaFont,Quantico,sans-serif;transition:opacity 1s}
    #rayka-fallback.rayka-hidden{opacity:0}
    #rayka-slides,#rayka-slides img{position:absolute;inset:0;width:100%;height:100%}
    #rayka-slides img{object-fit:cover;opacity:0;transition:opacity 1s}
    #rayka-slides img.rayka-active{opacity:1}
    #rayka-vignette{position:absolute;inset:0;background:radial-gradient(circle at center,transparent 25%,rgba(0,0,0,.78) 100%)}
    #rayka-logo-wrap{position:absolute;left:3.5rem;bottom:3.5rem;width:7.5rem;perspective:50rem;transform-style:preserve-3d;filter:drop-shadow(0 .25rem .45rem rgba(0,0,0,.65));transition:transform .12s ease-out}
    #rayka-logo-wrap svg{display:block;width:100%;height:auto;transform-style:preserve-3d;overflow:visible}
    #rayka-notice{position:absolute;left:3.5rem;bottom:13rem;max-width:26rem;padding:1rem 1.25rem;background:rgba(0,0,0,.55);border:1px solid rgba(141,243,93,.35);font-size:1rem;line-height:1.35;color:rgba(255,255,255,.9)}
    #rayka-notice strong{color:#8df35d}
    #rayka-notice:empty{display:none}
    #rayka-changelog{position:absolute;left:3.5rem;top:3.5rem;width:30rem;max-width:40vw;text-shadow:0 .1rem .5rem #000}
    #rayka-changelog h2{margin:0;font-size:.875rem;letter-spacing:.3em;text-transform:uppercase;color:rgba(255,255,255,.6)}
    #rayka-changelog h3{margin:.4rem 0 .8rem;font-size:.875rem;letter-spacing:.2em;text-transform:uppercase}
    #rayka-changelog ul{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:.8rem}
    #rayka-changelog li strong{display:block;font-size:1rem;color:#8df35d}
    #rayka-changelog li span{display:block;margin-top:.2rem;font-size:.85rem;color:rgba(255,255,255,.8)}
    #rayka-credit{position:absolute;right:3.5rem;top:3.5rem;text-align:right;text-shadow:0 .1rem .5rem #000}
    #rayka-credit strong{display:block;color:rgba(255,255,255,.55);font-size:.75rem;letter-spacing:.3em;text-transform:uppercase}
    #rayka-credit span{display:block;margin-top:.38rem;color:#fff;font-size:1.5rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase}
    #rayka-link-row{position:absolute;right:3.5rem;bottom:3.5rem;min-width:18rem;text-align:right;text-shadow:0 .1rem .5rem #000}
    #rayka-link{display:inline-flex;align-items:center;justify-content:flex-end;gap:.7rem;color:#fff;background:none;border:0;cursor:pointer;font-family:inherit;font-size:1.15rem;letter-spacing:.1em;transition:opacity .25s,transform .25s}
    #rayka-link svg{width:2.2rem;height:2.2rem;flex:none}
    #rayka-link:hover{color:#8df35d}
    #rayka-link.rayka-switching{opacity:0;transform:translateY(.35rem)}
    #rayka-prompt{position:absolute;left:50%;bottom:3.5rem;transform:translateX(-50%);display:none;flex-direction:column;align-items:center;gap:.9rem;white-space:nowrap;font-size:.875rem;font-weight:700;letter-spacing:.3em;text-transform:uppercase;color:rgba(255,255,255,.75)}
    #rayka-prompt.rayka-show{display:flex}
    #rayka-prompt kbd{display:inline-block;padding:.4rem 1.25rem;margin:0 .5rem;border:1px solid #c1ed95;background:#2e3827;color:#fff;font-family:inherit;letter-spacing:.2em}
    #rayka-quick{display:none;font-size:.75rem;color:rgba(255,255,255,.55)}
    #rayka-quick.rayka-show{display:block}
    .rayka-glass-base{fill:rgba(225,255,235,.055);stroke:rgba(255,255,255,.72);stroke-width:2.2}
    .rayka-glass-edge{fill:none;stroke:rgba(255,255,255,.9);stroke-width:1.2;stroke-linejoin:round}
    .rayka-glass-reflection{fill:rgba(255,255,255,.22);opacity:.55}
    .rayka-fill{fill:#8df35d;opacity:.96}
    #rayka-liquid{opacity:0;fill:#bdf788}
  `;

  const boot = (root) => {
    const styleTag = document.createElement("style");
    styleTag.textContent = style;
    document.head.appendChild(styleTag);

    root.innerHTML = `
      <main id="rayka-fallback">
        <div id="rayka-slides"></div>
        <div id="rayka-vignette"></div>
        <section id="rayka-changelog"></section>
        <div id="rayka-logo-wrap">
          <svg id="rayka-logo" viewBox="0 0 228 181" aria-label="Loading progress">
            <defs>
              <clipPath id="rayka-progress-clip"><rect id="rayka-progress-rect" x="-20" y="181" width="268" height="181"/></clipPath>
              <clipPath id="rayka-shape-clip">${logoPaths}</clipPath>
            </defs>
            <g class="rayka-glass-base">${logoPaths}</g>
            <g class="rayka-glass-edge">${logoPaths}</g>
            <g class="rayka-fill" clip-path="url(#rayka-progress-clip)">${logoPaths}</g>
            <g clip-path="url(#rayka-progress-clip)"><ellipse id="rayka-liquid" cx="114" cy="181" rx="80" ry="5" clip-path="url(#rayka-shape-clip)"/></g>
            <g class="rayka-glass-reflection" clip-path="url(#rayka-shape-clip)">
              <path d="M32 150L99 44L119 51L55 170Z"/>
              <path d="M155 30L178 34L118 150L105 139Z"/>
            </g>
          </svg>
        </div>
        <div id="rayka-notice"></div>
        <div id="rayka-credit">
          <strong>Captured by</strong>
          <span id="rayka-credit-name"></span>
        </div>
        <div id="rayka-link-row">
          <button id="rayka-link" type="button">
            <svg id="rayka-link-icon" viewBox="0 0 24 24" aria-hidden="true"></svg>
            <span id="rayka-link-text"></span>
          </button>
        </div>
        <div id="rayka-prompt">
          <div>Press <kbd>Space</kbd> to continue</div>
          <div id="rayka-quick"></div>
        </div>
      </main>`;

    const screen = document.getElementById("rayka-fallback");
    const slidesEl = document.getElementById("rayka-slides");
    const creditEl = document.getElementById("rayka-credit-name");
    const noticeEl = document.getElementById("rayka-notice");
    const changelogEl = document.getElementById("rayka-changelog");
    const linkEl = document.getElementById("rayka-link");
    const linkIconEl = document.getElementById("rayka-link-icon");
    const linkTextEl = document.getElementById("rayka-link-text");
    const promptEl = document.getElementById("rayka-prompt");
    const quickEl = document.getElementById("rayka-quick");
    const logoWrap = document.getElementById("rayka-logo-wrap");

    let slideTimer = null;
    let currentPhase = 0;
    let ready = false;
    let quickPlay = null;
    let linkIndex = 0;
    let links = [
      { platform: "discord", label: "discord.gg/prodigyrp" },
      { platform: "website", label: "prodigyrp.net" }
    ];

    const setProgress = (value) => {
      const progress = Math.max(0, Math.min(1, Number(value) || 0));
      const height = 181 * progress;
      document.getElementById("rayka-progress-rect").setAttribute("y", String(181 - height));
      document.getElementById("rayka-progress-rect").setAttribute("height", String(height));
      const surface = document.getElementById("rayka-liquid");
      surface.setAttribute("cy", String(181 - height));
      surface.style.opacity = progress > 0.02 ? ".8" : "0";
    };

    const applySlides = (names, baseUrl) => {
      const list = Array.isArray(names) && names.length ? names : DEFAULT_SLIDES;
      const base = baseUrl || DEFAULT_BASE;
      slidesEl.innerHTML = list
        .map((name, index) => `<img src="${base}${encodeURIComponent(name)}" alt=""${index === 0 ? ' class="rayka-active"' : ""}>`)
        .join("");
      const images = [...slidesEl.querySelectorAll("img")];
      let active = 0;
      creditEl.textContent = authorFromFile(list[0]);
      if (slideTimer) window.clearInterval(slideTimer);
      if (images.length > 1) {
        slideTimer = window.setInterval(() => {
          images[active].classList.remove("rayka-active");
          active = (active + 1) % images.length;
          images[active].classList.add("rayka-active");
          creditEl.textContent = authorFromFile(list[active]);
        }, 5000);
      }
    };

    const showLink = (index) => {
      if (!links.length) return;
      linkIndex = (index + links.length) % links.length;
      const entry = links[linkIndex];
      linkEl.classList.add("rayka-switching");
      window.setTimeout(() => {
        linkEl.dataset.href = socialUrl(entry.platform, entry.label);
        linkTextEl.textContent = entry.label;
        linkIconEl.innerHTML = icons[entry.platform] || icons.website;
        linkEl.classList.remove("rayka-switching");
      }, 220);
    };

    const renderChangelog = (changelog) => {
      const value = parseValue(changelog);
      let days = [];
      if (value && Array.isArray(value.days)) days = value.days;
      else if (value && Array.isArray(value.changes)) days = [{ date: String(value.date || ""), visible: true, changes: value.changes }];
      const day = days.find(
        (item) =>
          item &&
          item.visible !== false &&
          Array.isArray(item.changes) &&
          item.changes.some((change) => change && change.important && change.tag !== "fix" && String(change.text || "").trim())
      );
      if (!day) {
        changelogEl.innerHTML = "";
        return;
      }
      const items = day.changes
        .filter((change) => change && change.important && change.tag !== "fix" && String(change.text || "").trim())
        .map((change) => {
          const subs = (Array.isArray(change.subs) ? change.subs : [])
            .filter((sub) => typeof sub === "string" && sub.trim())
            .map((sub) => `<span>${escapeHtml(sub)}</span>`)
            .join("");
          return `<li><strong>${escapeHtml(change.text)}</strong>${subs}</li>`;
        })
        .join("");
      changelogEl.innerHTML = `<h2>Patch notes</h2><h3>${escapeHtml(day.date || "")}</h3><ul>${items}</ul>`;
    };

    const applyData = (data) => {
      if (Array.isArray(data.slides)) applySlides(data.slides, data.slideBaseUrl);
      if (typeof data.creditName === "string" && !Array.isArray(data.slides)) creditEl.textContent = data.creditName;
      if (typeof data.notice === "string") noticeEl.innerHTML = noticeHtml(data.notice.trim());
      if (data.changelog) renderChangelog(data.changelog);
      if (Array.isArray(data.socials)) {
        const valid = data.socials.filter((item) => item && typeof item.label === "string" && item.platform);
        if (valid.length) {
          links = valid;
          showLink(0);
        }
      }
    };

    const handle = (data) => {
      applyData(data);
      if (data.eventName === "startInitFunction") {
        const index = PHASES.indexOf(data.type);
        if (index >= 0) currentPhase = index;
      }
      if (data.eventName === "loadProgress") {
        const fraction = Math.max(0, Math.min(1, Number(data.loadFraction) || 0));
        setProgress(((currentPhase + fraction) / PHASES.length) * 0.8);
      }
      if (data.ready) {
        ready = true;
        quickPlay = typeof data.quickPlay === "string" && data.quickPlay.trim() ? data.quickPlay.trim() : null;
        setProgress(1);
        promptEl.classList.add("rayka-show");
        if (quickPlay) {
          quickEl.textContent = `Press Enter to play as ${quickPlay}`;
          quickEl.classList.add("rayka-show");
        }
      }
      if (data.hide) screen.classList.add("rayka-hidden");
    };

    applySlides(DEFAULT_SLIDES, DEFAULT_BASE);
    setProgress(0);
    showLink(0);
    window.setInterval(() => showLink(linkIndex + 1), 4000);

    linkEl.addEventListener("click", () => {
      if (linkEl.dataset.href) openUrl(linkEl.dataset.href);
    });

    window.addEventListener("keydown", (event) => {
      if (event.repeat || !ready) return;
      if (event.code === "Space") post("continue");
      if ((event.code === "Enter" || event.code === "NumpadEnter") && quickPlay) post("quickPlay");
    });

    window.addEventListener("pointermove", (event) => {
      const x = (event.clientX / window.innerWidth - 0.5) * 2;
      const y = (event.clientY / window.innerHeight - 0.5) * 2;
      logoWrap.style.transform = `rotateY(${x * 18}deg) rotateX(${-y * 16}deg)`;
    });

    handler = handle;
    const handover = window.nuiHandoverData;
    if (handover && typeof handover === "object") {
      applyData({
        slides: parseValue(handover.slides),
        slideBaseUrl: handover.slideBaseUrl,
        notice: handover.notice,
        changelog: handover.changelog,
        socials: parseValue(handover.socials)
      });
    }
    while (pending.length) handle(pending.shift());
  };

  window.setTimeout(() => {
    const root = document.getElementById("root");
    if (!root || root.childElementCount > 0) return;
    boot(root);
  }, BOOT_DELAY);
})();
