import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  drawAsciiFrame,
  type VideoAnimationTiming,
  renderEyePixels,
  type AsciiOptions,
  type CharacterSet,
  type EyeAnimation,
  type RenderMode,
  type VideoAnimation as VideoAnimationEffect,
  type VideoStyle,
  videoAnimations,
  videoStyles,
} from "./ascii";
import UniversePreview from "./UniversePreview";

const UniverseExperience = lazy(() => import("./UniverseExperience"));

type StudioMode = "image" | "video";
type AnimationStyle = "still" | "fall" | "wave" | "circle" | "snow";
type Theme = "dark" | "light";
const SITE_BASE = "/ascii-studio";
type ImageSource = { file: File; url: string };
type VideoSource = { file: File; url: string };
type VideoAnimation = EyeAnimation | null;
type ExportPreview = { blob: Blob; url: string; type: string; extension: string };
type VideoExportPreview = ExportPreview & {
  duration: number;
  width: number;
  height: number;
  style: string;
};

const initialOptions: AsciiOptions = {
  columns: 100,
  fontSize: 12,
  brightness: 0,
  contrast: 0,
  characterSet: "standard",
  customCharacters: " .:-=+*#%@",
  mode: "mono",
  videoStyle: "classic",
  foreground: "#d8f6df",
  background: "#080d0a",
  invert: false,
  flipHorizontal: false,
  suppressRedSpot: true,
  adaptiveContrast: true,
  snowReveal: false,
  snowDuration: 3,
  snowDrift: 0.35,
};

const formatBytes = (bytes: number) => {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Icon({
  name,
  size = 18,
}: {
  name: "image" | "video" | "arrow" | "upload" | "download" | "play" | "spark" | "lock" | "menu";
  size?: number;
}) {
  const paths: Record<typeof name, ReactNode> = {
    image: <><rect x="3" y="3" width="18" height="18" rx="3" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" /></>,
    video: <><rect x="3" y="5" width="13" height="14" rx="2" /><path d="m16 10 5-3v10l-5-3" /></>,
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    upload: <><path d="M12 16V4" /><path d="m7 9 5-5 5 5" /><path d="M4 20h16" /></>,
    download: <><path d="M12 4v12" /><path d="m7 11 5 5 5-5" /><path d="M4 20h16" /></>,
    play: <path d="m8 5 12 7-12 7z" />,
    spark: <><path d="m12 3 1.8 6.2L20 11l-6.2 1.8L12 19l-1.8-6.2L4 11l6.2-1.8L12 3Z" /><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" /></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /><path d="M12 14v3" /></>,
    menu: <><path d="M4 7h16" /><path d="M4 12h16" /><path d="M4 17h16" /></>,
  };

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}

function RangeControl({
  label,
  value,
  min,
  max,
  step = 1,
  suffix = "",
  disabled = false,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  disabled?: boolean;
  onChange: (value: number) => void;
}) {
  return (
    <label className="range-control">
      <span className="control-label">
        {label} <output>{value}{suffix}</output>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.currentTarget.value))}
      />
      <span className="range-ends"><span>{min}{suffix}</span><span>{max}{suffix}</span></span>
    </label>
  );
}

function ControlPanel({
  options,
  onChange,
  isVideo = false,
  fps = 12,
  onFpsChange,
  onReset,
  disabled = false,
}: {
  options: AsciiOptions;
  onChange: <K extends keyof AsciiOptions>(key: K, value: AsciiOptions[K]) => void;
  isVideo?: boolean;
  fps?: number;
  onFpsChange?: (fps: number) => void;
  onReset?: () => void;
  disabled?: boolean;
}) {
  return (
    <aside className="control-panel">
      <div className="panel-title">
        <div>
          <span className="eyebrow">TUNE YOUR OUTPUT</span>
          <h3>Render settings</h3>
        </div>
        <div className="panel-title-actions">
          {onReset && <button className="quiet-button reset-button" type="button" disabled={disabled} onClick={onReset}>Reset</button>}
          <span className="settings-mark">⌘</span>
        </div>
      </div>

      {isVideo && (
        <label className="select-control video-style-control">
          <span className="control-label">ASCII video style</span>
          <select
            value={options.videoStyle}
            disabled={disabled}
            onChange={(event) => onChange("videoStyle", event.currentTarget.value as VideoStyle)}
          >
            {videoStyles.map((style) => <option key={style.value} value={style.value}>{style.label}</option>)}
          </select>
        </label>
      )}

      <label className="select-control">
        <span className="control-label">Character set</span>
        <select
          value={options.characterSet}
          disabled={disabled}
          onChange={(event) => onChange("characterSet", event.currentTarget.value as CharacterSet)}
        >
          <option value="standard">Standard · balanced</option>
          <option value="blocks">Block shades</option>
          <option value="minimal">Minimal</option>
          <option value="dense">Dense detail</option>
          <option value="custom">Custom symbols</option>
        </select>
      </label>

      {(options.characterSet === "custom" || (isVideo && options.videoStyle === "custom")) && (
        <label className="select-control">
          <span className="control-label">Your symbols</span>
          <input
            className="text-input"
            type="text"
            maxLength={24}
            disabled={disabled}
            value={options.customCharacters}
            onChange={(event) => onChange("customCharacters", event.currentTarget.value)}
            aria-label="Custom ASCII character ramp"
            spellCheck={false}
          />
          <span className="field-hint">Dark to bright, left to right</span>
        </label>
      )}

      <div className="mode-control">
        <span className="control-label">Color treatment</span>
        <div className="segmented" role="group" aria-label="Color treatment">
          {([
            ["mono", "Mono"],
            ["color", "Full color"],
            ["terminal", "Terminal"],
            ["custom", "Custom"],
          ] as [RenderMode, string][]).map(([value, label]) => (
            <button
              className={options.mode === value ? "segment active" : "segment"}
              type="button"
              disabled={disabled}
              key={value}
              onClick={() => onChange("mode", value)}
              aria-pressed={options.mode === value}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="render-toggles">
        <label><input type="checkbox" checked={options.invert} disabled={disabled} onChange={(event) => onChange("invert", event.currentTarget.checked)} /> Invert tones</label>
        <label><input type="checkbox" checked={options.flipHorizontal} disabled={disabled} onChange={(event) => onChange("flipHorizontal", event.currentTarget.checked)} /> Flip horizontally</label>
        {isVideo && (
          <>
            <label><input type="checkbox" checked={options.suppressRedSpot} disabled={disabled} onChange={(event) => onChange("suppressRedSpot", event.currentTarget.checked)} /> Soften concentrated red spots</label>
            <label><input type="checkbox" checked={options.adaptiveContrast} disabled={disabled} onChange={(event) => onChange("adaptiveContrast", event.currentTarget.checked)} /> Adaptive local contrast</label>
            <label><input type="checkbox" checked={options.snowReveal} disabled={disabled} onChange={(event) => onChange("snowReveal", event.currentTarget.checked)} /> Snowfall reveal</label>
          </>
        )}
      </div>

      <RangeControl
        label="Character density"
        value={options.columns}
        min={40}
        max={160}
        suffix=" cols"
        disabled={disabled}
        onChange={(value) => onChange("columns", value)}
      />
      <RangeControl
        label="Font size"
        value={options.fontSize}
        min={8}
        max={18}
        suffix=" px"
        disabled={disabled}
        onChange={(value) => onChange("fontSize", value)}
      />
      <RangeControl
        label="Brightness"
        value={options.brightness}
        min={-60}
        max={60}
        disabled={disabled}
        onChange={(value) => onChange("brightness", value)}
      />
      <RangeControl
        label="Contrast"
        value={options.contrast}
        min={-60}
        max={60}
        disabled={disabled}
        onChange={(value) => onChange("contrast", value)}
      />

      <div className="color-controls">
        {options.mode !== "color" && options.mode !== "terminal" && (
          <label className="color-control">
            <span className="control-label">Text color</span>
            <span className="color-input-wrap">
              <input
                type="color"
                value={options.foreground}
                disabled={disabled}
                onChange={(event) => onChange("foreground", event.currentTarget.value)}
                aria-label="ASCII text color"
              />
              <code>{options.foreground.toUpperCase()}</code>
            </span>
          </label>
        )}
        <label className="color-control">
          <span className="control-label">Background</span>
          <span className="color-input-wrap">
            <input
              type="color"
              value={options.background}
              disabled={disabled}
              onChange={(event) => onChange("background", event.currentTarget.value)}
              aria-label="ASCII background color"
            />
            <code>{options.background.toUpperCase()}</code>
          </span>
        </label>
      </div>

      {isVideo && onFpsChange && (
        <RangeControl label="Render rate" value={fps} min={6} max={24} suffix=" fps" disabled={disabled} onChange={onFpsChange} />
      )}
      {isVideo && options.snowReveal && (
        <>
          <RangeControl label="Snowfall duration" value={options.snowDuration} min={1} max={8} step={0.5} suffix=" s" disabled={disabled} onChange={(value) => onChange("snowDuration", value)} />
          <RangeControl label="Snow drift" value={options.snowDrift} min={0} max={1} step={0.05} suffix="×" disabled={disabled} onChange={(value) => onChange("snowDrift", value)} />
        </>
      )}
      <p className="panel-note"><Icon name="spark" size={15} /> Adjustments update the real pixel render.</p>
    </aside>
  );
}

function UploadZone({
  kind,
  onFile,
  accept,
  helper,
}: {
  kind: "image" | "video";
  onFile: (file: File) => void;
  accept: string;
  helper: string;
}) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) onFile(file);
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    if (file) onFile(file);
    event.currentTarget.value = "";
  };

  return (
    <div
      className={`upload-zone${dragging ? " is-dragging" : ""}`}
      onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
      onDragLeave={(event) => {
        const nextTarget = event.relatedTarget;
        if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) setDragging(false);
      }}
      onDrop={handleDrop}
    >
      <div className="upload-icon"><Icon name={kind === "image" ? "image" : "video"} size={24} /></div>
      <h3>Drop your {kind} here</h3>
      <p>or <button type="button" className="text-button" onClick={() => inputRef.current?.click()}>browse files</button> from your device</p>
      <span className="upload-helper">{helper}</span>
      <input ref={inputRef} type="file" accept={accept} onChange={handleChange} hidden />
    </div>
  );
}

