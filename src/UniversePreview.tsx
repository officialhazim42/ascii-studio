import { lazy, Suspense, useEffect, useRef, useState } from "react";

const UniverseExperience = lazy(() => import("./UniverseExperience"));

export default function UniversePreview({ href }: { href: string }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const fullscreenRef = useRef(false);
  const [minimized, setMinimized] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    const card = cardRef.current;
    const onFullscreenChange = () => {
      if (document.fullscreenElement === card) {
        fullscreenRef.current = true;
        setExpanded(true);
        setMinimized(false);
      } else if (fullscreenRef.current) {
        fullscreenRef.current = false;
        setExpanded(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !expanded) return;
      if (document.fullscreenElement === card && document.exitFullscreen) {
        void document.exitFullscreen().catch((cause: unknown) => {
          setStatus(cause instanceof Error ? `Could not exit fullscreen: ${cause.message}` : "Could not exit fullscreen.");
        });
      } else setExpanded(false);
    };

    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("keydown", onKeyDown);
    document.body.classList.toggle("universe-preview-expanded", expanded);
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("keydown", onKeyDown);
      document.body.classList.remove("universe-preview-expanded");
    };
  }, [expanded]);

  const minimize = async () => {
    const card = cardRef.current;
    if (document.fullscreenElement === card && document.exitFullscreen) {
      try {
        await document.exitFullscreen();
      } catch (cause) {
        setStatus(cause instanceof Error ? `Could not exit fullscreen: ${cause.message}` : "Could not exit fullscreen.");
        return;
      }
    }
    setExpanded(false);
    setMinimized(true);
    setStatus("");
  };

  const toggleExpanded = async () => {
    const card = cardRef.current;
    if (expanded) {
      if (document.fullscreenElement === card && document.exitFullscreen) {
        try {
          await document.exitFullscreen();
        } catch (cause) {
          setStatus(cause instanceof Error ? `Could not exit fullscreen: ${cause.message}` : "Could not exit fullscreen.");
        }
      } else {
        setExpanded(false);
      }
      return;
    }

    setMinimized(false);
    setStatus("");
    setExpanded(true);
    if (!card?.requestFullscreen) return;

    fullscreenRef.current = true;
    try {
      await card.requestFullscreen();
    } catch (cause) {
      fullscreenRef.current = false;
      setStatus(cause instanceof Error
        ? `Fullscreen unavailable; using the expanded preview instead. ${cause.message}`
        : "Fullscreen unavailable; using the expanded preview instead.");
    }
  };

  const className = [
    "home-universe-card",
    minimized ? "is-minimized" : "",
    expanded ? "is-expanded" : "",
  ].filter(Boolean).join(" ");

  return (
    <div className={className} ref={cardRef}>
      <div className="home-universe-topbar">
        <span className="home-universe-window-label">
          <i aria-hidden="true" />
          {minimized ? "PREVIEW MINIMIZED" : "UNIVERSE / LIVE PARTICLE PREVIEW"}
        </span>
        <div className="home-universe-window-controls" role="group" aria-label="Preview window controls">
          <button
            className="home-universe-window-button"
            type="button"
            aria-label={minimized ? "Restore preview" : "Minimize preview"}
            title={minimized ? "Restore preview" : "Minimize preview"}
            onClick={minimized ? () => { setMinimized(false); setStatus(""); } : minimize}
          ><span aria-hidden="true">{minimized ? "□" : "−"}</span></button>
          <button
            className="home-universe-window-button"
            type="button"
            aria-label={expanded ? "Restore preview size" : "Maximize preview"}
            title={expanded ? "Restore preview size" : "Maximize preview"}
            aria-pressed={expanded}
            onClick={() => void toggleExpanded()}
          ><span aria-hidden="true">{expanded ? "↙" : "□"}</span></button>
        </div>
      </div>
      <div className="home-universe-card-body" hidden={minimized}>
        <a
          className="home-universe-link"
          href={href}
          aria-label="Open the full Every Universe Says I Love You interactive experience"
        >
          <div className="home-universe-copy">
            <span className="eyebrow">A DIFFERENT KIND OF CREATION</span>
            <h2 id="universe-promo-title">Every universe says <span>I love you.</span></h2>
            <p>Step into a living field of multilingual particles. Enter a name and watch the stars become a heart, a galaxy, a rose, and a message made just for you.</p>
            <span className="button button-primary">Enter the universe <span aria-hidden="true">↗</span></span>
          </div>
          <div className="home-universe-visual">
            <Suspense fallback={<div className="universe-preview-loading" aria-hidden="true" />}>
              <UniverseExperience preview paused={minimized} />
            </Suspense>
            <span className="home-universe-live-label"><i aria-hidden="true" /> LIVE PREVIEW</span>
            <span className="universe-visual-caption">CLICK TO ENTER THE STORY</span>
          </div>
        </a>
      </div>
      {status && <span className="home-universe-status" role="status">{status}</span>}
    </div>
  );
}
