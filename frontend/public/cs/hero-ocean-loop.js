/* Single ocean clip — dual-decoder crossfade for seamless loop (Mixkit watertexture). */
window.HeroOceanLoop = (function () {
  const CROSSFADE_MS = 880;
  const IN_POINT = 0.12;
  const LEAD_SEC = 1.05;

  function canPlayWebm() {
    const v = document.createElement("video");
    return v.canPlayType('video/webm; codecs="vp9"') !== "";
  }

  function easeInOut(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  function drawCover(wctx, sw, sh, palette, src, vw, vh) {
    const scale = Math.max(sw / vw, sh / vh);
    const dw = vw * scale;
    const dh = vh * scale;
    const dx = (sw - dw) / 2;
    const dy = (sh - dh) / 2;
    wctx.fillStyle = palette.bg;
    wctx.fillRect(0, 0, sw, sh);
    wctx.drawImage(src, dx, dy, dw, dh);
  }

  return {
    async loadOceanClip() {
      const r = await fetch("/assets/hero-clips/manifest.json");
      if (!r.ok) throw new Error("manifest");
      const data = await r.json();
      const clip =
        data.clips?.find((c) => c.id === "watertexture") ||
        data.clips?.find((c) => c.category === "scenery") ||
        data.clips[0];
      if (!clip) throw new Error("no clip");
      return { ...clip, version: clip.version || data.version };
    },

    createState({ hero, mobile, reduced, clip }) {
      const pool = document.createElement("div");
      pool.className = "hero-video-pool";
      pool.hidden = true;
      pool.setAttribute("aria-hidden", "true");
      hero.appendChild(pool);

      const useWebm = canPlayWebm();
      const srcPath = useWebm ? clip.webm || clip.mp4 : clip.mp4 || clip.webm;
      const src =
        clip.version && !srcPath.includes("?")
          ? `${srcPath}?v=${clip.version}`
          : srcPath;

      function makeVideo() {
        const v = document.createElement("video");
        v.muted = true;
        v.playsInline = true;
        v.loop = false;
        v.preload = "auto";
        v.autoplay = !reduced;
        v.setAttribute("playsinline", "");
        v.setAttribute("webkit-playsinline", "");
        v.poster = clip.poster;
        v.src = src;
        pool.appendChild(v);
        return v;
      }

      const videos = [makeVideo(), makeVideo()];
      const posterImg = new Image();
      posterImg.decoding = "async";
      posterImg.src = clip.poster;
      let active = 0;
      let incoming = null;
      let blending = false;
      let blendT = 0;
      let blendStart = 0;
      let posterFade = reduced ? 0 : 1;
      let loadFade = 0;
      let primed = false;

      function segmentEnd(v) {
        const d = v?.duration;
        if (!d || !Number.isFinite(d)) return IN_POINT + 5.2;
        return Math.max(IN_POINT + 0.6, d - 0.08);
      }

      function keepPlaying(v) {
        if (!v) return false;
        if (v.ended) {
          try {
            v.currentTime = IN_POINT;
          } catch {
            /* */
          }
        }
        if (v.paused && v.readyState >= 2) v.play().catch(() => {});
        return v.readyState >= 2;
      }

      async function waitFirstFrame(v) {
        return new Promise((resolve) => {
          const finish = () => {
            if (typeof v.requestVideoFrameCallback === "function") {
              try {
                v.requestVideoFrameCallback(() => resolve());
                return;
              } catch {
                /* */
              }
            }
            resolve();
          };
          const warm = () => {
            try {
              v.currentTime = IN_POINT;
            } catch {
              /* */
            }
            v.play().catch(() => {});
            if (v.readyState >= 2) finish();
            else v.addEventListener("canplay", finish, { once: true });
          };
          if (v.readyState >= 1) warm();
          else v.addEventListener("loadeddata", warm, { once: true });
        });
      }

      async function prepare() {
        const v0 = videos[0];
        await waitFirstFrame(v0);
        for (const v of videos) {
          try {
            v.currentTime = IN_POINT;
          } catch {
            /* */
          }
          try {
            await v.play();
          } catch {
            /* */
          }
        }
        if (!reduced) {
          videos[1].pause();
          try {
            videos[1].currentTime = IN_POINT;
          } catch {
            /* */
          }
          primed = true;
          requestAnimationFrame(() => {
            loadFade = 1;
          });
        } else {
          videos[1].pause();
        }
      }

      function beginCrossfade() {
        if (blending || reduced) return;
        const next = active === 0 ? 1 : 0;
        const outV = videos[active];
        const inV = videos[next];
        blending = true;
        blendT = 0;
        blendStart = performance.now();
        incoming = next;
        try {
          inV.currentTime = IN_POINT;
        } catch {
          /* */
        }
        keepPlaying(outV);
        keepPlaying(inV);
      }

      function tickTiming() {
        if (reduced) return;
        const v = videos[active];
        if (!v) return;
        const end = segmentEnd(v);
        const remain = Number.isFinite(v.currentTime) ? end - v.currentTime : 0;

        if (blending && incoming != null) {
          keepPlaying(videos[active]);
          keepPlaying(videos[incoming]);
          blendT = Math.min(1, (performance.now() - blendStart) / CROSSFADE_MS);
          if (blendT >= 1) {
            videos[active]?.pause();
            active = incoming;
            incoming = null;
            blending = false;
            blendT = 0;
            keepPlaying(videos[active]);
          }
          return;
        }

        keepPlaying(v);
        if (remain > 0 && remain <= LEAD_SEC && primed) beginCrossfade();
        if (v.ended) beginCrossfade();
      }

      function drawPoster(wctx, sw, sh, palette) {
        if (posterImg.complete && posterImg.naturalWidth) {
          drawCover(wctx, sw, sh, palette, posterImg, posterImg.naturalWidth, posterImg.naturalHeight);
          return true;
        }
        return false;
      }

      function drawLayer(wctx, sw, sh, palette, v) {
        if (v && v.readyState >= 2) {
          drawCover(wctx, sw, sh, palette, v, v.videoWidth || 1280, v.videoHeight || 720);
          return true;
        }
        return drawPoster(wctx, sw, sh, palette);
      }

      function drawVideo(wctx, sw, sh, palette) {
        tickTiming();
        const mix = blending ? easeInOut(blendT) : 0;
        const off = document.createElement("canvas");
        off.width = sw;
        off.height = sh;
        const octx = off.getContext("2d");

        if (mix > 0 && incoming != null) {
          if (!drawLayer(octx, sw, sh, palette, videos[active])) drawPoster(octx, sw, sh, palette);
          wctx.drawImage(off, 0, 0);
          octx.clearRect(0, 0, sw, sh);
          if (!drawLayer(octx, sw, sh, palette, videos[incoming])) drawPoster(octx, sw, sh, palette);
          wctx.save();
          wctx.globalAlpha = mix;
          wctx.drawImage(off, 0, 0);
          wctx.restore();
        } else if (!drawLayer(wctx, sw, sh, palette, videos[active])) {
          drawPoster(wctx, sw, sh, palette);
        }

        const pf = reduced ? 0 : posterFade * (1 - Math.min(1, loadFade)) * 0.9;
        if (pf > 0.02 && clip.poster) {
          const img = new Image();
          img.src = clip.poster;
          if (img.complete && img.naturalWidth) {
            wctx.save();
            wctx.globalAlpha = pf;
            drawCover(wctx, sw, sh, palette, img, img.naturalWidth, img.naturalHeight);
            wctx.restore();
          }
        }
      }

      function tickPoster(dt) {
        if (posterFade <= 0) return;
        posterFade = Math.max(0, posterFade - dt / (reduced ? 400 : 650));
      }

      function pauseAll() {
        videos.forEach((v) => v.pause());
      }

      function stillFrame(wctx, sw, sh, palette) {
        wctx.fillStyle = palette.bg;
        wctx.fillRect(0, 0, sw, sh);
        const img = new Image();
        img.src = clip.poster;
        if (img.complete && img.naturalWidth) {
          drawCover(wctx, sw, sh, palette, img, img.naturalWidth, img.naturalHeight);
        } else {
          img.onload = () => drawCover(wctx, sw, sh, palette, img, img.naturalWidth, img.naturalHeight);
        }
      }

      return {
        clip,
        prepare,
        drawVideo,
        stillFrame,
        pauseAll,
        tickPoster,
        getBlendMix: () => 0,
      };
    },
  };
})();