function ImageConverter({
  options,
  onChange,
  onReset,
}: {
  options: AsciiOptions;
  onChange: <K extends keyof AsciiOptions>(key: K, value: AsciiOptions[K]) => void;
  onReset: () => void;
}) {
  const [image, setImage] = useState<ImageSource | null>(null);
  const [loadedImage, setLoadedImage] = useState<HTMLImageElement | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [frameText, setFrameText] = useState("");
  const [animationStyle, setAnimationStyle] = useState<AnimationStyle>("fall");
  const [animationSpeed, setAnimationSpeed] = useState(1);
  const [animationKey, setAnimationKey] = useState(0);
  const [animationRunning, setAnimationRunning] = useState(false);
  const [recordingAnimation, setRecordingAnimation] = useState(false);
  const [canRecordAnimation, setCanRecordAnimation] = useState(false);
  const [animationPreview, setAnimationPreview] = useState<ExportPreview | null>(null);
  const outputRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<HTMLCanvasElement>(null);
  const sampleRef = useRef<HTMLCanvasElement>(null);
  const animationRecorderRef = useRef<MediaRecorder | null>(null);
  const animationStreamRef = useRef<MediaStream | null>(null);
  const animationTimerRef = useRef<number | null>(null);
  const supportedExtensions = /\.(jpe?g|png|webp)$/i;

  useEffect(() => {
    setCanRecordAnimation(
      typeof MediaRecorder !== "undefined" &&
      typeof HTMLCanvasElement.prototype.captureStream === "function",
    );
    return () => {
      if (animationTimerRef.current !== null) window.clearTimeout(animationTimerRef.current);
      const recorder = animationRecorderRef.current;
      if (recorder?.state === "recording") {
        recorder.ondataavailable = null;
        recorder.onerror = null;
        recorder.onstop = null;
        recorder.stop();
      }
      animationStreamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const receiveFile = useCallback((file: File) => {
    setError("");
    setMessage("");
    if (!file.type.startsWith("image/") || !supportedExtensions.test(file.name)) {
      setError("Choose a JPG, JPEG, PNG, or WEBP image.");
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setError("This image is over 50 MB. Try a smaller image for a smoother render.");
      return;
    }
    setLoadedImage(null);
    setFrameText("");
    setImage({ file, url: URL.createObjectURL(file) });
  }, []);

  useEffect(() => {
    if (!image) return;
    const element = new Image();
    element.onload = () => {
      if (element.naturalWidth * element.naturalHeight > 40_000_000) {
        setError("This image is over 40 megapixels. Choose a smaller image to avoid excessive browser memory use.");
        return;
      }
      setLoadedImage(element);
      setError("");
    };
    element.onerror = () => setError("This image could not be decoded by your browser.");
    element.src = image.url;
    return () => {
      element.onload = null;
      element.onerror = null;
      URL.revokeObjectURL(image.url);
    };
  }, [image]);

  useEffect(() => {
    if (!loadedImage || !outputRef.current || !sampleRef.current) return;
    try {
      const result = drawAsciiFrame(
        loadedImage,
        loadedImage.naturalWidth,
        loadedImage.naturalHeight,
        outputRef.current,
        sampleRef.current,
        options,
      );
      setFrameText(result.text);
      setError("");
    } catch (renderError) {
      setError(renderError instanceof Error ? renderError.message : "The image could not be converted.");
    }
  }, [loadedImage, options]);

  useEffect(() => {
    setAnimationPreview(null);
  }, [loadedImage, options, animationStyle, animationSpeed]);

  useEffect(() => () => {
    if (animationPreview) URL.revokeObjectURL(animationPreview.url);
  }, [animationPreview]);

  useEffect(() => {
    const source = outputRef.current;
    const target = animationRef.current;
    if (!loadedImage || !source || !target || !source.width || !source.height) return;
    const context = target.getContext("2d");
    if (!context) {
      setError("This browser could not create a canvas for the animation preview.");
      return;
    }

    target.width = source.width;
    target.height = source.height;
    if (animationStyle === "still" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      context.drawImage(source, 0, 0);
      setAnimationRunning(false);
      return;
    }

    const lineHeight = options.fontSize * 1.18;
    const rows = Math.max(1, Math.round(source.height / lineHeight));
    const duration = 1800 / animationSpeed;
    let startTime = 0;
    let frameId = 0;

    const drawFrame = (now: number) => {
      if (!startTime) startTime = now;
      const elapsed = Math.min(now - startTime, duration);
      context.fillStyle = options.background;
      context.fillRect(0, 0, target.width, target.height);

      if (animationStyle === "circle") {
        const progress = elapsed / duration;
        context.save();
        context.beginPath();
        context.arc(
          target.width / 2,
          target.height / 2,
          Math.hypot(target.width, target.height) * progress,
          0,
          Math.PI * 2,
        );
        context.clip();
        context.drawImage(source, 0, 0);
        context.restore();
      } else if (animationStyle === "snow") {
        const cellWidth = options.fontSize * 0.62;
        const blockWidth = cellWidth * 3;
        const blockHeight = lineHeight * 2;
        const columns = Math.ceil(source.width / blockWidth);
        const blockRows = Math.ceil(source.height / blockHeight);
        for (let row = 0; row < blockRows; row += 1) {
          for (let column = 0; column < columns; column += 1) {
            const left = column * blockWidth;
            const top = row * blockHeight;
            const width = Math.min(blockWidth, source.width - left);
            const height = Math.min(blockHeight, source.height - top);
            const seed = Math.abs(Math.sin((row * columns + column + 1) * 12.9898) * 43758.5453) % 1;
            const delay = seed * duration * 0.58;
            const progress = Math.max(0, Math.min(1, (elapsed - delay) / (duration * 0.4)));
            if (progress === 0) continue;
            const offset = (1 - progress) * (target.height + top);
            context.globalAlpha = 0.35 + progress * 0.65;
            context.drawImage(source, left, top, width, height, left, top - offset, width, height);
          }
        }
      } else {
        for (let row = 0; row < rows; row += 1) {
          const stagger = animationStyle === "fall"
            ? (row / Math.max(1, rows - 1)) * duration * 0.55
            : ((Math.sin((row / rows) * Math.PI * 4) + 1) / 2) * duration * 0.4;
          const progress = Math.max(0, Math.min(1, (elapsed - stagger) / (duration * 0.45)));
          if (progress === 0) continue;

          const top = row * lineHeight;
          const height = Math.min(lineHeight + 1, source.height - top);
          const offset = (1 - progress) * lineHeight * 1.6;
          context.globalAlpha = progress;
          context.drawImage(source, 0, top, source.width, height, 0, top - offset, source.width, height);
        }
      }
      context.globalAlpha = 1;

      if (elapsed < duration) {
        setAnimationRunning(true);
        frameId = requestAnimationFrame(drawFrame);
      } else {
        context.drawImage(source, 0, 0);
        setAnimationRunning(false);
      }
    };

    frameId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(frameId);
  }, [loadedImage, options, animationStyle, animationSpeed, animationKey]);

  const savePng = () => {
    const canvas = outputRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) {
        setError("The browser could not create a PNG download.");
        return;
      }
      downloadBlob(blob, "ascii-studio.png");
      setMessage("PNG artwork downloaded.");
    }, "image/png");
  };

  const saveText = () => {
    if (!frameText) return;
    downloadBlob(new Blob([frameText], { type: "text/plain;charset=utf-8" }), "ascii-studio.txt");
    setMessage("Text artwork downloaded.");
  };

  const stopAnimationExport = () => {
    const recorder = animationRecorderRef.current;
    if (recorder?.state === "recording") recorder.stop();
  };

  const exportAnimation = () => {
    const canvas = animationRef.current;
    if (!canvas || !canRecordAnimation) {
      setError("This browser does not support recording the animation preview.");
      return;
    }

    try {
      const stream = canvas.captureStream(24);
      animationStreamRef.current = stream;
      const formats = ["video/webm;codecs=vp8", "video/webm;codecs=vp9", "video/webm"];
      const mimeType = formats.find((format) => MediaRecorder.isTypeSupported(format));
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      const chunks: Blob[] = [];
      animationRecorderRef.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };
      recorder.onerror = () => {
        if (animationTimerRef.current !== null) window.clearTimeout(animationTimerRef.current);
        setRecordingAnimation(false);
        setError("The browser encountered an error while recording this animation.");
        stream.getTracks().forEach((track) => track.stop());
        animationStreamRef.current = null;
        animationRecorderRef.current = null;
      };
      recorder.onstop = () => {
        if (animationTimerRef.current !== null) window.clearTimeout(animationTimerRef.current);
        stream.getTracks().forEach((track) => track.stop());
        animationStreamRef.current = null;
        animationRecorderRef.current = null;
        setRecordingAnimation(false);
        const type = recorder.mimeType || mimeType || "video/webm";
        const result = new Blob(chunks, { type });
        if (!result.size) {
          setError("No animation frames were captured. Replay the effect and try again.");
          return;
        }
        const extension = type.includes("mp4") ? "mp4" : "webm";
        setAnimationPreview({ blob: result, url: URL.createObjectURL(result), type, extension });
        setMessage("Animation preview is ready. Review it before downloading.");
      };
      recorder.start(250);
      setError("");
      setMessage("");
      setRecordingAnimation(true);
      setAnimationKey((current) => current + 1);
      animationTimerRef.current = window.setTimeout(
        stopAnimationExport,
        1800 / animationSpeed + 500,
      );
    } catch (exportError) {
      animationStreamRef.current?.getTracks().forEach((track) => track.stop());
      setRecordingAnimation(false);
      setError(
        exportError instanceof Error
          ? `Animation export could not start: ${exportError.message}`
          : "Animation export could not start in this browser.",
      );
    }
  };

  return (
    <div className="tool-layout">
      <div className="tool-main">
        {!image ? (
          <UploadZone
            kind="image"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            helper="JPG · JPEG · PNG · WEBP  /  Up to 50 MB"
            onFile={receiveFile}
          />
        ) : (
          <>
            <div className="media-toolbar">
              <div className="file-detail">
                <span className="file-chip">IMG</span>
                <div><strong>{image.file.name}</strong><span>{formatBytes(image.file.size)}{loadedImage ? ` · ${loadedImage.naturalWidth} × ${loadedImage.naturalHeight}` : " · Reading image…"}</span></div>
              </div>
              <button type="button" className="quiet-button" disabled={recordingAnimation} onClick={() => { setImage(null); setLoadedImage(null); setFrameText(""); setError(""); setMessage(""); }}>
                Replace file
              </button>
            </div>
            <div className="preview-grid image-preview-grid">
              <section className="preview-card">
                <div className="preview-heading"><span>ORIGINAL</span><span className="preview-dot" /></div>
                <div className="preview-stage original-stage">
                  <img src={image.url} alt={`Original ${image.file.name}`} />
                </div>
              </section>
              <section className="preview-card ascii-card">
                <div className="preview-heading"><span>ASCII OUTPUT</span><span className={animationRunning ? "live-label" : "live-label muted-live"}><i /> {animationRunning ? "ANIMATING" : "READY"}</span></div>
                <div className="preview-stage ascii-stage">
                  {!loadedImage && <div className="rendering-state"><span className="spinner" /> Reading image…</div>}
                  <canvas ref={outputRef} className="render-source-canvas" aria-hidden="true" />
                  <canvas ref={animationRef} aria-label="Animated ASCII image preview" style={{ visibility: loadedImage ? "visible" : "hidden" }} />
                </div>
              </section>
            </div>
            <div className="motion-controls">
              <label className="motion-select">
                <span className="control-label">Preview motion</span>
                <select disabled={recordingAnimation} value={animationStyle} onChange={(event) => setAnimationStyle(event.currentTarget.value as AnimationStyle)}>
                  <option value="still">Still image</option>
                  <option value="fall">Falling characters</option>
                  <option value="wave">Wave reveal</option>
                  <option value="circle">Circular reveal</option>
                  <option value="snow">Pixel snowfall</option>
                </select>
              </label>
              <RangeControl label="Animation speed" value={animationSpeed} min={0.5} max={2} step={0.25} suffix="×" disabled={recordingAnimation} onChange={setAnimationSpeed} />
              <button
                className="button button-outline replay-button"
                type="button"
                disabled={!loadedImage || animationStyle === "still" || recordingAnimation}
                onClick={() => setAnimationKey((current) => current + 1)}
              >
                <Icon name="play" size={15} /> Replay reveal
              </button>
              <button
                className={recordingAnimation ? "button button-outline replay-button" : "button button-primary replay-button"}
                type="button"
                disabled={!loadedImage || animationStyle === "still" || (!recordingAnimation && !canRecordAnimation)}
                onClick={recordingAnimation ? stopAnimationExport : exportAnimation}
              >
                <Icon name={recordingAnimation ? "video" : "download"} size={15} />
                {recordingAnimation ? "Finish preview" : canRecordAnimation ? "Generate preview" : "Export unavailable"}
              </button>
            </div>
            {animationPreview && (
              <section className="export-review" aria-label="Generated image animation preview">
                <div className="export-review-heading">
                  <div><span className="eyebrow">READY TO REVIEW</span><h3>Animation preview</h3></div>
                  <span className="export-format">{animationPreview.type} · {formatBytes(animationPreview.blob.size)}</span>
                </div>
                <video src={animationPreview.url} controls playsInline aria-label="Preview the generated ASCII animation" />
                <div className="export-review-actions">
                  <button className="button button-outline" type="button" onClick={() => setAnimationPreview(null)}>Back to editor</button>
                  <button className="button button-primary" type="button" onClick={() => downloadBlob(animationPreview.blob, `ascii-studio-animation.${animationPreview.extension}`)}>
                    <Icon name="download" size={16} /> Download animation
                  </button>
                </div>
              </section>
            )}
            {error && <p className="notice error-notice" role="alert">{error}</p>}
            {message && <p className="notice success-notice" role="status">{message}</p>}
            <div className="download-row">
              <span className="export-caption">Export your result</span>
              <div className="download-actions">
                <button className="button button-outline" type="button" disabled={!frameText} onClick={saveText}><Icon name="download" size={16} /> Download .TXT</button>
                <button className="button button-primary small-primary" type="button" disabled={!frameText} onClick={savePng}><Icon name="download" size={16} /> Download PNG</button>
              </div>
            </div>
          </>
        )}
        {!image && error && <p className="notice error-notice" role="alert">{error}</p>}
        {!image && message && <p className="notice success-notice" role="status">{message}</p>}
        <canvas ref={sampleRef} className="offscreen-canvas" aria-hidden="true" />
      </div>
      <ControlPanel options={options} onChange={onChange} onReset={onReset} disabled={recordingAnimation} />
    </div>
  );
}

