import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type ReactNode,
} from "react";
import {
  drawAsciiFrame,
  type AsciiOptions,
  type CharacterSet,
  type RenderMode,
} from "./ascii";

type StudioMode = "image" | "video";
type AnimationStyle = "still" | "fall" | "wave";
const SITE_BASE = "/ascii-studio";
type ImageSource = { file: File; url: string };
type VideoSource = { file: File; url: string };

const initialOptions: AsciiOptions = {
  columns: 100,
  fontSize: 12,
  brightness: 0,
  contrast: 0,
  characterSet: "standard",
  customCharacters: " .:-=+*#%@",
  mode: "mono",
  foreground: "#d8f6df",
  background: "#080d0a",
  invert: false,
  flipHorizontal: false,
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
}: {
  options: AsciiOptions;
  onChange: <K extends keyof AsciiOptions>(key: K, value: AsciiOptions[K]) => void;
  isVideo?: boolean;
  fps?: number;
  onFpsChange?: (fps: number) => void;
}) {
  return (
    <aside className="control-panel">
      <div className="panel-title">
        <div>
          <span className="eyebrow">TUNE YOUR OUTPUT</span>
          <h3>Render settings</h3>
        </div>
        <span className="settings-mark">⌘</span>
      </div>

      <label className="select-control">
        <span className="control-label">Character set</span>
        <select
          value={options.characterSet}
          onChange={(event) => onChange("characterSet", event.currentTarget.value as CharacterSet)}
        >
          <option value="standard">Standard · balanced</option>
          <option value="blocks">Block shades</option>
          <option value="minimal">Minimal</option>
          <option value="dense">Dense detail</option>
          <option value="custom">Custom symbols</option>
        </select>
      </label>

      {options.characterSet === "custom" && (
        <label className="select-control">
          <span className="control-label">Your symbols</span>
          <input
            className="text-input"
            type="text"
            maxLength={24}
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
        <label><input type="checkbox" checked={options.invert} onChange={(event) => onChange("invert", event.currentTarget.checked)} /> Invert tones</label>
        <label><input type="checkbox" checked={options.flipHorizontal} onChange={(event) => onChange("flipHorizontal", event.currentTarget.checked)} /> Flip horizontally</label>
      </div>

      <RangeControl
        label="Character density"
        value={options.columns}
        min={40}
        max={160}
        suffix=" cols"
        onChange={(value) => onChange("columns", value)}
      />
      <RangeControl
        label="Font size"
        value={options.fontSize}
        min={8}
        max={18}
        suffix=" px"
        onChange={(value) => onChange("fontSize", value)}
      />
      <RangeControl
        label="Brightness"
        value={options.brightness}
        min={-60}
        max={60}
        onChange={(value) => onChange("brightness", value)}
      />
      <RangeControl
        label="Contrast"
        value={options.contrast}
        min={-60}
        max={60}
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
              onChange={(event) => onChange("background", event.currentTarget.value)}
              aria-label="ASCII background color"
            />
            <code>{options.background.toUpperCase()}</code>
          </span>
        </label>
      </div>

      {isVideo && onFpsChange && (
        <RangeControl label="Render rate" value={fps} min={6} max={24} suffix=" fps" onChange={onFpsChange} />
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
}: {
  options: AsciiOptions;
  onChange: <K extends keyof AsciiOptions>(key: K, value: AsciiOptions[K]) => void;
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
      const formats = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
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
        downloadBlob(result, `ascii-studio-animation.${extension}`);
        setMessage("Animation exported.");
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
              <button type="button" className="quiet-button" onClick={() => { setImage(null); setLoadedImage(null); setFrameText(""); setError(""); setMessage(""); }}>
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
                {recordingAnimation ? "Stop & save" : canRecordAnimation ? "Export animation" : "Export unavailable"}
              </button>
            </div>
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
      <ControlPanel options={options} onChange={onChange} />
    </div>
  );
}

function VideoConverter({
  options,
  onChange,
}: {
  options: AsciiOptions;
  onChange: <K extends keyof AsciiOptions>(key: K, value: AsciiOptions[K]) => void;
}) {
  const [video, setVideo] = useState<VideoSource | null>(null);
  const [ready, setReady] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [fps, setFps] = useState(12);
  const [error, setError] = useState("");
  const [exportMessage, setExportMessage] = useState("");
  const [recording, setRecording] = useState(false);
  const [canRecord, setCanRecord] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const outputRef = useRef<HTMLCanvasElement>(null);
  const sampleRef = useRef<HTMLCanvasElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const supportedExtensions = /\.(mp4|webm|mov|m4v|ogv|ogg)$/i;

  useEffect(() => {
    setCanRecord(
      typeof MediaRecorder !== "undefined" &&
      typeof HTMLCanvasElement.prototype.captureStream === "function",
    );
  }, []);

  const receiveFile = useCallback((file: File) => {
    setError("");
    setExportMessage("");
    if (!file.type.startsWith("video/") && !supportedExtensions.test(file.name)) {
      setError("Choose a local video file such as MP4, WEBM, MOV, M4V, or OGV.");
      return;
    }
    if (file.size > 500 * 1024 * 1024) {
      setError("This video is over 500 MB. Choose a smaller clip to keep browser memory use manageable.");
      return;
    }
    setReady(false);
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

  const drawCurrentFrame = useCallback(() => {
    const element = videoRef.current;
    const output = outputRef.current;
    const sample = sampleRef.current;
    if (!element || !output || !sample || !element.videoWidth || !element.videoHeight) return;
    try {
      drawAsciiFrame(element, element.videoWidth, element.videoHeight, output, sample, options);
      setError("");
    } catch (renderError) {
      setError(renderError instanceof Error ? renderError.message : "The video frame could not be rendered.");
    }
  }, [options]);

  useEffect(() => {
    if (!ready) return;
    drawCurrentFrame();
    let animationId = 0;
    let lastFrameTime = 0;
    let failed = false;
    const renderLoop = (now: number) => {
      const element = videoRef.current;
      if (element && !element.paused && !element.ended && now - lastFrameTime >= 1000 / fps && !failed) {
        lastFrameTime = now;
        try {
          if (element.videoWidth && element.videoHeight && outputRef.current && sampleRef.current) {
            drawAsciiFrame(element, element.videoWidth, element.videoHeight, outputRef.current, sampleRef.current, options);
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
  }, [drawCurrentFrame, fps, options, ready]);

  const finishRecording = useCallback(() => {
    const recorder = recorderRef.current;
    if (recorder?.state === "recording") recorder.stop();
  }, []);

  const startExport = async () => {
    const canvas = outputRef.current;
    const element = videoRef.current;
    if (!canvas || !element || !ready) {
      setExportMessage("Wait for a decoded video frame before starting an export.");
      return;
    }
    if (!canRecord) {
      setExportMessage("This browser does not support canvas video recording. You can still preview the live ASCII video.");
      return;
    }

    try {
      const stream = canvas.captureStream(fps);
      const candidates = [
        "video/webm;codecs=vp9",
        "video/webm;codecs=vp8",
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
        setExportMessage("The browser encountered an error while encoding this video.");
        setRecording(false);
        stream.getTracks().forEach((track) => track.stop());
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        setRecording(false);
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
        downloadBlob(result, `ascii-studio.${extension}`);
        setExportMessage(`ASCII animation exported as ${type} (${formatBytes(result.size)}).`);
      };
      recorder.start(500);
      setRecording(true);
      setExportMessage("Recording rendered canvas frames. Playback will start from the beginning.");
      element.currentTime = 0;
      await element.play();
    } catch (exportError) {
      finishRecording();
      setRecording(false);
      setExportMessage(
        exportError instanceof Error
          ? `Export could not start: ${exportError.message}`
          : "Export could not start in this browser.",
      );
    }
  };

  const progress = duration > 0 ? Math.min(1, currentTime / duration) : 0;

  return (
    <div className="tool-layout">
      <div className="tool-main">
        {!video ? (
          <UploadZone
            kind="video"
            accept="video/*,.mp4,.webm,.mov,.m4v,.ogv,.ogg"
            helper="MP4 · WEBM · MOV · M4V · OGV  /  Up to 500 MB"
            onFile={receiveFile}
          />
        ) : (
          <>
            <div className="media-toolbar">
              <div className="file-detail">
                <span className="file-chip video-chip">VID</span>
                <div><strong>{video.file.name}</strong><span>{formatBytes(video.file.size)}{ready ? ` · ${duration ? `${Math.round(duration)} sec` : "Live stream"}` : " · Reading video…"}</span></div>
              </div>
              <button type="button" className="quiet-button" onClick={() => { setVideo(null); setReady(false); setError(""); setExportMessage(""); }}>
                Replace file
              </button>
            </div>

            <div className="preview-grid video-preview-grid">
              <section className="preview-card">
                <div className="preview-heading"><span>ORIGINAL VIDEO</span><span className="preview-dot" /></div>
                <div className="preview-stage video-stage">
                  <video
                    ref={videoRef}
                    src={video.url}
                    controls
                    playsInline
                    onLoadedMetadata={(event) => {
                      const element = event.currentTarget;
                      setDuration(Number.isFinite(element.duration) ? element.duration : 0);
                    }}
                    onLoadedData={() => { setReady(true); setError(""); }}
                    onError={() => {
                      setReady(false);
                      setError("This browser could not decode the video. Try an H.264 MP4 or VP8/VP9 WebM file.");
                    }}
                    onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
                    onSeeked={() => drawCurrentFrame()}
                    onPause={() => drawCurrentFrame()}
                    onEnded={() => { setCurrentTime(duration); finishRecording(); }}
                  />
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
                <div><span className="recording-indicator" /> Recording ASCII frames <strong>{Math.round(progress * 100)}%</strong></div>
                <progress value={progress} max={1} />
                <button className="text-button" type="button" onClick={finishRecording}>Stop and save current frames</button>
              </div>
            )}
            {error && <p className="notice error-notice" role="alert">{error}</p>}
            {exportMessage && <p className={`notice ${exportMessage.startsWith("Export could") || exportMessage.startsWith("This browser") || exportMessage.startsWith("No video") || exportMessage.startsWith("Wait for") ? "error-notice" : "success-notice"}`} role="status">{exportMessage}</p>}

            <div className="download-row video-export-row">
              <div><span className="export-caption">Capture the rendered animation</span><span className="export-subcaption">Records the ASCII canvas in a browser-supported format. Audio is not included.</span></div>
              <button
                className={recording ? "button button-outline export-button" : "button button-primary export-button"}
                type="button"
                disabled={!ready || (!recording && !canRecord)}
                onClick={recording ? finishRecording : startExport}
              >
                <Icon name={recording ? "video" : "download"} size={16} />
                {recording ? "Stop & save" : canRecord ? "Record ASCII video" : "Recording unavailable"}
              </button>
            </div>
          </>
        )}
        {!video && error && <p className="notice error-notice" role="alert">{error}</p>}
        {!video && exportMessage && <p className="notice error-notice" role="status">{exportMessage}</p>}
        <canvas ref={sampleRef} className="offscreen-canvas" aria-hidden="true" />
      </div>
      <ControlPanel options={options} onChange={onChange} isVideo fps={fps} onFpsChange={setFps} />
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

function SiteHeader() {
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
        <a href={`${SITE_BASE}/#studio`} onClick={closeMenu}>Studio</a>
        <a href={`${SITE_BASE}/how-to-use`} onClick={closeMenu}>How to use</a>
        <a href={`${SITE_BASE}/animations`} onClick={closeMenu}>Animations</a>
        <a href={`${SITE_BASE}/about`} onClick={closeMenu}>About</a>
        <a className="header-cta" href={`${SITE_BASE}/#studio`} onClick={closeMenu}>Open studio <Icon name="arrow" size={15} /></a>
      </nav>
    </header>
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
          <a href={`${SITE_BASE}/#studio`}>Open studio</a>
          <a href={`${SITE_BASE}/how-to-use`}>How to use</a>
          <a href={`${SITE_BASE}/animations`}>Animations</a>
          <a href={`${SITE_BASE}/about`}>About ASCII Studio</a>
        </div>
        <div className="footer-link-group">
          <h2>Information</h2>
          <a href={`${SITE_BASE}/privacy`}>Privacy policy</a>
          <a href={`${SITE_BASE}/terms`}>Terms of use</a>
          <a href={`${SITE_BASE}/developer`}>About the developer</a>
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

function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main>{children}</main>
      <SiteFooter />
    </>
  );
}

function HomePage() {
  const [mode, setMode] = useState<StudioMode>("image");
  const [options, setOptions] = useState<AsciiOptions>(initialOptions);

  const changeOption = <K extends keyof AsciiOptions>(key: K, value: AsciiOptions[K]) => {
    setOptions((current) => ({ ...current, [key]: value }));
  };

  const openStudio = (nextMode: StudioMode) => {
    setMode(nextMode);
    document.getElementById("studio")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      <section className="hero-section" id="home">
        <div className="hero-grid" aria-hidden="true" />
        <div className="hero-copy">
          <div className="hero-kicker"><span className="status-pip" /> BROWSER-POWERED MEDIA TOOL</div>
          <h1>TURN YOUR MEDIA<br />INTO <span>ASCII ART</span><b className="hero-period">.</b></h1>
          <p className="hero-subtitle">Transform images and videos into stunning text-based visual experiences.</p>
          <div className="hero-actions">
            <button className="button button-primary hero-button" type="button" onClick={() => openStudio("image")}><Icon name="image" /> Image converter <Icon name="arrow" size={16} /></button>
            <button className="button button-ghost hero-button" type="button" onClick={() => openStudio("video")}><Icon name="video" /> Video converter <Icon name="arrow" size={16} /></button>
          </div>
          <div className="hero-footnote"><Icon name="lock" size={15} /> Your files stay on your device. No uploads. No account.</div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" />
          <div className="art-core"><div className="core-cross" /><div className="core-scan" /><span>LOCAL<br />RENDER</span></div>
          <span className="art-coordinate coordinate-one">PIXEL → GLYPH</span>
          <span className="art-coordinate coordinate-two">CANVAS / 2D</span>
          <span className="art-coordinate coordinate-three">NO CLOUD REQUIRED</span>
          <span className="art-star star-one">✳</span><span className="art-star star-two">+</span>
        </div>
        <div className="hero-bottom">
          <span>01 — YOUR MEDIA, REIMAGINED</span><a href={`${SITE_BASE}/how-to-use`}>HOW TO USE <span className="down-arrow">→</span></a>
        </div>
      </section>

      <section className="studio-section section-wrap" id="studio">
        <div className="section-heading">
          <div><span className="eyebrow">THE WORKSPACE</span><h2>Make something <span>textual.</span></h2></div>
          <p>Every character is calculated from your media’s actual pixels. Tune it until it feels right.</p>
        </div>
        <div className="studio-shell">
          <div className="studio-topbar">
            <div className="window-lights"><i /><i /><i /></div>
            <div className="studio-path"><span>ASCII STUDIO</span><b>/</b> {mode === "image" ? "IMAGE_RENDER" : "VIDEO_RENDER"}</div>
            <span className="local-badge"><i /> LOCAL</span>
          </div>
          <div className="mode-tabs" role="tablist" aria-label="Converter type">
            <button type="button" role="tab" aria-selected={mode === "image"} className={mode === "image" ? "mode-tab active" : "mode-tab"} onClick={() => setMode("image")}><Icon name="image" size={17} /> Image converter</button>
            <button type="button" role="tab" aria-selected={mode === "video"} className={mode === "video" ? "mode-tab active" : "mode-tab"} onClick={() => setMode("video")}><Icon name="video" size={17} /> Video converter <span className="beta-tag">LIVE</span></button>
          </div>
          <div className="studio-content" role="tabpanel" aria-label={mode === "image" ? "Image converter workspace" : "Video converter workspace"}>
            {mode === "image"
              ? <ImageConverter options={options} onChange={changeOption} />
              : <VideoConverter options={options} onChange={changeOption} />}
          </div>
          <div className="studio-footbar"><span><span className="terminal-prompt">›</span> Ready for local media input</span><span>PROCESSING: CLIENT-SIDE ONLY</span></div>
        </div>
      </section>

      <section className="home-links section-wrap">
        <div className="section-heading">
          <div><span className="eyebrow">START HERE</span><h2>A creative tool, <span>clearly explained.</span></h2></div>
          <a className="text-link" href={`${SITE_BASE}/how-to-use`}>Read the quick guide <Icon name="arrow" size={15} /></a>
        </div>
        <div className="home-link-grid">
          <a className="home-link-card" href={`${SITE_BASE}/how-to-use`}><span className="step-index">01</span><div className="step-glyph">?</div><h3>How to use</h3><p>Follow the complete walkthrough, from choosing a file to exporting your result.</p><span className="step-meta">OPEN THE GUIDE →</span></a>
          <a className="home-link-card" href={`${SITE_BASE}/animations`}><span className="step-index">02</span><div className="step-glyph">↯</div><h3>Explore animations</h3><p>Preview falling-character and wave effects, then tune the speed to your taste.</p><span className="step-meta">SEE MOTION OPTIONS →</span></a>
          <a className="home-link-card" href={`${SITE_BASE}/about`}><span className="step-index">03</span><div className="step-glyph">A</div><h3>About the project</h3><p>Learn why ASCII Studio is built to keep media processing in your browser.</p><span className="step-meta">ABOUT ASCII STUDIO →</span></a>
        </div>
      </section>
        <section className="qr-section section-wrap" aria-labelledby="qr-title">
          <div className="qr-copy">
            <span className="eyebrow">SHARE ASCII STUDIO</span>
            <h2 id="qr-title">Take it with you<span>.</span></h2>
            <p>Scan the QR code to open ASCII Studio on your phone or another device.</p>
            <a className="qr-direct-link" href="https://officialhazim42.github.io/ascii-studio/" target="_blank" rel="noreferrer">
              Open the live website <Icon name="arrow" size={15} />
            </a>
          </div>
          <a
            className="qr-code-link"
            href="https://officialhazim42.github.io/ascii-studio/"
            target="_blank"
            rel="noreferrer"
            aria-label="Open ASCII Studio live website"
          >
            <img src={`${SITE_BASE}/site-qr.png`} alt="Scan to open ASCII Studio live website" />
          </a>
        </section>
    </>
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
  return (
    <article className="content-page section-wrap">
      <PageIntro eyebrow="QUICK START" title="How to use ASCII Studio" lead="A practical walkthrough of the workspace, controls, animation preview, and export options." />
      <section className="guide-grid" aria-label="Steps to use ASCII Studio">
        <article className="guide-card"><span className="step-index">01</span><div className="step-glyph">▧</div><h2>Choose a converter</h2><p>Open the Studio section and select <strong>Image converter</strong> or <strong>Video converter</strong> from the tabs above the workspace.</p></article>
        <article className="guide-card"><span className="step-index">02</span><div className="step-glyph">↑</div><h2>Add local media</h2><p>Drop a supported file on the upload area or choose <strong>browse files</strong>. Images can be JPG, JPEG, PNG, or WEBP; videos use a format your browser can play.</p></article>
        <article className="guide-card"><span className="step-index">03</span><div className="step-glyph">⚙</div><h2>Tune the render</h2><p>Use the settings panel to change character density, font size, brightness, contrast, character ramp, colors, inversion, and horizontal flip. Changes render immediately.</p></article>
        <article className="guide-card"><span className="step-index">04</span><div className="step-glyph">↯</div><h2>Preview motion</h2><p>For an image, choose <strong>Falling characters</strong> or <strong>Wave reveal</strong>, adjust animation speed, and replay the reveal. Video renders as it plays; its frame rate can be adjusted.</p></article>
        <article className="guide-card"><span className="step-index">05</span><div className="step-glyph">↓</div><h2>Export your work</h2><p>Save still images as PNG or download the character output as TXT. Export an image reveal as a short video when supported. For video, play the clip and select <strong>Record ASCII video</strong> to save the rendered canvas.</p></article>
        <article className="guide-card"><span className="step-index">06</span><div className="step-glyph">↺</div><h2>Start over safely</h2><p>Choose <strong>Replace file</strong> to load another item. Temporary preview URLs are released when media is replaced or the page is left.</p></article>
      </section>
      <section className="guide-note">
        <h2>Where is everything?</h2>
        <p>The original file and ASCII result sit side by side in the preview. Rendering controls are in the panel alongside the preview; animation controls appear under the image preview. Video controls and the timeline stay below the video previews.</p>
        <a className="button button-primary" href={`${SITE_BASE}/#studio`}>Open the studio <Icon name="arrow" size={15} /></a>
      </section>
    </article>
  );
}

function AnimationsPage() {
  return (
    <article className="content-page section-wrap">
      <PageIntro eyebrow="MOTION STUDIO" title="Give your ASCII art a little motion" lead="Turn a still image into a moving character reveal, or render an entire video frame by frame." />
      <section className="animation-options">
        <article className="animation-card">
          <span className="animation-mark">01 / IMAGE</span>
          <h2>Falling characters</h2>
          <p>Rows of glyphs fall into place from above, building the final image from top to bottom. Change the animation speed or replay after adjusting your image.</p>
          <span className="motion-demo motion-demo-fall" aria-hidden="true">#@%*+=-:.<br /> @%*+=-:.<br />  %*+=-:.</span>
        </article>
        <article className="animation-card">
          <span className="animation-mark">02 / IMAGE</span>
          <h2>Wave reveal</h2>
          <p>A moving wave sweeps through the rows as the image appears. Switch between the two motion styles below the image preview.</p>
          <span className="motion-demo motion-demo-wave" aria-hidden="true">~ ~ ~ ~ ~<br /> ~ ~ ~ ~ ~<br />~ ~ ~ ~ ~</span>
        </article>
        <article className="animation-card">
          <span className="animation-mark">03 / VIDEO</span>
          <h2>Live ASCII video</h2>
          <p>Play a local video to convert its frames in real time. Tune the frame rate, seek the timeline, and record the rendered canvas in a browser-supported format.</p>
          <span className="motion-demo motion-demo-live" aria-hidden="true">LIVE / 12 FPS</span>
        </article>
      </section>
      <section className="guide-note">
        <h2>Make it your own</h2>
        <p>Animation speed is independent from your image’s character density and color settings. Video rendering includes its own frame-rate control. All previews are generated locally in your browser.</p>
        <a className="button button-primary" href={`${SITE_BASE}/#studio`}>Try the animation controls <Icon name="arrow" size={15} /></a>
      </section>
    </article>
  );
}

function AboutPage() {
  return (
    <article className="content-page section-wrap">
      <PageIntro eyebrow="ABOUT THE PROJECT" title="A small tool for seeing pixels differently" lead="ASCII Studio turns familiar images and videos into character-based artwork without sending your files to a server." />
      <div className="prose-panel">
        <section><h2>What it does</h2><p>ASCII Studio samples media pixels in the browser, maps brightness to a character set, and draws a text-based interpretation on a canvas. You can refine the density, contrast, colors, and character ramp, then save an image or text result.</p></section>
        <section><h2>Built around local processing</h2><p>Your selected media is decoded and rendered on your device. There is no account, upload workflow, or backend conversion service. Video previews and animation captures rely on browser APIs and the codecs your browser supports.</p></section>
        <section><h2>Made for experimentation</h2><p>Try different character sets, color treatments, brightness, contrast, and motion styles. There is no single correct output—the controls are there to help you create something that feels like yours.</p></section>
        <a className="text-link" href={`${SITE_BASE}/developer`}>Meet the developer <Icon name="arrow" size={15} /></a>
      </div>
    </article>
  );
}

function PrivacyPage() {
  return (
    <article className="content-page section-wrap">
      <PageIntro eyebrow="PRIVACY POLICY" title="Your media stays yours" lead="This policy explains what ASCII Studio processes when you visit and use the website." />
      <div className="prose-panel policy-content">
        <p className="policy-updated">Last updated: December 24, 2026</p>
        <section><h2>Media you select</h2><p>Image and video files you choose are processed in your browser using local browser APIs. The application does not upload those files to an ASCII Studio server or save them to an account. Temporary object URLs used for previews are revoked when you replace the file or leave the page.</p></section>
        <section><h2>Information handled by the site</h2><p>The app does not ask you to create an account and does not include analytics, advertising, or tracking scripts. The site is hosted by GitHub Pages; its infrastructure may process basic connection information to deliver the website, subject to GitHub’s own policies.</p></section>
        <section><h2>Cookies and local storage</h2><p>ASCII Studio does not set application cookies or persist your media or settings in local storage. Your browser may keep ordinary cached website files to make future visits faster.</p></section>
        <section><h2>External links</h2><p>Links to GitHub, the developer’s portfolio, and email open services outside this app. Their privacy practices are governed by those services, not by ASCII Studio.</p></section>
        <section><h2>Contact</h2><p>For questions about this policy, contact <a href="mailto:hazimbashir.dev@gmail.com">the developer by email</a>.</p></section>
      </div>
    </article>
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
      <PageIntro eyebrow="TERMS OF USE" title="Use the studio thoughtfully" lead="These basic terms describe the intended use and limitations of this browser-based project." />
      <div className="prose-panel policy-content">
        <p className="policy-updated">Last updated: December 24, 2026</p>
        <section><h2>Your files and exports</h2><p>You choose which files to process. Conversion happens in your browser, and you are responsible for having the rights and permissions needed to use your source media and generated exports.</p></section>
        <section><h2>Availability and compatibility</h2><p>The website is provided as-is, without a guarantee that every browser, file, codec, or export format will work. Video playback and recording depend on browser support and available device resources.</p></section>
        <section><h2>Responsible use</h2><p>Do not use the website to violate another person’s rights or applicable law. Keep copies of important source files and exports; the app does not provide cloud backup.</p></section>
        <section><h2>Changes and contact</h2><p>Features and these terms may change as the project evolves. Questions can be sent to <a href="mailto:hazimbashir.dev@gmail.com">the developer by email</a>.</p></section>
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
  "/how-to-use": "How to Use — ASCII Studio",
  "/animations": "Animations — ASCII Studio",
  "/about": "About — ASCII Studio",
  "/privacy": "Privacy Policy — ASCII Studio",
  "/developer": "About the Developer — ASCII Studio",
  "/terms": "Terms of Use — ASCII Studio",
};

function App() {
  const pathname = window.location.pathname;
  const resolvedPath = pathname === SITE_BASE
    ? "/"
    : pathname.startsWith(`${SITE_BASE}/`)
      ? pathname.slice(SITE_BASE.length)
      : pathname;
  const route = resolvedPath.replace(/\/+$/, "") || "/";
  const title = pageTitles[route] ?? "Page Not Found — ASCII Studio";

  useEffect(() => {
    document.title = title;
  }, [title]);

  let page: ReactNode;
  switch (route) {
    case "/":
      page = <HomePage />;
      break;
    case "/how-to-use":
      page = <HowToUsePage />;
      break;
    case "/animations":
      page = <AnimationsPage />;
      break;
    case "/about":
      page = <AboutPage />;
      break;
    case "/privacy":
      page = <PrivacyPage />;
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

  return <SiteLayout>{page}</SiteLayout>;
}

export default App;
