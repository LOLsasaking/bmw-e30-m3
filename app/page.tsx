"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { OVERLAY_HTML } from "./overlay.html";

const Scene3D = dynamic(() => import("./Scene3D"), { ssr: false });

const LINKS: Record<string, { url?: string; hash?: string }> = {
  ih0dz: { hash: "is2o1-2" }, // Learn More -> intro
  "ih0dz-5": { url: "https://www.autoscout24.com/lst/bmw/m3/ve_e30" }, // Find a used BMW
};

function LoadingScreen({ done }: { done: boolean }) {
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (done) {
      const t = setTimeout(() => setGone(true), 900);
      return () => clearTimeout(t);
    }
  }, [done]);
  if (gone) return null;
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 100,
        background: "#000",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "8vh",
        opacity: done ? 0 : 1,
        transition: "opacity 0.8s ease",
        pointerEvents: done ? "none" : "auto",
      }}
    >
      <div
        style={{
          fontFamily: "futura-heavy-font, sans-serif",
          color: "#fff",
          fontSize: "clamp(40px, 6.5vw, 96px)",
          lineHeight: 1.05,
          textAlign: "center",
          textTransform: "uppercase",
        }}
      >
        Build by car maniacs,
        <br />
        for car maniacs.
      </div>
      <img src="/assets/logo-bmw.svg" alt="BMW" style={{ width: "clamp(80px, 8vw, 120px)" }} />
    </div>
  );
}

export default function Home() {
  const [ready, setReady] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // overlay interactivity: links + audio toggle
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const el = (e.target as HTMLElement)?.closest("[id]");
      if (!el) return;
      let cur: HTMLElement | null = el as HTMLElement;
      while (cur) {
        const conf = LINKS[cur.id];
        if (conf) {
          if (conf.url) window.open(conf.url, "_blank");
          if (conf.hash) document.getElementById(conf.hash)?.scrollIntoView({ behavior: "smooth" });
          return;
        }
        if (cur.id === "iwik7") {
          const a = audioRef.current;
          const icon = cur.querySelector("div") as HTMLDivElement | null;
          if (a) {
            if (a.paused) {
              a.play().catch(() => {});
              if (icon) icon.style.backgroundImage = "url('/assets/audio-on.svg')";
            } else {
              a.pause();
              if (icon) icon.style.backgroundImage = "url('/assets/audio-off.svg')";
            }
          }
          return;
        }
        cur = cur.parentElement;
      }
    };
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, []);

  // scroll-driven fades, mirrored from the site's scrollAnimations config
  useEffect(() => {
    const vh = () => window.innerHeight;
    const clamp = (v: number) => Math.min(1, Math.max(0, v));
    let raf = 0;

    const ramp = () => vh() * 0.35;
    const rect = (id: string) => document.getElementById(id)?.getBoundingClientRect();
    const setOp = (id: string, o: number) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.style.opacity = String(o);
      el.style.pointerEvents = o < 0.15 ? "none" : "";
    };

    const apply = () => {
      raf = 0;
      // hero text (fixed): visible at top, gone once the hero scroll area is spent
      const hero = rect("ixjuf");
      if (hero) setOp("izl83", clamp((hero.bottom - vh() * 0.5) / ramp()));

      // stats + engine: fixed text, in/out with their spacer sections
      for (const [elId, secId] of [
        ["i1vurs", "is2o1-2-2"],
        ["i1vurs-2", "is2o1-2-2-3"],
      ] as const) {
        const r = rect(secId);
        if (!r) continue;
        setOp(elId, Math.min(clamp((vh() - r.top) / ramp()), clamp(r.bottom / ramp())));
      }

      // IAA quote: fades in with its section, out when the black section arrives
      const q = rect("is2o1-2-2-3-2");
      const racing = rect("is2o1-2-6");
      if (q && racing) {
        setOp("ios9ah-2", Math.min(clamp((vh() - q.top) / ramp()), clamp(racing.top / ramp())));
      }

      // ETERNAL CLASSIC block: fades in with the CTA section, stays
      const cta = rect("is2o1-2-2-2-2-2");
      if (cta) setOp("izl83-3", clamp((vh() - cta.top) / ramp()));

      // video block: scales up as it enters
      const vid = document.getElementById("is2o1-2-5-2-2");
      if (vid) {
        const r = vid.getBoundingClientRect();
        const t = clamp((vh() - r.top) / vh());
        vid.style.transform = `scale(${0.7 + 0.3 * t})`;
        vid.style.transformOrigin = "center top";
      }
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // dismiss the loading screen once the model file is in cache
  useEffect(() => {
    let alive = true;
    fetch("/assets/converted-model-1738406100451.glb")
      .then(() => alive && setTimeout(() => setReady(true), 1200))
      .catch(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <>
      <LoadingScreen done={ready} />
      <Scene3D />
      {/* soundtrack not bundled — drop any mp3 at public/assets/soundtrack.mp3 */}
      <audio ref={audioRef} src="/assets/soundtrack.mp3" loop preload="none" />
      <div style={{ position: "relative", zIndex: 1 }} dangerouslySetInnerHTML={{ __html: OVERLAY_HTML }} />
    </>
  );
}