function VideoConverter({
  options,
  onChange,
  onReset,
  fps,
  onFpsChange,
}: {
  options: AsciiOptions;
  onChange: <K extends keyof AsciiOptions>(key: K, value: AsciiOptions[K]) => void;
  onReset: () => void;
  fps: number;
  onFpsChange: (fps: number) => void;
}) {
  const [video, setVideo] = useState<VideoSource | null>(null);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [cameraDevices, setCameraDevices] = useState<MediaDeviceInfo[]>([]);
  const [cameraDeviceId, setCameraDeviceId] = useState("");
  const [animation, setAnimation] = useState<VideoAnimation>(null);
  const [videoAnimation, setVideoAnimation] = useState<VideoAnimationEffect>("normal");
  const [animationTiming, setAnimationTiming] = useState<VideoAnimationTiming>("intro");
  const [animationIntroDuration, setAnimationIntroDuration] = useState(3);
  const [ready, setReady] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [error, setError] = useState("");
  const [exportMessage, setExportMessage] = useState("");
  const [recording, setRecording] = useState(false);
  const [canRecord, setCanRecord] = useState(false);
  const [exportPreview, setExportPreview] = useState<VideoExportPreview | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const eyeSourceRef = useRef<HTMLCanvasElement>(null);
  const outputRef = useRef<HTMLCanvasElement>(null);
  const sampleRef = useRef<HTMLCanvasElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const captureStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const animationStartRef = useRef(0);
  const snowStartRef = useRef(0);
  const recordingStartRef = useRef(0);
  const lastMediaTimeRef = useRef(0);
  const exportTimerRef = useRef<number | null>(null);
  const supportedExtensions = /\.(mp4|webm|mov|m4v|ogv|ogg)$/i;

  useEffect(() => {
    setCanRecord(
      typeof MediaRecorder !== "undefined" &&
      typeof HTMLCanvasElement.prototype.captureStream === "function",
    );
  }, []);

  useEffect(() => () => {
    if (exportPreview) URL.revokeObjectURL(exportPreview.url);
  }, [exportPreview]);

  useEffect(() => () => {
    cameraStream?.getTracks().forEach((track) => track.stop());
  }, [cameraStream]);

  useEffect(() => () => {
    if (exportTimerRef.current !== null) window.clearTimeout(exportTimerRef.current);
    const recorder = recorderRef.current;
    if (recorder?.state === "recording") {
      recorder.ondataavailable = null;
      recorder.onerror = null;
      recorder.onstop = null;
      recorder.stop();
    }
    captureStreamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  const receiveFile = useCallback((file: File) => {
    setError("");
    setExportMessage("");
    setExportPreview(null);
    if (!file.type.startsWith("video/") && !supportedExtensions.test(file.name)) {
      setError("Choose a local video file such as MP4, WEBM, MOV, M4V, or OGV.");
      return;
    }
    if (file.size > 500 * 1024 * 1024) {
      setError("This video is over 500 MB. Choose a smaller clip to keep browser memory use manageable.");
      return;
    }
    setReady(false);
    setCameraStream(null);
    setAnimation(null);
    setDuration(0);
    setCurrentTime(0);
    setVideo({ file, url: URL.createObjectURL(file) });
  }, []);

  useEffect(() => {
    setReady(false);
    setDuration(0);
    setCurrentTime(0);
    if (!video) return;
    const element = videoRef.current;
    if (element) {
      element.load();
    }
    return () => {
      if (recorderRef.current?.state === "recording") recorderRef.current.stop();
      if (element) {
        element.pause();
        element.removeAttribute("src");
        element.load();
      }
      URL.revokeObjectURL(video.url);
    };
  }, [video]);

  useEffect(() => {
    const element = videoRef.current;
    if (!cameraStream || !element) return;
    element.srcObject = cameraStream;
    element.muted = true;
    element.play().catch((playError: unknown) => {
      setError(playError instanceof Error ? `Camera preview could not start: ${playError.message}` : "Camera preview could not start.");
    });
    return () => {
      element.pause();
      element.srcObject = null;
    };
  }, [cameraStream]);

  const startWebcam = async (deviceId = cameraDeviceId) => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("This browser does not support webcam access. Use a video file or a generated eye animation instead.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: deviceId ? { deviceId: { exact: deviceId } } : true,
        audio: false,
      });
      setError("");
      setExportMessage("");
      setExportPreview(null);
      setVideo(null);
      setAnimation(null);
      setReady(false);
      setDuration(0);
      setCurrentTime(0);
      setCameraStream(stream);
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        setCameraDevices(devices.filter((device) => device.kind === "videoinput"));
        const activeDevice = stream.getVideoTracks()[0]?.getSettings().deviceId;
        if (activeDevice) setCameraDeviceId(activeDevice);
      } catch (deviceError) {
        setError(deviceError instanceof Error
          ? `Camera started, but available devices could not be listed: ${deviceError.message}`
          : "Camera started, but available devices could not be listed.");
      }
    } catch (cameraError) {
      setError(cameraError instanceof Error
        ? `Webcam could not start: ${cameraError.message}`
        : "Webcam could not start. Check the browser camera permission and try again.");
    }
  };

  const startEyeAnimation = (nextAnimation: EyeAnimation) => {
    cameraStream?.getTracks().forEach((track) => track.stop());
    setCameraStream(null);
    setVideo(null);
    setAnimation(nextAnimation);
    setReady(true);
    setDuration(12);
    setCurrentTime(0);
    setError("");
    setExportMessage("");
    setExportPreview(null);
    animationStartRef.current = performance.now();
    snowStartRef.current = performance.now();
  };

  const drawCurrentFrame = useCallback(() => {
    const element = videoRef.current;
    const output = outputRef.current;
    const sample = sampleRef.current;
    if (!output || !sample) return;
    try {
      if (animation) {
        const source = eyeSourceRef.current;
        if (!source) return;
        const animationTime = ((performance.now() - animationStartRef.current) / 1000) % 12;
        const width = Math.max(120, Math.min(240, Math.round(options.columns * 1.25)));
        const height = Math.round(width * 9 / 16);
        if (source.width !== width) source.width = width;
        if (source.height !== height) source.height = height;
        const context = source.getContext("2d", { willReadFrequently: true });
        if (!context) throw new Error("This browser could not create the animated-eye canvas.");
        const image = context.createImageData(width, height);
        image.data.set(renderEyePixels(width, height, animationTime, animation));
        context.putImageData(image, 0, 0);
        const animationOptions = options.suppressRedSpot
          ? { ...options, suppressRedSpot: false }
          : options;
        drawAsciiFrame(source, width, height, output, sample, animationOptions, animationTime, (performance.now() - snowStartRef.current) / 1000);
      } else if (element && element.videoWidth && element.videoHeight) {
        drawAsciiFrame(
          element,
          element.videoWidth,
          element.videoHeight,
          output,
          sample,
          options,
          element.currentTime,
          (performance.now() - snowStartRef.current) / 1000,
          video ? videoAnimation : "normal",
          animationTiming,
          animationIntroDuration,
        );
      }
      setError("");
    } catch (renderError) {
      setError(renderError instanceof Error ? renderError.message : "The video frame could not be rendered.");
    }
  }, [animation, animationIntroDuration, animationTiming, options, video, videoAnimation]);

  const replayAnimation = () => {
    animationStartRef.current = performance.now();
    snowStartRef.current = performance.now();
    setCurrentTime(0);
    drawCurrentFrame();
  };

  useEffect(() => {
    if (recording || (!animation && !options.snowReveal && !(video && videoAnimation === "snowfall"))) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        event.key.toLowerCase() !== "r" ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        (target instanceof HTMLElement && (
          target.isContentEditable ||
          ["INPUT", "SELECT", "TEXTAREA", "BUTTON"].includes(target.tagName)
        ))
      ) return;
      event.preventDefault();
      if (animation) {
        animationStartRef.current = performance.now();
        setCurrentTime(0);
      }
      snowStartRef.current = performance.now();
      drawCurrentFrame();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [animation, drawCurrentFrame, options.snowReveal, recording, video, videoAnimation]);

  useEffect(() => {
    if (options.snowReveal) {
      snowStartRef.current = performance.now();
      drawCurrentFrame();
    }
  }, [drawCurrentFrame, options.snowReveal]);

  useEffect(() => {
    if (!ready || !video) return;
    if (videoAnimation === "snowfall") snowStartRef.current = performance.now();
    drawCurrentFrame();
  }, [drawCurrentFrame, ready, video, videoAnimation]);

  useEffect(() => {
    if (!ready || exportPreview) return;
    drawCurrentFrame();
    let animationId = 0;
    let lastFrameTime = 0;
    let failed = false;
    const renderLoop = (now: number) => {
      const element = videoRef.current;
      const isPlaying = animation !== null || Boolean(element && !element.paused && !element.ended);
      if (isPlaying && now - lastFrameTime >= 1000 / fps && !failed) {
        lastFrameTime = now;
        try {
          const time = animation
            ? (now - animationStartRef.current) / 1000
            : element?.currentTime ?? 0;
          if (!animation && !cameraStream && time + 0.2 < lastMediaTimeRef.current) {
            snowStartRef.current = now;
          }
          if (!animation && element) lastMediaTimeRef.current = time;
          if (animation) setCurrentTime(time % 12);
          else if (cameraStream) setCurrentTime(time);
          if (animation) {
            drawCurrentFrame();
          } else if (element?.videoWidth && element.videoHeight && outputRef.current && sampleRef.current) {
            drawAsciiFrame(
              element,
              element.videoWidth,
              element.videoHeight,
              outputRef.current,
              sampleRef.current,
              options,
              time,
              (now - snowStartRef.current) / 1000,
              video ? videoAnimation : "normal",
              animationTiming,
              animationIntroDuration,
            );
          }
        } catch (renderError) {
          failed = true;
          setError(renderError instanceof Error ? renderError.message : "Video rendering stopped unexpectedly.");
        }
      }
      animationId = requestAnimationFrame(renderLoop);
    };
    animationId = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(animationId);
  }, [animation, animationIntroDuration, animationTiming, cameraStream, drawCurrentFrame, exportPreview, fps, options, ready, video, videoAnimation]);

  const finishRecording = useCallback(() => {
    if (exportTimerRef.current !== null) {
      window.clearTimeout(exportTimerRef.current);
      exportTimerRef.current = null;
    }
    const recorder = recorderRef.current;
    if (recorder?.state === "recording") recorder.stop();
  }, []);

  const startExport = async () => {
    const canvas = outputRef.current;
    const element = videoRef.current;
    if (!canvas || (!element && !animation) || !ready) {
      setExportMessage("Wait for a decoded video frame before starting an export.");
      return;
    }
    if (!canRecord) {
      setExportMessage("This browser does not support canvas video recording. You can still preview the live ASCII video.");
      return;
    }

    try {
      const stream = canvas.captureStream(fps);
      captureStreamRef.current = stream;
      const candidates = [
        "video/webm;codecs=vp8",
        "video/webm;codecs=vp9",
        "video/webm",
        "video/mp4;codecs=avc1.42E01E",
        "video/mp4",
      ];
      const mimeType = candidates.find((candidate) => MediaRecorder.isTypeSupported(candidate));
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      chunksRef.current = [];
      recorderRef.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onerror = () => {
        if (exportTimerRef.current !== null) {
          window.clearTimeout(exportTimerRef.current);
          exportTimerRef.current = null;
        }
        setExportMessage("The browser encountered an error while encoding this video.");
        setRecording(false);
        stream.getTracks().forEach((track) => track.stop());
        captureStreamRef.current = null;
      };
      recorder.onstop = () => {
        if (exportTimerRef.current !== null) {
          window.clearTimeout(exportTimerRef.current);
          exportTimerRef.current = null;
        }
        stream.getTracks().forEach((track) => track.stop());
        captureStreamRef.current = null;
        setRecording(false);
        if (element && !cameraStream && !animation) element.pause();
        if (cameraStream) {
          cameraStream.getTracks().forEach((track) => track.stop());
          setCameraStream(null);
        }
        const type = recorder.mimeType || mimeType || "application/octet-stream";
        const result = new Blob(chunksRef.current, { type });
        chunksRef.current = [];
        if (!result.size) {
          setExportMessage("No video frames were captured. Try playing the clip and exporting again.");
          return;
        }
        const extension = type.startsWith("video/mp4")
          ? "mp4"
          : type.startsWith("video/webm")
            ? "webm"
            : "video";
        const selectedStyle = animation
          ? animationLabel
          : videoStyles.find((style) => style.value === options.videoStyle)?.label ?? options.videoStyle;
        const elapsed = Math.max(0, (performance.now() - recordingStartRef.current) / 1000);
        setExportPreview({
          blob: result,
          url: URL.createObjectURL(result),
          type,
          extension,
          duration: animation ? Math.min(elapsed, 12) : cameraStream ? elapsed : element?.duration ?? elapsed,
          width: canvas.width,
          height: canvas.height,
          style: selectedStyle,
        });
        setExportMessage("Video preview is ready. Review it before downloading.");
      };
      recorder.start(500);
      setExportPreview(null);
      setRecording(true);
      setExportMessage(animation
        ? "Recording the generated ASCII animation. The preview will finish after 12 seconds."
        : cameraStream
          ? "Recording the live webcam as ASCII. Stop when you are ready to review."
          : "Recording rendered canvas frames. Playback will start from the beginning.");
      recordingStartRef.current = performance.now();
      snowStartRef.current = performance.now();
      if (animation) {
        animationStartRef.current = performance.now();
        setCurrentTime(0);
        exportTimerRef.current = window.setTimeout(finishRecording, 12_000);
      } else if (element) {
        if (!cameraStream) element.currentTime = 0;
        await element.play();
      }
    } catch (exportError) {
      finishRecording();
      captureStreamRef.current?.getTracks().forEach((track) => track.stop());
      captureStreamRef.current = null;
      setRecording(false);
      setExportMessage(
        exportError instanceof Error
          ? `Export could not start: ${exportError.message}`
          : "Export could not start in this browser.",
      );
    }
  };

  const progress = duration > 0 ? Math.min(1, currentTime / duration) : 0;
  const hasSource = Boolean(video || cameraStream || animation);
  const animationLabel = animation === "dual" ? "Dual neon eyes" : "Cosmic eye";
  const returnToEditor = () => {
    if (animation) {
      animationStartRef.current = performance.now();
      snowStartRef.current = performance.now();
      setCurrentTime(0);
    }
    setExportPreview(null);
    setExportMessage("");
  };

  if (exportPreview) {
    return (
      <section className="export-review export-review-page" aria-labelledby="video-export-title">
        <div className="export-review-heading">
          <div><span className="eyebrow">GENERATED LOCALLY · PREVIEW FIRST</span><h2 id="video-export-title">Review your ASCII video</h2></div>
          <button className="button button-outline" type="button" onClick={returnToEditor}>
            Back to editor
          </button>
        </div>
        <video src={exportPreview.url} controls playsInline aria-label="Preview the generated ASCII video" />
        <dl className="export-details">
          <div><dt>Style</dt><dd>{exportPreview.style}</dd></div>
          <div><dt>Format</dt><dd>{exportPreview.type}</dd></div>
          <div><dt>Duration</dt><dd>{formatTime(exportPreview.duration)}</dd></div>
          <div><dt>Canvas</dt><dd>{exportPreview.width} × {exportPreview.height}</dd></div>
          <div><dt>File size</dt><dd>{formatBytes(exportPreview.blob.size)}</dd></div>
        </dl>
        <p className="export-subcaption">This export contains the ASCII canvas only; audio is not included. It has not been downloaded.</p>
        <div className="export-review-actions">
          <button className="button button-outline" type="button" onClick={returnToEditor}>
            Cancel preview
          </button>
          <button className="button button-primary" type="button" onClick={() => downloadBlob(exportPreview.blob, `ascii-studio.${exportPreview.extension}`)}>
            <Icon name="download" size={16} /> Download video
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="tool-layout">
      <div className="tool-main">
        {!hasSource ? (
          <>
            <UploadZone
              kind="video"
              accept="video/*,.mp4,.webm,.mov,.m4v,.ogv,.ogg"
              helper="MP4 · WEBM · MOV · M4V · OGV  /  Up to 500 MB"
              onFile={receiveFile}
            />
            <div className="video-source-actions" aria-label="Other video sources">
              <button className="button button-outline" type="button" onClick={() => { void startWebcam(); }}>
                <Icon name="video" size={16} /> Use webcam
              </button>
              <button className="button button-outline" type="button" onClick={() => startEyeAnimation("cosmic")}>
                <Icon name="spark" size={16} /> Cosmic eye
              </button>
              <button className="button button-outline" type="button" onClick={() => startEyeAnimation("dual")}>
                <Icon name="spark" size={16} /> Dual neon eyes
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="media-toolbar">
              <div className="file-detail">
                <span className="file-chip video-chip">{cameraStream ? "CAM" : animation ? "FX" : "VID"}</span>
                <div>
                  <strong>{video?.file.name ?? (cameraStream ? "Live webcam" : animationLabel)}</strong>
                  <span>{video
                    ? `${formatBytes(video.file.size)}${ready ? ` · ${Math.round(duration)} sec` : " · Reading video…"}`
                    : cameraStream
                      ? `Live camera · ${ready ? "connected" : "starting…"}`
                      : "Generated animation · 12 second loop"}</span>
                </div>
              </div>
              <div className="media-toolbar-actions">
                {animation && (
                  <button type="button" className="quiet-button" disabled={recording} onClick={replayAnimation}>
                    Replay animation · R
                  </button>
                )}
                {cameraStream && cameraDevices.length > 1 && (
                  <label className="camera-select">
                    <span className="sr-only">Camera device</span>
                    <select
                      value={cameraDeviceId}
                      disabled={recording}
                      onChange={(event) => {
                        const deviceId = event.currentTarget.value;
                        setCameraDeviceId(deviceId);
                        void startWebcam(deviceId);
                      }}
                    >
                      {cameraDevices.map((device, index) => (
                        <option key={device.deviceId} value={device.deviceId}>{device.label || `Camera ${index + 1}`}</option>
                      ))}
                    </select>
                  </label>
                )}
                {(options.snowReveal || (video && videoAnimation === "snowfall")) && (
                  <button
                    type="button"
                    className="quiet-button"
                    disabled={!ready || recording}
                    onClick={() => { snowStartRef.current = performance.now(); drawCurrentFrame(); }}
                  >
                    Replay snowfall
                  </button>
                )}
                <button type="button" className="quiet-button" disabled={recording} onClick={() => {
                  cameraStream?.getTracks().forEach((track) => track.stop());
                  setCameraStream(null);
                  setVideo(null);
                  setAnimation(null);
                  setReady(false);
                  setError("");
                  setExportMessage("");
                }}>
                  Change source
                </button>
              </div>
            </div>

            <div className="preview-grid video-preview-grid">
              <section className="preview-card">
                <div className="preview-heading"><span>{animation ? "GENERATED SOURCE" : cameraStream ? "LIVE WEBCAM" : "ORIGINAL VIDEO"}</span><span className="preview-dot" /></div>
                <div className="preview-stage video-stage">
                  {animation ? (
                    <canvas ref={eyeSourceRef} className="eye-source-canvas" aria-label={`Generated ${animationLabel.toLowerCase()} animation`} />
                  ) : (
                    <video
                      ref={videoRef}
                      src={video?.url}
                      autoPlay={Boolean(cameraStream)}
                      muted={Boolean(cameraStream)}
                      controls={!cameraStream && !recording}
                      loop={!cameraStream && !recording}
                      playsInline
                      onLoadedMetadata={(event) => {
                        const element = event.currentTarget;
                        setDuration(Number.isFinite(element.duration) ? element.duration : 0);
                      }}
                      onLoadedData={() => {
                        snowStartRef.current = performance.now();
                        lastMediaTimeRef.current = 0;
                        setReady(true);
                        setError("");
                      }}
                      onError={() => {
                        setReady(false);
                        setError("This browser could not decode the video. Try an H.264 MP4 or VP8/VP9 WebM file.");
                      }}
                      onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
                      onSeeked={() => drawCurrentFrame()}
                      onPause={() => drawCurrentFrame()}
                      onEnded={() => {
                        if (!cameraStream && !animation) {
                          setCurrentTime(duration);
                          finishRecording();
                        }
                      }}
                    />
                  )}
                </div>
              </section>
              <section className="preview-card ascii-card">
                <div className="preview-heading"><span>LIVE ASCII VIDEO</span><span className={ready ? "live-label" : "live-label muted-live"}><i /> {ready ? `${fps} FPS` : "WAITING"}</span></div>
                <div className="preview-stage ascii-stage video-ascii-stage">
                  {!ready && <div className="rendering-state"><span className="spinner" /> Waiting for a decoded video frame…</div>}
                  <canvas ref={outputRef} aria-label="Live canvas-rendered ASCII video" style={{ visibility: ready ? "visible" : "hidden" }} />
                </div>
              </section>
            </div>

            <div className="timeline-row">
              <span>{formatTime(currentTime)}</span>
              <input
                aria-label="Video playback timeline"
                type="range"
                min={0}
                max={duration || 1}
                step="0.01"
                value={Math.min(currentTime, duration || 0)}
                disabled={!ready || duration <= 0}
                onChange={(event) => {
                  const nextTime = Number(event.currentTarget.value);
                  if (videoRef.current) videoRef.current.currentTime = nextTime;
                  setCurrentTime(nextTime);
                }}
              />
              <span>{duration ? formatTime(duration) : "--:--"}</span>
            </div>

            {recording && (
              <div className="export-progress" role="status">
                <div><span className="recording-indicator" /> Recording ASCII frames <strong>{duration > 0 ? `${Math.round(progress * 100)}%` : `LIVE · ${formatTime(currentTime)}`}</strong></div>
                {duration > 0 && <progress value={progress} max={1} />}
                <button className="text-button" type="button" onClick={finishRecording}>Stop and review preview</button>
              </div>
            )}
            {error && <p className="notice error-notice" role="alert">{error}</p>}
            {exportMessage && <p className={`notice ${exportMessage.startsWith("Export could") || exportMessage.startsWith("This browser") || exportMessage.startsWith("No video") || exportMessage.startsWith("Wait for") ? "error-notice" : "success-notice"}`} role="status">{exportMessage}</p>}

            <div className="download-row video-export-row">
              <div><span className="export-caption">Generate an export preview</span><span className="export-subcaption">Records the rendered ASCII canvas in a browser-supported format. Audio is not included; download is a separate step.</span></div>
              <div className="video-export-actions">
                {video && (
                  <>
                    <label className="select-control video-animation-control">
                      <span className="control-label">Animation</span>
                      <select
                        aria-label="Animation"
                        disabled={recording}
                        value={videoAnimation}
                        onChange={(event) => setVideoAnimation(event.currentTarget.value as VideoAnimationEffect)}
                      >
                        {videoAnimations.map((effect) => (
                          <option key={effect.value} value={effect.value}>{effect.label}</option>
                        ))}
                      </select>
                    </label>
                    <label className="select-control video-animation-control">
                      <span className="control-label">Animation timing</span>
                      <select
                        aria-label="Animation timing"
                        disabled={recording}
                        value={animationTiming}
                        onChange={(event) => setAnimationTiming(event.currentTarget.value as VideoAnimationTiming)}
                      >
                        <option value="intro">Intro Only (First Few Seconds)</option>
                        <option value="continuous">Continuous (Until End of Video)</option>
                      </select>
                    </label>
                    {animationTiming === "intro" && (
                      <RangeControl
                        label="Intro duration"
                        value={animationIntroDuration}
                        min={2}
                        max={5}
                        suffix=" s"
                        disabled={recording}
                        onChange={setAnimationIntroDuration}
                      />
                    )}
                  </>
                )}
                <button
                  className={recording ? "button button-outline export-button" : "button button-primary export-button"}
                  type="button"
                  disabled={!ready || (!recording && !canRecord)}
                  onClick={recording ? finishRecording : startExport}
                >
                  <Icon name={recording ? "video" : "download"} size={16} />
                  {recording ? "Stop & preview" : canRecord ? "Generate preview" : "Recording unavailable"}
                </button>
              </div>
            </div>
          </>
        )}
        {!hasSource && error && <p className="notice error-notice" role="alert">{error}</p>}
        {!hasSource && exportMessage && <p className="notice error-notice" role="status">{exportMessage}</p>}
        <canvas ref={sampleRef} className="offscreen-canvas" aria-hidden="true" />
      </div>
      <ControlPanel options={options} onChange={onChange} onReset={onReset} disabled={recording} isVideo fps={fps} onFpsChange={onFpsChange} />
    </div>
  );
}

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds)) return "00:00";
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60);
  return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

