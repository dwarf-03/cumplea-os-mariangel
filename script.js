(function () {
  "use strict";

  const config = structuredClone(window.REGALO_CONFIG || {});
  const state = {
    loadedPhotos: [],
    lightboxIndex: 0,
    hugCount: 0,
    musicPlaying: false,
    usingSynthMusic: false,
    audioInitialized: false,
    audioCtx: null,
    synthTimer: null
  };

  // =========================================================================
  // UTILIDADES
  // =========================================================================

  const $ = (id) => document.getElementById(id);

  function setText(id, value) {
    const el = $(id);
    if (el && typeof value === "string") {
      el.textContent = value;
    }
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str || "";
    return div.innerHTML;
  }

  function formatLetterParagraph(text) {
    const escaped = escapeHtml(text).trim();
    return escaped.replace(
      /(\S+\s+[\u{1F300}-\u{1FAFF}\u2600-\u27BF\uFE0F\u200D]+)$/u,
      '<span class="nowrap-keep">$1</span>'
    );
  }

  // =========================================================================
  // RENDERIZADO DEL CONTENIDO DESDE CONFIG.JS
  // =========================================================================

  function renderAll() {
    const nombre = config.nombre || "Amiga";
    document.title = `Para ${nombre} 💕`;

    // Sobre inicial
    setText("envelope-peek-name", nombre);
    setText("envelope-name", nombre);
    setText("envelope-kicker", config.textoSobre || "Tienes una sorpresa especial");
    setText("envelope-btn-text", config.botonSobre || "Abrir mi regalo");

    // Barra superior & Hero
    setText("top-brand-name", `Para ${nombre}`);
    setText("hero-kicker", config.etiqueta || "Un detalle hecho con mucho cariño");
    setText("hero-title", config.titulo || `¡Felicidades, ${nombre}!`);
    setText("hero-subtitle", config.subtitulo || "");
    setText("hero-date", config.fecha || "");
    setText("hero-polaroid-footer", `${nombre} ✨`);
    setText("footer-name", nombre);

    const monogramEl = $("hero-monogram");
    if (monogramEl) {
      monogramEl.textContent = nombre.trim().charAt(0).toUpperCase() || "M";
    }

    // Carta
    const carta = config.carta || {};
    setText("letter-greeting", carta.titulo || `Querida ${nombre},`);
    setText("letter-closing", carta.despedida || "Con todo mi cariño,");
    setText("letter-signature", carta.firma || "Con amor 💕");

    const letterBody = $("letter-body");
    if (letterBody) {
      const paragraphs = Array.isArray(carta.parrafos) ? carta.parrafos : [];
      letterBody.innerHTML = paragraphs
        .map((p) => `<p>${formatLetterParagraph(p)}</p>`)
        .join("");
    }

    // Cositas especiales
    setText("reasons-title", config.razonesTitulo || `Cositas que hacen única a ${nombre}`);
    const reasonsGrid = $("reasons-grid");
    if (reasonsGrid) {
      const reasons = Array.isArray(config.razones) ? config.razones : [];
      reasonsGrid.innerHTML = reasons
        .map(
          (r) => `
          <article class="reason-card">
            <div class="reason-icon" aria-hidden="true">${escapeHtml(r.icono || "🌸")}</div>
            <h3>${escapeHtml(r.titulo || "")}</h3>
            <p>${escapeHtml(r.texto || "")}</p>
          </article>
        `
        )
        .join("");
    }

    // Galerías
    setText("gallery-title", config.galeriaTitulo || "Nuestros momentos favoritos");
    setText("gallery-subtitle", config.galeriaSubtitulo || "");
    renderPhotos();

    setText("videos-title", config.videosTitulo || "Momentos en movimiento");
    setText("videos-subtitle", config.videosSubtitulo || "");
    renderVideos();
  }

  function updateHeroFeaturedPhoto(src, caption) {
    const container = $("hero-featured-photo");
    if (!container || !src) return;
    const probe = new Image();
    probe.onload = () => {
      container.innerHTML = `<img src="${src}" alt="${escapeHtml(caption || "Foto destacada")}" />`;
    };
    probe.src = src;
  }

  function renderPhotos() {
    const grid = $("photo-grid");
    if (!grid) return;
    grid.innerHTML = "";
    state.loadedPhotos = [];

    const fotos = Array.isArray(config.fotos) ? config.fotos : [];
    if (fotos.length > 0 && fotos[0].archivo) {
      updateHeroFeaturedPhoto(fotos[0].archivo, fotos[0].titulo);
    }

    fotos.forEach((foto, idx) => {
      const card = document.createElement("article");
      card.className = "polaroid-card";
      card.tabIndex = 0;

      const tape = document.createElement("div");
      tape.className = "polaroid-tape";

      const frame = document.createElement("div");
      frame.className = "polaroid-frame";

      const img = document.createElement("img");
      img.src = foto.archivo || "";
      img.alt = foto.titulo || `Foto ${idx + 1}`;
      img.decoding = "async";

      let isLoaded = false;

      img.addEventListener("load", () => {
        isLoaded = true;
        const loadedIndex = state.loadedPhotos.push({
          src: img.src,
          titulo: foto.titulo || "",
          pie: foto.pie || ""
        }) - 1;
        card.dataset.lightboxIndex = String(loadedIndex);
      });

      img.addEventListener("error", () => {
        isLoaded = false;
        frame.innerHTML = `
          <div class="media-placeholder">
            <span class="ph-emoji" aria-hidden="true">📷</span>
            <strong>${escapeHtml(foto.titulo || `Foto ${idx + 1}`)}</strong>
            <span>Coloca tu imagen en<br/><code>${escapeHtml(foto.archivo || "media/fotos/foto.jpg")}</code></span>
          </div>
        `;
      });

      frame.appendChild(img);

      const meta = document.createElement("div");
      meta.className = "polaroid-meta";
      meta.innerHTML = `
        <div class="polaroid-top-row">
          <h3 class="polaroid-title">${escapeHtml(foto.titulo || "Recuerdo")}</h3>
          ${foto.fecha ? `<span class="polaroid-date">${escapeHtml(foto.fecha)}</span>` : ""}
        </div>
        <p class="polaroid-caption">${escapeHtml(foto.pie || "")}</p>
      `;

      card.appendChild(tape);
      card.appendChild(frame);
      card.appendChild(meta);

      const openHandler = () => {
        if (!isLoaded) return;
        const lbIdx = Number(card.dataset.lightboxIndex);
        if (!Number.isNaN(lbIdx)) {
          openLightbox(lbIdx);
        }
      };

      card.addEventListener("click", openHandler);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openHandler();
        }
      });

      grid.appendChild(card);
    });
  }

  function renderVideos() {
    const grid = $("video-grid");
    if (!grid) return;
    grid.innerHTML = "";

    const videos = Array.isArray(config.videos) ? config.videos : [];
    videos.forEach((vid, idx) => {
      const card = document.createElement("article");
      card.className = `video-card ${vid.orientacion === "vertical" ? "is-vertical" : ""}`;

      const tape = document.createElement("div");
      tape.className = "video-tape";

      const frame = document.createElement("div");
      frame.className = "video-frame";

      const videoEl = document.createElement("video");
      videoEl.playsInline = true;
      videoEl.muted = true;
      videoEl.defaultMuted = true;
      videoEl.loop = true;
      videoEl.preload = "metadata";
      videoEl.src = vid.archivo || "";

      const soundBtn = document.createElement("button");
      soundBtn.type = "button";
      soundBtn.className = "video-sound-btn";
      soundBtn.textContent = "🔇 Sonido";
      soundBtn.setAttribute("aria-label", "Activar o silenciar sonido del video");

      const syncSoundButton = () => {
        const unmuted = !videoEl.muted;
        soundBtn.classList.toggle("is-unmuted", unmuted);
        soundBtn.textContent = unmuted ? "🔊 Con sonido" : "🔇 Sonido";
      };

      soundBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (videoEl.muted) {
          if (state.musicPlaying) {
            stopAllMusic();
          }
          document.querySelectorAll("#video-grid video").forEach((other) => {
            if (other !== videoEl) {
              other.muted = true;
            }
          });
          videoEl.muted = false;
          videoEl.play().catch(() => {});
        } else {
          videoEl.muted = true;
        }
        syncSoundButton();
      });

      videoEl.addEventListener("volumechange", () => {
        if (!videoEl.muted) {
          document.querySelectorAll("#video-grid video").forEach((other) => {
            if (other !== videoEl) {
              other.muted = true;
            }
          });
        }
        syncSoundButton();
      });

      videoEl.addEventListener("loadedmetadata", () => {
        if (videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
          const isVertical = videoEl.videoHeight > videoEl.videoWidth;
          card.classList.toggle("is-vertical", isVertical);
          frame.style.aspectRatio = `${videoEl.videoWidth} / ${videoEl.videoHeight}`;
        }
      });

      videoEl.addEventListener("error", () => {
        frame.innerHTML = `
          <div class="media-placeholder">
            <span class="ph-emoji" aria-hidden="true">🎬</span>
            <strong>${escapeHtml(vid.titulo || `Video ${idx + 1}`)}</strong>
            <span>Coloca tu video en<br/><code>${escapeHtml(vid.archivo || "media/videos/video.mp4")}</code></span>
          </div>
        `;
      });

      frame.appendChild(videoEl);
      frame.appendChild(soundBtn);

      const info = document.createElement("div");
      info.className = "video-info";
      info.innerHTML = `
        <h3>${escapeHtml(vid.titulo || `Video ${idx + 1}`)}</h3>
        <p>${escapeHtml(vid.descripcion || "")}</p>
      `;

      card.appendChild(tape);
      card.appendChild(frame);
      card.appendChild(info);
      grid.appendChild(card);
    });
  }

  function setupVideoAutoplay() {
    const videos = document.querySelectorAll("#video-grid video");
    if (videos.length === 0) return;

    const isMobile = window.innerWidth <= 768;

    if (!("IntersectionObserver" in window)) {
      videos.forEach((v) => v.play().catch(() => {}));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const video = entry.target;
          if (entry.isIntersecting) {
            if (isMobile) {
              videos.forEach((other) => {
                if (other !== video) other.pause();
              });
            }
            video.play().catch(() => {});
          } else {
            video.pause();
          }
        });
      },
      { threshold: isMobile ? 0.55 : 0.35 }
    );

    videos.forEach((video) => observer.observe(video));
  }

  // =========================================================================
  // SOBRE INICIAL
  // =========================================================================

  function setupEnvelope() {
    const overlay = $("envelope-overlay");
    const visual = $("envelope-visual");
    const openBtn = $("open-gift-btn");

    if (!overlay) return;

    if (config.mostrarSobreInicial === false) {
      overlay.classList.add("is-hidden");
      setupVideoAutoplay();
      return;
    }

    let opened = false;
    const triggerOpen = () => {
      if (opened) return;
      opened = true;
      if (openBtn) openBtn.disabled = true;
      visual?.classList.add("is-opening");
      tryStartMusicFileOnOpen();
      setTimeout(() => {
        overlay.classList.add("is-hidden");
        launchConfetti(90);
        revealVisibleSections();
        setupVideoAutoplay();
      }, 1050);
    };

    openBtn?.addEventListener("click", triggerOpen);
    visual?.addEventListener("click", triggerOpen);
  }

  // =========================================================================
  // LIGHTBOX DE FOTOS
  // =========================================================================

  function openLightbox(index) {
    const lightbox = $("lightbox");
    if (!lightbox || state.loadedPhotos.length === 0) return;
    state.lightboxIndex = (index + state.loadedPhotos.length) % state.loadedPhotos.length;
    updateLightboxView();
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    const lightbox = $("lightbox");
    if (!lightbox) return;
    lightbox.hidden = true;
    document.body.style.overflow = "";
  }

  function updateLightboxView() {
    const item = state.loadedPhotos[state.lightboxIndex];
    if (!item) return;
    const img = $("lightbox-img");
    if (img) {
      img.src = item.src;
      img.alt = item.titulo;
    }
    setText("lightbox-title", item.titulo);
    setText("lightbox-text", item.pie);
  }

  function setupLightbox() {
    $("lightbox-close")?.addEventListener("click", closeLightbox);
    $("lightbox-prev")?.addEventListener("click", () => {
      openLightbox(state.lightboxIndex - 1);
    });
    $("lightbox-next")?.addEventListener("click", () => {
      openLightbox(state.lightboxIndex + 1);
    });
    $("lightbox")?.addEventListener("click", (e) => {
      if (e.target.id === "lightbox") closeLightbox();
    });
    document.addEventListener("keydown", (e) => {
      const lightbox = $("lightbox");
      if (!lightbox || lightbox.hidden) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") openLightbox(state.lightboxIndex - 1);
      if (e.key === "ArrowRight") openLightbox(state.lightboxIndex + 1);
    });
  }

  // =========================================================================
  // PÉTALOS CONTINUOS Y CONFETI DE CELEBRACIÓN
  // =========================================================================

  const canvas = $("confetti-canvas");
  const ctx = canvas ? canvas.getContext("2d") : null;
  let burstParticles = [];
  let ambientPetals = [];
  let animId = null;

  const PETAL_COLORS = ["#f9b4cf", "#f594ba", "#ffd6e6", "#f472a4", "#fbcfe0"];

  function resizeCanvas() {
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function createAmbientPetal(startAtTop = false) {
    const w = canvas ? canvas.width : window.innerWidth;
    const h = canvas ? canvas.height : window.innerHeight;
    return {
      x: Math.random() * w,
      y: startAtTop ? -20 - Math.random() * 60 : Math.random() * h,
      vy: 0.65 + Math.random() * 0.85,
      vx: (Math.random() - 0.5) * 0.45,
      swayOffset: Math.random() * Math.PI * 2,
      swaySpeed: 0.015 + Math.random() * 0.018,
      size: 5.5 + Math.random() * 5,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.025,
      color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)],
      alpha: 0.4 + Math.random() * 0.36
    };
  }

  function startAmbientPetals(count = 65) {
    if (!canvas || !ctx) return;
    resizeCanvas();
    ambientPetals = Array.from({ length: count }, () => createAmbientPetal(false));
    if (!animId) {
      animateParticles();
    }
  }

  function launchConfetti(count = 75) {
    if (!canvas || !ctx) return;
    resizeCanvas();
    const palette = ["#f472a4", "#fb9ec4", "#ffd1e3", "#d94c82", "#f6bd60", "#ffffff"];

    for (let i = 0; i < count; i++) {
      burstParticles.push({
        x: Math.random() * canvas.width,
        y: -20 - Math.random() * 140,
        vx: (Math.random() - 0.5) * 3.2,
        vy: 2.0 + Math.random() * 2.8,
        size: 6 + Math.random() * 6.5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.12,
        color: palette[Math.floor(Math.random() * palette.length)],
        shape: Math.random() > 0.35 ? "petal" : "rect",
        alpha: 0.9
      });
    }

    if (!animId) {
      animateParticles();
    }
  }

  function drawPetal(x, y, size, rot, color, alpha) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.85);
    ctx.bezierCurveTo(size * 0.8, -size * 0.4, size * 0.7, size * 0.65, 0, size * 0.9);
    ctx.bezierCurveTo(-size * 0.7, size * 0.65, -size * 0.8, -size * 0.4, 0, -size * 0.85);
    ctx.fill();
    ctx.restore();
  }

  function animateParticles() {
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Pétalos ambientales suaves cayendo continuamente
    for (let i = 0; i < ambientPetals.length; i++) {
      const p = ambientPetals[i];
      p.swayOffset += p.swaySpeed;
      p.x += p.vx + Math.sin(p.swayOffset) * 0.55;
      p.y += p.vy;
      p.rot += p.vRot;

      if (p.y > canvas.height + 24) {
        ambientPetals[i] = createAmbientPetal(true);
        continue;
      }
      if (p.x < -24) p.x = canvas.width + 20;
      if (p.x > canvas.width + 24) p.x = -20;

      drawPetal(p.x, p.y, p.size, p.rot, p.color, p.alpha);
    }

    // Ráfagas puntuales (sobre inicial y abrazo)
    burstParticles = burstParticles.filter((p) => p.y < canvas.height + 40 && p.alpha > 0.02);

    for (const p of burstParticles) {
      p.x += p.vx + Math.sin(p.y * 0.02) * 0.5;
      p.y += p.vy;
      p.rot += p.vRot;
      if (p.y > canvas.height * 0.8) {
        p.alpha -= 0.018;
      }

      if (p.shape === "petal") {
        drawPetal(p.x, p.y, p.size, p.rot, p.color, p.alpha);
      } else {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
        ctx.restore();
      }
    }

    if (ambientPetals.length > 0 || burstParticles.length > 0) {
      animId = requestAnimationFrame(animateParticles);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      animId = null;
    }
  }

  // =========================================================================
  // MÚSICA (ARCHIVO MP3 O CAJITA MUSICAL SUAVE)
  // =========================================================================

  function playMusicBoxStep(stepIndex) {
    if (!state.audioCtx) return;
    // Progresión dulce y cálida en Do mayor / La menor
    const notes = [523.25, 659.25, 783.99, 987.77, 880.0, 659.25, 587.33, 783.99];
    const freq = notes[stepIndex % notes.length];

    const osc = state.audioCtx.createOscillator();
    const gain = state.audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;

    const now = state.audioCtx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.055, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);

    osc.connect(gain);
    gain.connect(state.audioCtx.destination);
    osc.start(now);
    osc.stop(now + 1.2);
  }

  function startSynthMusic() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    if (!state.audioCtx) {
      state.audioCtx = new AudioContextClass();
    }
    if (state.audioCtx.state === "suspended") {
      state.audioCtx.resume();
    }
    state.usingSynthMusic = true;
    let step = 0;
    playMusicBoxStep(step++);
    state.synthTimer = setInterval(() => {
      playMusicBoxStep(step++);
    }, 620);
  }

  function stopAllMusic() {
    const audio = $("bg-audio");
    if (audio) {
      audio.pause();
    }
    if (state.synthTimer) {
      clearInterval(state.synthTimer);
      state.synthTimer = null;
    }
    state.musicPlaying = false;
    updateMusicButton();
  }

  function updateMusicButton() {
    const btn = $("music-toggle-btn");
    if (!btn) return;
    btn.classList.toggle("is-playing", state.musicPlaying);
    btn.setAttribute("aria-pressed", String(state.musicPlaying));
    const label = btn.querySelector(".music-label");
    if (label) {
      label.textContent = state.musicPlaying ? "Sonando" : "Música";
    }
  }

  function getMusicStartSeconds() {
    const sec = Number(config.musicaInicioSegundos);
    return Number.isFinite(sec) && sec > 0 ? sec : 0;
  }

  function seekAudioToStart(audio) {
    const startSec = getMusicStartSeconds();
    if (!audio || startSec <= 0) return;
    if (audio.readyState >= 1) {
      if (!audio.duration || startSec < audio.duration) {
        audio.currentTime = startSec;
      }
    } else {
      audio.addEventListener(
        "loadedmetadata",
        () => {
          if (!audio.duration || startSec < audio.duration) {
            audio.currentTime = startSec;
          }
        },
        { once: true }
      );
    }
  }

  function initBackgroundAudio() {
    const audio = $("bg-audio");
    if (!audio || !config.musicaArchivo || state.audioInitialized) return;
    state.audioInitialized = true;
    audio.src = config.musicaArchivo;
    seekAudioToStart(audio);

    audio.addEventListener("ended", () => {
      const startSec = getMusicStartSeconds();
      audio.currentTime = startSec;
      audio.play().catch(() => {});
    });
  }

  function tryStartMusicFileOnOpen() {
    const audio = $("bg-audio");
    if (!audio || !config.musicaArchivo) return;
    initBackgroundAudio();
    if (audio.currentTime < getMusicStartSeconds()) {
      seekAudioToStart(audio);
    }
    audio
      .play()
      .then(() => {
        state.musicPlaying = true;
        state.usingSynthMusic = false;
        updateMusicButton();
      })
      .catch(() => {
        // Si aún no hay archivo media/musica.mp3, queda listo el botón de Música
      });
  }

  async function toggleMusic() {
    if (state.musicPlaying) {
      stopAllMusic();
      return;
    }

    const audio = $("bg-audio");
    if (audio && config.musicaArchivo) {
      initBackgroundAudio();
      if (audio.currentTime < getMusicStartSeconds() && audio.paused && audio.currentTime === 0) {
        seekAudioToStart(audio);
      }
      try {
        await audio.play();
        state.musicPlaying = true;
        state.usingSynthMusic = false;
        updateMusicButton();
        return;
      } catch {
        // Si no existe media/musica.mp3 aún, usamos la melodía cajita musical
      }
    }

    startSynthMusic();
    state.musicPlaying = true;
    updateMusicButton();
  }

  // =========================================================================
  // SCROLL REVEAL & INTERACCIONES
  // =========================================================================

  function revealVisibleSections() {
    const sections = document.querySelectorAll(".section-reveal");
    if (!("IntersectionObserver" in window)) {
      sections.forEach((s) => s.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    sections.forEach((sec) => observer.observe(sec));
  }

  function setupInteractions() {
    window.addEventListener("resize", resizeCanvas);

    $("music-toggle-btn")?.addEventListener("click", toggleMusic);

    const hugMessages = [
      "¡Abrazo gigante enviado con pétalos rosas! 🌸💕",
      "¡Otro abrazo enorme para Mariangel! 🎀✨",
      "¡Abrazos infinitos para ti, nunca cambies! 💖🌷"
    ];

    $("hug-btn")?.addEventListener("click", () => {
      state.hugCount += 1;
      launchConfetti(65);
      const msg = hugMessages[(state.hugCount - 1) % hugMessages.length];
      setText("hug-feedback", `${msg} (${state.hugCount})`);
    });
  }

  // =========================================================================
  // INICIALIZACIÓN
  // =========================================================================

  renderAll();
  initBackgroundAudio();
  setupEnvelope();
  setupLightbox();
  setupInteractions();
  const isMobileScreen = window.innerWidth <= 768;
  startAmbientPetals(isMobileScreen ? 26 : 65);
  revealVisibleSections();
})();
