import { useEffect, useRef, useState } from "react";

const previewPhrases = [
  "I love you",
  "Te amo",
  "Je t'aime",
  "愛してる",
  "사랑해",
  "我爱你",
  "أحبك",
  "Mahal kita",
  "Seni seviyorum",
  "Nakupenda",
  "Ik hou van jou",
  "Ti amo",
  "Я тебя люблю",
  "Miluji tě",
  "Kocham cię",
  "Eu te amo",
  "愛してる",
  "Szeretlek",
  "Nakupenda",
  "Te iubesc",
  "Ngiyakuthanda",
  "Mən səni sevirəm",
  "আমি তোমাকে ভালোবাসি",
  "אני אוהב אותך",
  "Ես քեզ սիրում եմ",
  "Σ' αγαπώ",
  "Maite zaitut",
  "Kuv hlub koj",
  "Kei te aroha au i a koe",
  "Ndagukunda",
  "T'estimo",
  "আমি তোমায় ভালোবাসি",
];

type CanvasPreviewProps = {
  paused: boolean;
};

function CanvasPreview({ paused }: CanvasPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef(paused);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    let width = 0;
    let height = 0;
    let elapsed = 0;
    let previousFrame = 0;
    let animationFrame = 0;

    const stars = Array.from({ length: 72 }, () => ({
      x: Math.random(),
      y: Math.random(),
      radius: Math.random() * 1.4 + 0.35,
      phase: Math.random() * Math.PI * 2,
    }));
    const heartPath = Array.from({ length: 720 }, (_, index) => {
      const angle = (index / 720) * Math.PI * 2;
      return [
        16 * Math.sin(angle) ** 3,
        13 * Math.cos(angle) - 5 * Math.cos(2 * angle) - 2 * Math.cos(3 * angle) - Math.cos(4 * angle),
      ];
    });
    const heartDistances = [0];
    for (let index = 1; index < heartPath.length; index += 1) {
      const previous = heartPath[index - 1];
      const current = heartPath[index];
      heartDistances.push(heartDistances[index - 1] + Math.hypot(current[0] - previous[0], current[1] - previous[1]));
    }
    const heartLength = heartDistances[heartDistances.length - 1];
    let heartPathIndex = 1;
    const phrases = Array.from({ length: 30 }, (_, index) => {
      const distance = (index / 30) * heartLength;
      while (heartPathIndex < heartDistances.length - 1 && heartDistances[heartPathIndex] < distance) {
        heartPathIndex += 1;
      }
      const previousDistance = heartDistances[heartPathIndex - 1];
      const segmentLength = heartDistances[heartPathIndex] - previousDistance;
      const segmentProgress = segmentLength === 0 ? 0 : (distance - previousDistance) / segmentLength;
      const previous = heartPath[heartPathIndex - 1];
      const current = heartPath[heartPathIndex];
      return {
        text: previewPhrases[index % previewPhrases.length],
        x: previous[0] + (current[0] - previous[0]) * segmentProgress,
        y: previous[1] + (current[1] - previous[1]) * segmentProgress,
        phase: Math.random() * Math.PI * 2,
        color: index % 5 === 0 ? "#ff9aca" : index % 3 === 0 ? "#6de5d2" : "#a5ffbe",
      };
    });

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      if (bounds.width === 0 || bounds.height === 0) return;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      width = bounds.width;
      height = bounds.height;
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    window.addEventListener("resize", resize);
    resize();

    const render = (timestamp: number) => {
      animationFrame = window.requestAnimationFrame(render);
      if (pausedRef.current || width === 0 || height === 0) return;

      const delta = Math.min((timestamp - previousFrame) / 1000, 0.05) || 0;
      previousFrame = timestamp;
      elapsed += delta;
      const centerX = width / 2;
      const centerY = height / 2;
      const scale = Math.min(width / 38, height / 28) * 0.72;

      context.clearRect(0, 0, width, height);
      const background = context.createRadialGradient(centerX, centerY, 0, centerX, centerY, Math.max(width, height) * 0.72);
      background.addColorStop(0, "#14251e");
      background.addColorStop(0.48, "#0b1212");
      background.addColorStop(1, "#070a0c");
      context.fillStyle = background;
      context.fillRect(0, 0, width, height);

      for (const star of stars) {
        const glow = 0.3 + (Math.sin(elapsed * 1.3 + star.phase) + 1) * 0.32;
        context.globalAlpha = glow;
        context.fillStyle = star.phase % 2 > 1 ? "#a5ffbe" : "#c1d7ff";
        context.beginPath();
        context.arc(star.x * width, star.y * height, star.radius, 0, Math.PI * 2);
        context.fill();
      }

      context.globalAlpha = 1;
      context.save();
      context.translate(centerX, centerY);
      context.rotate(Math.sin(elapsed * 0.16) * 0.08);
      context.beginPath();
      context.ellipse(0, 0, scale * 17.5, scale * 12, -0.12, 0, Math.PI * 2);
      context.strokeStyle = "rgba(109, 229, 210, 0.12)";
      context.lineWidth = 1;
      context.stroke();
      context.beginPath();
      context.ellipse(0, 0, scale * 13, scale * 17, 0.4, 0, Math.PI * 2);
      context.strokeStyle = "rgba(141, 244, 174, 0.1)";
      context.stroke();
      context.restore();

      const pulse = 1 + Math.sin(elapsed * 1.6) * 0.035;
      for (const phrase of phrases) {
        const { x: heartX, y: heartY, phase, text, color } = phrase;
        const driftX = Math.cos(elapsed * 0.35 + phase) * 5;
        const driftY = Math.sin(elapsed * 0.48 + phase) * 5;
        const x = centerX + heartX * scale * pulse + driftX;
        const y = centerY - heartY * scale * pulse + driftY;
        const opacity = 0.43 + (Math.sin(elapsed * 1.1 + phase) + 1) * 0.24;
        context.globalAlpha = opacity;
        context.font = `500 ${Math.max(7, Math.min(9, width / 42))}px "Segoe UI", sans-serif`;
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillStyle = color;
        context.shadowColor = color;
        context.shadowBlur = 8;
        context.fillText(text, x, y, Math.min(82, width * 0.3));
      }

      context.globalAlpha = 1;
      context.shadowColor = "rgba(141, 244, 174, 0.9)";
      context.shadowBlur = 18;
      context.fillStyle = "#eef9f1";
      context.font = `600 ${Math.max(12, Math.min(18, width / 21))}px "Segoe UI", sans-serif`;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText("I LOVE YOU", centerX, centerY, width * 0.48);
      context.shadowBlur = 0;
    };

    animationFrame = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="home-universe-canvas" aria-hidden="true" />;
}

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
            <CanvasPreview paused={minimized} />
            <span className="home-universe-live-label"><i aria-hidden="true" /> LIVE PREVIEW</span>
            <span className="universe-visual-caption">CLICK TO ENTER THE STORY</span>
          </div>
        </a>
      </div>
      {status && <span className="home-universe-status" role="status">{status}</span>}
    </div>
  );
}