function Brand({ footer = false }: { footer?: boolean }) {
  return (
    <a className={footer ? "brand footer-brand" : "brand"} href={`${SITE_BASE}/`} aria-label="ASCII Studio home">
      <img className="brand-logo" src={`${SITE_BASE}/favicon.svg`} alt="" />
      <span>ASCII<span className="brand-light">STUDIO</span></span>
    </a>
  );
}

function SiteHeader({
  theme,
  onToggleTheme,
  themeNotice,
}: {
  theme: Theme;
  onToggleTheme: () => void;
  themeNotice: string;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="site-header">
      <Brand />
      <button
        className="mobile-menu-button"
        type="button"
        aria-label={menuOpen ? "Close navigation" : "Open navigation"}
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((open) => !open)}
      >
        <Icon name="menu" />
      </button>
      <nav className={menuOpen ? "main-nav nav-open" : "main-nav"} aria-label="Main navigation">
        <a href={`${SITE_BASE}/studio`} onClick={closeMenu}>Studio</a>
        <a href={`${SITE_BASE}/image`} onClick={closeMenu}>Image</a>
        <a href={`${SITE_BASE}/video`} onClick={closeMenu}>Video</a>
        <a href={`${SITE_BASE}/how-to-use`} onClick={closeMenu}>How to use</a>
        <a href={`${SITE_BASE}/about`} onClick={closeMenu}>About</a>
        <SiteSearch />
        <button className="theme-toggle" type="button" onClick={onToggleTheme} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}>
          <span aria-hidden="true">{theme === "dark" ? "☼" : "◐"}</span> {theme === "dark" ? "Light" : "Dark"}
        </button>
        <a className="header-cta" href={`${SITE_BASE}/studio`} onClick={closeMenu}>Open studio <Icon name="arrow" size={15} /></a>
      </nav>
      {themeNotice && <span className="theme-notice" role="status">{themeNotice}</span>}
    </header>
  );
}

const searchPages = [
  { title: "Home", href: `${SITE_BASE}/`, keywords: "ascii studio browser tool" },
  { title: "Studio", href: `${SITE_BASE}/studio`, keywords: "workspace converter" },
  { title: "Image converter", href: `${SITE_BASE}/image`, keywords: "photo png jpg ascii" },
  { title: "Video converter", href: `${SITE_BASE}/video`, keywords: "movie webcam animation ascii" },
  { title: "Interactive universe", href: `${SITE_BASE}/universe`, keywords: "particles story love" },
  { title: "How to use", href: `${SITE_BASE}/how-to-use`, keywords: "guide help instructions" },
  { title: "About the developer", href: `${SITE_BASE}/about`, keywords: "contact business details" },
  { title: "Frequently asked questions", href: `${SITE_BASE}/#faq`, keywords: "faq privacy uploads files" },
  { title: "Privacy policy", href: `${SITE_BASE}/privacy`, keywords: "data deletion privacy" },
  { title: "Cookie policy", href: `${SITE_BASE}/cookies`, keywords: "cookies local storage" },
  { title: "Terms of service", href: `${SITE_BASE}/terms`, keywords: "terms conditions use" },
  { title: "Refund policy", href: `${SITE_BASE}/refunds`, keywords: "payment refund purchase" },
  { title: "Accessibility", href: `${SITE_BASE}/accessibility`, keywords: "keyboard contrast alt text reduced motion" },
];

function SiteSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const normalizedQuery = query.trim().toLowerCase();
  const results = normalizedQuery
    ? searchPages.filter((page) => `${page.title} ${page.keywords}`.toLowerCase().includes(normalizedQuery))
    : [];

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (results.length === 1) window.location.assign(results[0].href);
    else setMessage(results.length ? "Choose a result below." : "No matching pages. Try another search.");
  };

  return (
    <div className="site-search">
      <button
        className="search-toggle"
        type="button"
        aria-expanded={open}
        onClick={() => { setOpen((value) => !value); setQuery(""); setMessage(""); }}
      >Search</button>
      {open && (
        <form id="site-search-panel" className="search-panel" role="search" onSubmit={submitSearch}>
          <label htmlFor="site-search-input">Search this site</label>
          <input
            ref={inputRef}
            id="site-search-input"
            type="search"
            value={query}
            onChange={(event) => { setQuery(event.currentTarget.value); setMessage(""); }}
            placeholder="Try “image” or “privacy”"
          />
          {results.length > 0 && (
            <ul className="search-results">
              {results.map((page) => <li key={page.href}><a href={page.href}>{page.title}</a></li>)}
            </ul>
          )}
          {message && <span className="search-message" role="status">{message}</span>}
        </form>
      )}
    </div>
  );
}

function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div className="footer-brand-block">
          <Brand footer />
          <p>Make something textual. Your media stays on your device.</p>
        </div>
        <div className="footer-link-group">
          <h2>Explore</h2>
          <a href={`${SITE_BASE}/studio`}>Open studio</a>
          <a href={`${SITE_BASE}/image`}>Image converter</a>
          <a href={`${SITE_BASE}/video`}>Video converter</a>
          <a href={`${SITE_BASE}/universe`}>Interactive universe</a>
          <a href={`${SITE_BASE}/how-to-use`}>How to use</a>
          <a href={`${SITE_BASE}/about`}>About ASCII Studio</a>
        </div>
        <div className="footer-link-group">
          <h2>Information</h2>
          <a href={`${SITE_BASE}/privacy`}>Privacy policy</a>
          <a href={`${SITE_BASE}/cookies`}>Cookie policy</a>
          <a href={`${SITE_BASE}/terms`}>Terms of service</a>
          <a href={`${SITE_BASE}/refunds`}>Refund policy</a>
          <a href={`${SITE_BASE}/accessibility`}>Accessibility</a>
          <a href={`${SITE_BASE}/about`}>About the developer</a>
        </div>
        <div className="footer-link-group">
          <h2>Connect</h2>
          <a href="https://github.com/officialhazim42" target="_blank" rel="noreferrer">GitHub</a>
          <a href="https://haxim.vercel.app/" target="_blank" rel="noreferrer">Portfolio</a>
          <a href="mailto:hazimbashir.dev@gmail.com">Contact</a>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} ASCII Studio</span>
        <span>Browser-based tools. No media uploads.</span>
        <a href={`${SITE_BASE}/#home`}>Back to top ↑</a>
      </div>
    </footer>
  );
}

function SiteLayout({
  children,
  theme,
  onToggleTheme,
  themeNotice,
}: {
  children: ReactNode;
  theme: Theme;
  onToggleTheme: () => void;
  themeNotice: string;
}) {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showBackToTop, setShowBackToTop] = useState(false);

  useEffect(() => {
    const updateScroll = () => {
      const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(scrollableHeight > 0 ? window.scrollY / scrollableHeight : 0);
      setShowBackToTop(window.scrollY > 500);
    };
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    window.addEventListener("resize", updateScroll);
    return () => {
      window.removeEventListener("scroll", updateScroll);
      window.removeEventListener("resize", updateScroll);
    };
  }, []);

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <div className="scroll-progress" aria-hidden="true"><span style={{ transform: `scaleX(${Math.min(1, Math.max(0, scrollProgress))})` }} /></div>
      <SiteHeader theme={theme} onToggleTheme={onToggleTheme} themeNotice={themeNotice} />
      <main id="main-content">{children}</main>
      <SiteFooter />
      {showBackToTop && (
        <button className="back-to-top" type="button" aria-label="Back to top" onClick={() => window.scrollTo({
          top: 0,
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        })}>↑</button>
      )}
      <CookieNotice />
    </>
  );
}

function CookieNotice() {
  const [visible, setVisible] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    try {
      setVisible(window.sessionStorage.getItem("ascii-studio-cookie-notice") !== "dismissed");
    } catch (cause) {
      setVisible(true);
      setStatus(cause instanceof Error
        ? `Session storage is unavailable; this notice may reappear. ${cause.message}`
        : "Session storage is unavailable; this notice may reappear.");
    }
  }, []);

  const dismiss = () => {
    try {
      window.sessionStorage.setItem("ascii-studio-cookie-notice", "dismissed");
    } catch (cause) {
      setStatus(cause instanceof Error
        ? `This notice could not be remembered for this session. ${cause.message}`
        : "This notice could not be remembered for this session.");
    }
    setVisible(false);
  };

  if (!visible) return status ? <span className="sr-only" role="status">{status}</span> : null;
  return (
    <aside className="cookie-notice" aria-label="Cookie and storage notice">
      <div>
        <strong>Cookie &amp; storage notice</strong>
        <p>This app does not use tracking cookies. It stores your theme in your browser and temporarily remembers this notice for your session. <a href={`${SITE_BASE}/cookies`}>Cookie policy</a></p>
        {status && <span className="cookie-storage-status" role="status">{status}</span>}
      </div>
      <button type="button" className="button button-primary" onClick={dismiss}>Dismiss</button>
    </aside>
  );
}

function HomePage() {
  return (
    <>
      <section className="hero-section" id="home">
        <div className="hero-copy">
          <div className="hero-kicker"><span className="status-pip" /> BROWSER-POWERED MEDIA TOOL</div>
          <h1>TURN YOUR MEDIA<br />INTO <span>ASCII ART</span><b className="hero-period">.</b></h1>
          <p className="hero-subtitle">Transform images and videos into stunning text-based visual experiences.</p>
          <div className="hero-actions">
            <a className="button button-primary hero-button" href={`${SITE_BASE}/studio`}><Icon name="spark" /> Open the studio <Icon name="arrow" size={16} /></a>
          </div>
          <div className="hero-footnote"><Icon name="lock" size={15} /> Your files stay on your device. No uploads. No account.</div>
        </div>
      </section>
      <section className="home-universe-section section-wrap" aria-labelledby="universe-promo-title">
        <UniversePreview href={`${SITE_BASE}/universe`} />
      </section>
      <section className="faq-section section-wrap" id="faq" aria-labelledby="faq-title">
        <span className="eyebrow">QUICK ANSWERS</span>
        <h2 id="faq-title">Frequently asked questions</h2>
        <details><summary>Are my images or videos uploaded?</summary><p>No. The converter processes selected media in your browser. It does not send media to an ASCII Studio server.</p></details>
        <details><summary>Does the site use analytics or advertising cookies?</summary><p>No. The app has no analytics or advertising scripts and does not set tracking cookies. See the <a href={`${SITE_BASE}/cookies`}>Cookie Policy</a> for browser storage and hosting details.</p></details>
        <details><summary>Does ASCII Studio sell anything?</summary><p>No. The current site is free to use and does not process purchases or subscriptions. There are no paid plans or hidden fees.</p></details>
        <details><summary>Can I ask for my data to be deleted?</summary><p>The app does not create accounts or retain media on a server. You can clear local browser storage yourself or <a href="mailto:hazimbashir.dev@gmail.com?subject=Privacy%20or%20data%20deletion%20request">contact the developer about a privacy request</a>.</p></details>
      </section>
    </>
  );
}

function UniversePage() {
  return (
    <Suspense fallback={<div className="universe-loading" role="status">Preparing the particle universe…</div>}>
      <UniverseExperience />
    </Suspense>
  );
}

function StudioPage() {
  return (
    <article className="content-page section-wrap studio-home">
      <PageIntro eyebrow="ASCII STUDIO" title="Choose your creative workspace" lead="Convert an image or work frame by frame with a local video. Your files stay on this device." />
      <div className="studio-choice-grid">
        <a className="studio-choice-card" href={`${SITE_BASE}/image`}>
          <span className="eyebrow">01 / STILL MEDIA</span>
          <div className="step-glyph"><Icon name="image" /></div>
          <h2>Image to ASCII</h2>
          <p>Explore character ramps, color treatments, motion reveals, and downloadable artwork.</p>
          <span className="button button-primary">Open Image Studio <Icon name="arrow" size={15} /></span>
        </a>
        <a className="studio-choice-card" href={`${SITE_BASE}/video`}>
          <span className="eyebrow">02 / MOTION MEDIA</span>
          <div className="step-glyph"><Icon name="video" /></div>
          <h2>Video to ASCII</h2>
          <p>Choose from distinct frame-rendering styles, preview the conversion, then review the export before downloading.</p>
          <span className="button button-primary">Open Video Studio <Icon name="arrow" size={15} /></span>
        </a>
      </div>
    </article>
  );
}

function ConverterPage({ mode }: { mode: StudioMode }) {
  const [options, setOptions] = useState<AsciiOptions>(initialOptions);
  const [fps, setFps] = useState(12);
  const changeOption = <K extends keyof AsciiOptions>(key: K, value: AsciiOptions[K]) => {
    setOptions((current) => ({ ...current, [key]: value }));
  };
  const title = mode === "image" ? "Image to ASCII" : "Video to ASCII";

  return (
    <section className="studio-section section-wrap converter-page">
        <div className="section-heading">
          <div><span className="eyebrow">{mode === "image" ? "IMAGE WORKSPACE" : "VIDEO WORKSPACE"}</span><h1>{title}<span>.</span></h1></div>
          <p>{mode === "image" ? "Create still artwork and motion reveals from images on your device." : "Render the actual frames of your video with a style that fits your idea."}</p>
        </div>
        <div className="studio-shell">
          <div className="studio-topbar">
            <div className="window-lights"><i /><i /><i /></div>
            <div className="studio-path"><span>ASCII STUDIO</span><b>/</b> {mode === "image" ? "IMAGE_RENDER" : "VIDEO_RENDER"}</div>
            <span className="local-badge"><i /> LOCAL</span>
          </div>
          <nav className="mode-tabs" aria-label="Converter type">
            <a href={`${SITE_BASE}/image`} className={mode === "image" ? "mode-tab active" : "mode-tab"} aria-current={mode === "image" ? "page" : undefined}><Icon name="image" size={17} /> Image converter</a>
            <a href={`${SITE_BASE}/video`} className={mode === "video" ? "mode-tab active" : "mode-tab"} aria-current={mode === "video" ? "page" : undefined}><Icon name="video" size={17} /> Video converter</a>
          </nav>
          <div className="studio-content" aria-label={`${title} workspace`}>
            {mode === "image"
              ? <ImageConverter options={options} onChange={changeOption} onReset={() => setOptions(initialOptions)} />
              : <VideoConverter
                options={options}
                onChange={changeOption}
                fps={fps}
                onFpsChange={setFps}
                onReset={() => { setOptions(initialOptions); setFps(12); }}
              />}
          </div>
          <div className="studio-footbar"><span><span className="terminal-prompt">›</span> Ready for local media input</span><span>PROCESSING: CLIENT-SIDE ONLY</span></div>
        </div>
      </section>
  );
}

function PageIntro({ eyebrow, title, lead }: { eyebrow: string; title: string; lead: string }) {
  return (
    <header className="page-intro">
      <span className="eyebrow">{eyebrow}</span>
      <h1>{title}</h1>
      <p>{lead}</p>
    </header>
  );
}

function HowToUsePage() {
  const imageSteps = [
    ["Open Image Studio", "Choose Image in the navigation or use the Image to ASCII card on the Studio page.", "Navigation → Image"],
    ["Upload an image", "Choose browse files in the upload area. JPG, JPEG, PNG, and WEBP are accepted up to 50 MB.", "Image Studio → Media input"],
    ["Drag and drop", "You can also drop an image file anywhere inside the dashed upload zone. Replace file loads another image.", "Dashed upload area"],
    ["Choose a rendering look", "Select a character set (Standard, Block shades, Minimal, Dense detail, or Custom) and a color treatment.", "Settings panel → Character set"],
    ["Adjust brightness and contrast", "Use the Brightness and Contrast sliders to recover shadows or clarify details. Character density changes the number of columns.", "Settings panel → Sliders"],
    ["Customize characters and colors", "Choose Custom symbols and enter a ramp from dark to bright. Set text and background colors or invert and flip the image.", "Settings panel → Custom symbols"],
    ["Preview the artwork", "The original and ASCII result appear side by side. Pick falling, wave, circular, or snowfall motion and replay it.", "Preview → Motion controls"],
    ["Export after review", "Download a still image as PNG or its characters as TXT. For a motion export, generate and review the video before choosing Download animation.", "Preview → Export controls"],
  ];
  const videoSteps = [
    ["Open Video Studio", "Choose Video in navigation or open it from the Studio page.", "Navigation → Video"],
    ["Choose a source", "Upload a local video, start a webcam preview, or generate a cosmic eye or cyan-and-crimson dual-eye animation. Webcam permission is requested only when you choose Use webcam.", "Video Studio → Media input"],
    ["Play and pause", "Use the native controls under Original video. Seek with the timeline beneath the two previews.", "Original video controls"],
    ["Choose a real frame style", "Select Classic, Dense, Minimal, Terminal, Matrix, Amber, Cyberpunk, Color, Negative, Contrast, Braille, Blocks, Binary, Edge, Dither, Animated, Gradient, or Custom. Local videos loop during preview.", "Settings panel → ASCII video style"],
    ["Set frame rate and quality", "Render rate controls frames sampled per second. Character density and font size control output size; lower them for smoother playback on slower devices.", "Settings panel → Sliders"],
    ["Choose an animation", "After loading a video, choose an animation and select Intro Only (3 seconds by default, adjustable from 2–5 seconds) or Continuous. The timing choice is included in the generated preview.", "Above the export controls"],
    ["Apply renderer effects", "Enable adaptive local contrast or the heuristic red-spot softening filter. Snowfall reveal also has adjustable duration and drift; replay it from the media toolbar. Red softening is color-based, not face-aware.", "Settings panel → Render effects"],
    ["Preview live output", "Play the source to see its frames rendered in the adjacent ASCII canvas. Animation, style, color, brightness, and contrast changes update the preview.", "Live ASCII video"],
    ["Generate an export preview", "Choose Generate preview. The selected animation is recorded with the ASCII canvas. Webcam recording continues until you stop it; generated eye animations record for 12 seconds.", "Below the timeline → Generate"],
    ["Replay and export", "Use Replay animation or press R to restart an eye reveal. Review the generated video, style, format, duration, dimensions, and size before the separate Download action.", "Media toolbar → Replay"],
  ];
  const extraSteps = [
    ["Presets and styles", "Character-set choices and the video style library act as quick presets. Select Custom characters to enter your own dark-to-bright ramp."],
    ["Reset settings", "Use Reset at the top of the settings panel to return controls to their initial values."],
    ["Export formats", "Still artwork can be saved as PNG or TXT. Video recording uses a format supported by the browser’s MediaRecorder, usually WebM or MP4."],
    ["Troubleshooting", "If a video will not decode, try H.264 MP4 or VP8/VP9 WebM. If rendering stutters, reduce character columns or render FPS. Files remain on your device."],
  ];

  return (
    <article className="content-page section-wrap">
      <PageIntro eyebrow="VISUAL USER GUIDE" title="From upload to export" lead="Use the real workspace screenshots and step-by-step walkthroughs to find each control." />
      <section className="guide-landmarks" aria-label="Studio interface landmarks">
        <article><span>01</span><h2>Media input</h2><p>Browse files or drop them into the outlined upload zone.</p></article>
        <article><span>02</span><h2>Settings panel</h2><p>Choose character/video style, adjust colors, tone, density, and frame rate.</p></article>
        <article><span>03</span><h2>Live preview</h2><p>Compare the original with the canvas output while you tune settings.</p></article>
        <article><span>04</span><h2>Export review</h2><p>Generated motion appears in a player before any download happens.</p></article>
      </section>
      <section className="guide-section" aria-label="Studio screenshots">
        <div className="guide-screenshots">
          <figure className="guide-screenshot">
            <img src={`${SITE_BASE}/guide-image-workspace.png`} alt="Image Studio with an uploaded image, ASCII preview, motion controls, and render settings." />
            <figcaption>Image Studio — upload, tune, preview motion, and export.</figcaption>
          </figure>
          <figure className="guide-screenshot">
            <img src={`${SITE_BASE}/guide-video-workspace.png`} alt="Video Studio showing a generated eye animation, the live ASCII output, and adjustable render settings." />
            <figcaption>Video Studio — generate an eye animation, preview the ASCII output, and tune renderer effects.</figcaption>
          </figure>
        </div>
      </section>
      <p className="guide-attribution">The webcam renderer and generative eye effects are browser-native adaptations inspired by the <a href="https://github.com/officialhazim42/ASCII-Video-Renderer" target="_blank" rel="noreferrer">ASCII Video Renderer</a>. See its <a href={`${SITE_BASE}/ASCII-Video-Renderer-LICENSE.txt`}>MIT license</a>.</p>
      <GuideSteps title="Image to ASCII" steps={imageSteps} />
      <GuideSteps title="Video to ASCII" steps={videoSteps} />
      <section className="guide-section">
        <h2>Presets, exports, and troubleshooting</h2>
        <div className="guide-extra-grid">
          {extraSteps.map(([title, detail], index) => (
            <article className="guide-extra-card" key={title}>
              <span className="guide-step-number">{String(index + 1).padStart(2, "0")}</span>
              <h3>{title}</h3>
              <p>{detail}</p>
            </article>
          ))}
        </div>
      </section>
      <div className="guide-actions">
        <a className="button button-primary" href={`${SITE_BASE}/image`}>Open Image Studio <Icon name="arrow" size={15} /></a>
        <a className="button button-outline" href={`${SITE_BASE}/video`}>Open Video Studio <Icon name="arrow" size={15} /></a>
      </div>
    </article>
  );
}

function GuideSteps({ title, steps }: { title: string; steps: string[][] }) {
  return (
    <section className="guide-section">
      <h2>{title}</h2>
      <ol className="guide-steps">
        {steps.map(([stepTitle, detail, location], index) => (
          <li className="guide-step" key={stepTitle}>
            <span className="guide-step-number">{String(index + 1).padStart(2, "0")}</span>
            <div><h3>{stepTitle}</h3><p>{detail}</p></div>
            <span className="guide-location">{location}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function AboutPage() {
  return (
    <article className="content-page section-wrap">
      <PageIntro eyebrow="ABOUT THE DEVELOPER" title="Made with curiosity" lead="ASCII Studio is an independent creative tool by Hazim Bashir Faqeer, an Android developer and software creator." />
      <section className="developer-profile">
        <div className="developer-avatar" aria-hidden="true"><img src={`${SITE_BASE}/favicon.svg`} alt="" /></div>
        <div>
          <h2>Hazim Bashir Faqeer</h2>
          <p>Android Developer &amp; Software Creator</p>
          <div className="developer-links">
            <a href="https://github.com/officialhazim42" target="_blank" rel="noreferrer">GitHub <Icon name="arrow" size={14} /></a>
            <a href="https://haxim.vercel.app/" target="_blank" rel="noreferrer">Portfolio <Icon name="arrow" size={14} /></a>
            <a href="mailto:hazimbashir.dev@gmail.com">Email <Icon name="arrow" size={14} /></a>
          </div>
        </div>
      </section>
    </article>
  );
}

function PrivacyPage() {
  return (
    <article className="content-page section-wrap">
      <PageIntro eyebrow="PRIVACY POLICY" title="Your media stays yours" lead="This policy explains what ASCII Studio processes when you visit and use the website." />
      <PolicyActions />
      <div className="prose-panel policy-content">
        <p className="policy-updated">Last updated: December 28, 2026</p>
        <section><h2>Who operates this site</h2><p>ASCII Studio is an independent project operated by Hazim Bashir Faqeer. For privacy questions or requests, email <a href="mailto:hazimbashir.dev@gmail.com" aria-label="Email the ASCII Studio developer about privacy">hazimbashir.dev@gmail.com</a>.</p></section>
        <section><h2>Media and device permissions</h2><p>Images and videos you select are processed in your browser using browser APIs. The app does not upload your media to an ASCII Studio server, create an account, or retain media remotely. Temporary preview URLs are revoked when media is replaced or the converter is unmounted. Webcam access is requested only when you choose to use the webcam; its video stream is processed in the browser and tracks are stopped after recording or when the source changes.</p></section>
        <section><h2>Information and third-party code</h2><p>The app does not include analytics, advertising, tracking pixels, or third-party runtime SDKs. Its runtime dependencies are React and Three.js, bundled with the site; the interactive universe uses Three.js locally rather than loading it from a CDN. GitHub Pages hosts the site and may process connection information and request logs under GitHub’s own policies. External links open services with their own privacy practices.</p></section>
        <section><h2>Browser storage</h2><p>Your theme preference is saved in browser local storage. The cookie notice dismissal is kept in session storage for the current browser tab session. Neither setting contains your media or is used for analytics or advertising. The app does not set tracking cookies. You can clear this browser storage through your browser settings; ordinary browser caching may also store site files.</p></section>
        <section><h2>Retention and deletion requests</h2><p>The app does not operate accounts or store selected media or personal profiles on its own server, so it has no such application data to delete. You can clear the theme preference and session storage in your browser. To ask a question or submit a privacy/data deletion request, <a href="mailto:hazimbashir.dev@gmail.com?subject=Privacy%20or%20data%20deletion%20request&body=Please%20describe%20your%20request.%20Do%20not%20attach%20media%20or%20sensitive%20information.">email the developer</a>; do not send media or sensitive information. Hosting-provider logs, if any, are handled by the hosting provider.</p></section>
        <section><h2>Age and children’s privacy</h2><p>The app does not ask for your age or collect age data, so it does not use an age-consent form. You choose the media to process; that media may contain personal information, but the app processes it locally and does not upload it to an ASCII Studio server.</p></section>
        <section><h2>Changes and contact</h2><p>This policy may be updated when the app or its data practices change. Contact the operator at <a href="mailto:hazimbashir.dev@gmail.com">hazimbashir.dev@gmail.com</a> with questions.</p></section>
      </div>
    </article>
  );
}

function CookiePage() {
  return (
    <article className="content-page section-wrap">
      <PageIntro eyebrow="COOKIE POLICY" title="Small, transparent browser storage" lead="ASCII Studio does not use tracking cookies. This page explains the limited storage used by the app and its hosting provider." />
      <PolicyActions />
      <div className="prose-panel policy-content">
        <p className="policy-updated">Last updated: December 28, 2026</p>
        <section><h2>Cookies used by ASCII Studio</h2><p>The app does not set cookies for analytics, advertising, or tracking. No optional cookie consent choice is needed for app cookies because there are no such cookies in use. This notice is informational, not consent to tracking.</p></section>
        <section><h2>Local and session storage</h2><p>The app uses browser local storage to remember your light/dark theme and session storage to remember that you dismissed the cookie notice for the current tab session. These values stay in your browser and are not sent to ASCII Studio. You can clear them in your browser’s site-data or storage settings; clearing them may reset your theme or show the notice again.</p></section>
        <section><h2>Hosting and browser cache</h2><p>GitHub Pages hosts this site and may process ordinary request information or use infrastructure technologies under its own policies. Your browser may cache site files. ASCII Studio does not control the hosting provider’s infrastructure or cookies, if any.</p></section>
        <section><h2>Contact</h2><p>For questions about this policy, contact the operator, Hazim Bashir Faqeer, at <a href="mailto:hazimbashir.dev@gmail.com">hazimbashir.dev@gmail.com</a>.</p></section>
      </div>
    </article>
  );
}

function RefundPage() {
  return (
    <article className="content-page section-wrap">
      <PageIntro eyebrow="REFUND POLICY" title="No purchases, no hidden fees" lead="ASCII Studio is currently free to use and does not sell subscriptions, paid plans, or digital products." />
      <PolicyActions />
      <div className="prose-panel policy-content">
        <p className="policy-updated">Last updated: December 28, 2026</p>
        <section><h2>Current service</h2><p>ASCII Studio does not accept payments or process purchases. There is no paid service or purchase to refund, and there are no hidden fees or recurring charges from this app.</p></section>
        <section><h2>If you believe you were charged</h2><p>ASCII Studio has no checkout or payment processor. If you see a charge that appears related to this site, contact <a href="mailto:hazimbashir.dev@gmail.com?subject=Question%20about%20a%20possible%20charge">the developer</a> with the date and a description, but do not send full payment-card details. Also contact the payment provider shown on your statement.</p></section>
        <section><h2>Future changes</h2><p>If paid products are introduced, pricing and applicable cancellation and refund terms will be shown before any purchase is offered.</p></section>
      </div>
    </article>
  );
}

function AccessibilityPage() {
  return (
    <article className="content-page section-wrap">
      <PageIntro eyebrow="ACCESSIBILITY" title="Designed for more ways to use the site" lead="Accessibility is an ongoing effort. This page describes current support and known limitations without claiming formal conformance." />
      <div className="prose-panel policy-content">
        <p className="policy-updated">Last updated: December 28, 2026</p>
        <section><h2>Keyboard and navigation</h2><p>Use Tab and Shift+Tab to move through links and controls, Enter or Space to activate buttons, and native browser controls for media. A visible focus indicator, skip-to-content link, responsive menu, and semantic page landmarks are provided.</p></section>
        <section><h2>Motion and visual content</h2><p>The interface honors the operating system’s reduced-motion preference for CSS transitions and animations. Some canvas-based artwork is visual by nature and does not expose every rendered frame as text. The light and dark themes are available from the site header.</p></section>
        <section><h2>Ongoing improvements</h2><p>We have not completed a formal WCAG conformance audit, and some controls or visual combinations may still need improvement. To report an accessibility barrier or request help, email <a href="mailto:hazimbashir.dev@gmail.com?subject=Accessibility%20feedback">the developer</a>.</p></section>
      </div>
    </article>
  );
}

function PolicyActions() {
  const [status, setStatus] = useState("");

  const copyPolicy = async () => {
    const policy = document.querySelector<HTMLElement>(".policy-content");
    if (!policy) {
      setStatus("Policy text is unavailable to copy.");
      return;
    }
    if (!navigator.clipboard?.writeText) {
      setStatus("Copy is unavailable in this browser. Select and copy the policy text instead.");
      return;
    }
    try {
      await navigator.clipboard.writeText(policy.innerText);
      setStatus("Policy copied to clipboard.");
    } catch (cause) {
      setStatus(cause instanceof Error ? `Could not copy the policy: ${cause.message}` : "Could not copy the policy.");
    }
  };

  return (
    <div className="policy-actions">
      <button className="quiet-button" type="button" onClick={() => void copyPolicy()}>Copy policy</button>
      <button className="quiet-button" type="button" onClick={() => window.print()}>Print policy</button>
      {status && <span role="status">{status}</span>}
    </div>
  );
}

function DeveloperPage() {
  return (
    <article className="content-page section-wrap">
      <PageIntro eyebrow="ABOUT THE DEVELOPER" title="Built with curiosity" lead="ASCII Studio is an independent creative tool by Hazim Bashir Faqeer, an Android developer and software creator." />
      <section className="developer-profile">
        <div className="developer-avatar" aria-hidden="true"><img src={`${SITE_BASE}/favicon.svg`} alt="" /></div>
        <div>
          <h2>Hazim Bashir Faqeer</h2>
          <p>Android Developer &amp; Software Creator</p>
          <div className="developer-links">
            <a href="https://github.com/officialhazim42" target="_blank" rel="noreferrer">GitHub <Icon name="arrow" size={14} /></a>
            <a href="https://haxim.vercel.app/" target="_blank" rel="noreferrer">Portfolio <Icon name="arrow" size={14} /></a>
            <a href="mailto:hazimbashir.dev@gmail.com">Email <Icon name="arrow" size={14} /></a>
          </div>
        </div>
      </section>
    </article>
  );
}

function TermsPage() {
  return (
    <article className="content-page section-wrap">
      <PageIntro eyebrow="TERMS OF SERVICE" title="Use the studio thoughtfully" lead="These terms describe use of the free, browser-based ASCII Studio project." />
      <PolicyActions />
      <div className="prose-panel policy-content">
        <p className="policy-updated">Last updated: December 28, 2026</p>
        <section><h2>Operator and contact</h2><p>The project is operated by Hazim Bashir Faqeer as an independent developer. Contact: <a href="mailto:hazimbashir.dev@gmail.com">hazimbashir.dev@gmail.com</a>. No separate registered business name or mailing address is represented here.</p></section>
        <section><h2>Using the service</h2><p>You may use the available browser-based tools for lawful purposes. You are responsible for selecting source media you have the right and permission to use, and for reviewing generated exports before using or sharing them.</p></section>
        <section><h2>Availability and limitations</h2><p>The site is provided free of charge and without a guarantee of uninterrupted availability, compatibility with every browser or file, or error-free results. Video playback and recording depend on browser support and device resources. Keep your own copies of source files and exports; the app does not provide cloud backup.</p></section>
        <section><h2>Ownership and third-party services</h2><p>You retain any rights you have in source media you choose and exports generated from it. This site does not claim ownership of your media. Third-party hosting and external links are governed by their providers’ terms and policies.</p></section>
        <section><h2>Changes, law, and questions</h2><p>These terms may be updated when the project changes. Applicable mandatory consumer rights are not limited by this summary. This general text is not legal advice and does not identify a governing jurisdiction; for questions, contact <a href="mailto:hazimbashir.dev@gmail.com">the developer</a>.</p></section>
      </div>
    </article>
  );
}

function NotFoundPage() {
  return (
    <article className="content-page section-wrap not-found-page">
      <PageIntro eyebrow="404 / PAGE NOT FOUND" title="This page isn't in the frame" lead="The link may be out of date, or the page may have moved." />
      <a className="button button-primary" href={`${SITE_BASE}/`}>Return to ASCII Studio <Icon name="arrow" size={15} /></a>
    </article>
  );
}

const pageTitles: Record<string, string> = {
  "/": "ASCII Studio — Image & Video to ASCII Converter",
  "/studio": "Studio — ASCII Studio",
  "/image": "Image Studio — ASCII Studio",
  "/video": "Video Studio — ASCII Studio",
  "/universe": "Every Universe Says I Love You — ASCII Studio",
  "/how-to-use": "How to Use — ASCII Studio",
  "/about": "About — ASCII Studio",
  "/privacy": "Privacy Policy — ASCII Studio",
  "/cookies": "Cookie Policy — ASCII Studio",
  "/refunds": "Refund Policy — ASCII Studio",
  "/accessibility": "Accessibility — ASCII Studio",
  "/developer": "About the Developer — ASCII Studio",
  "/terms": "Terms of Service — ASCII Studio",
};

function App() {
  const [theme, setTheme] = useState<Theme>("dark");
  const [themeReady, setThemeReady] = useState(false);
  const [themeNotice, setThemeNotice] = useState("");
  const pathname = window.location.pathname;
  const resolvedPath = pathname === SITE_BASE
    ? "/"
    : pathname.startsWith(`${SITE_BASE}/`)
      ? pathname.slice(SITE_BASE.length)
      : pathname;
  const route = resolvedPath.replace(/\/+$/, "") || "/";
  const title = pageTitles[route] ?? "Page Not Found — ASCII Studio";

  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem("ascii-studio-theme");
      if (savedTheme === "light" || savedTheme === "dark") setTheme(savedTheme);
    } catch {
      setThemeNotice("Theme preference could not be read from this browser.");
    }
    setThemeReady(true);
  }, []);

  useEffect(() => {
    if (!themeReady) return;
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem("ascii-studio-theme", theme);
    } catch {
      setThemeNotice("Theme changed, but this browser could not save the preference.");
    }
  }, [theme, themeReady]);

  useEffect(() => {
    document.title = title;
  }, [title]);

  const toggleTheme = () => {
    setThemeNotice("");
    setTheme((current) => current === "dark" ? "light" : "dark");
  };

  let page: ReactNode;
  switch (route) {
    case "/":
      page = <HomePage />;
      break;
    case "/studio":
      page = <StudioPage />;
      break;
    case "/image":
      page = <ConverterPage mode="image" />;
      break;
    case "/video":
      page = <ConverterPage mode="video" />;
      break;
    case "/universe":
      page = <UniversePage />;
      break;
    case "/how-to-use":
      page = <HowToUsePage />;
      break;
    case "/about":
      page = <AboutPage />;
      break;
    case "/privacy":
      page = <PrivacyPage />;
      break;
    case "/cookies":
      page = <CookiePage />;
      break;
    case "/refunds":
      page = <RefundPage />;
      break;
    case "/accessibility":
      page = <AccessibilityPage />;
      break;
    case "/developer":
      page = <DeveloperPage />;
      break;
    case "/terms":
      page = <TermsPage />;
      break;
    default:
      page = <NotFoundPage />;
  }

  return <SiteLayout theme={theme} onToggleTheme={toggleTheme} themeNotice={themeNotice}>{page}</SiteLayout>;
}

export default App;
