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
type ImageSource = { file: File; url: string };
type VideoSource = { file: File; url: string };

const initialOptions: AsciiOptions = {
  columns: 100,
  fontSize: 12,
  brightness: 0,
  contrast: 0,
  characterSet: "standard",
  mode: "mono",
  foreground: "#d8f6df",
  background: "#080d0a",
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
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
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
        </select>
      </label>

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
  const outputRef = useRef<HTMLCanvasElement>(null);
  const sampleRef = useRef<HTMLCanvasElement>(null);
  const supportedExtensions = /\.(jpe?g|png|webp)$/i;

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
                <div className="preview-heading"><span>ASCII OUTPUT</span><span className="live-label"><i /> LIVE</span></div>
                <div className="preview-stage ascii-stage">
                  {!loadedImage && <div className="rendering-state"><span className="spinner" /> Reading image…</div>}
                  <canvas ref={outputRef} aria-label="Canvas-rendered ASCII image" style={{ visibility: loadedImage ? "visible" : "hidden" }} />
                </div>
              </section>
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

function App() {
  const [mode, setMode] = useState<StudioMode>("image");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [options, setOptions] = useState<AsciiOptions>(initialOptions);

  const changeOption = <K extends keyof AsciiOptions>(key: K, value: AsciiOptions[K]) => {
    setOptions((current) => ({ ...current, [key]: value }));
  };

  const openStudio = (nextMode: StudioMode) => {
    setMode(nextMode);
    document.getElementById("studio")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const closeMenu = () => setMobileMenuOpen(false);

  return (
    <>
      <header className="site-header">
        <a className="brand" href="#home" aria-label="ASCII Studio home">
          <span className="brand-mark"><span>&gt;</span><b>_</b></span>
          <span>ASCII<span className="brand-light">STUDIO</span></span>
        </a>
        <button className="mobile-menu-button" type="button" aria-label="Toggle navigation" aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
          <Icon name="menu" />
        </button>
        <nav className={mobileMenuOpen ? "main-nav nav-open" : "main-nav"} aria-label="Main navigation">
          <a href="#studio" onClick={closeMenu}>Studio</a>
          <a href="#how-it-works" onClick={closeMenu}>How it works</a>
          <a href="#about" onClick={closeMenu}>About</a>
          <a href="#privacy" onClick={closeMenu}>Privacy</a>
          <button className="header-cta" type="button" onClick={() => { closeMenu(); openStudio("image"); }}>Open studio <Icon name="arrow" size={15} /></button>
        </nav>
      </header>

      <main>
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
            <span>01 — YOUR MEDIA, REIMAGINED</span><span>SCROLL TO EXPLORE <span className="down-arrow">↓</span></span>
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

        <section className="how-section section-wrap" id="how-it-works">
          <div className="section-heading">
            <div><span className="eyebrow">UNDER THE SURFACE</span><h2>Pixels in. <span>Characters out.</span></h2></div>
            <p>No filters pretending to be ASCII. A lightweight rendering pipeline translates real image data into a readable character grid.</p>
          </div>
          <div className="steps-grid">
            <article className="step-card"><span className="step-index">01</span><div className="step-glyph">▧</div><h3>Load locally</h3><p>Your image or video is read directly from your device with the browser’s native media APIs.</p><span className="step-meta">FILE → BROWSER</span></article>
            <article className="step-card"><span className="step-index">02</span><div className="step-glyph">◌</div><h3>Sample pixels</h3><p>Canvas scales each frame to a character grid, then measures pixel brightness and color.</p><span className="step-meta">PIXELS → VALUES</span></article>
            <article className="step-card"><span className="step-index">03</span><div className="step-glyph">▤</div><h3>Render &amp; export</h3><p>Brightness maps to your chosen character set. Save a PNG or text image, or record video frames.</p><span className="step-meta">VALUES → GLYPHS</span></article>
          </div>
        </section>

        <section className="about-section section-wrap" id="about">
          <div className="about-panel">
            <div className="about-mark" aria-hidden="true"><span>H</span><i>•</i></div>
            <div className="about-copy">
              <span className="eyebrow">BUILT WITH CURIOSITY</span>
              <h2>Meet the maker<span>.</span></h2>
              <p className="about-intro">A small creative tool for turning familiar pixels into something a little unexpected.</p>
              <div className="developer-details">
                <div><span>NAME</span><strong>HAZIM BASHIR FAQEER</strong></div>
                <div><span>ROLE</span><strong>Android Developer &amp; Software Creator</strong></div>
                <div><span>BASED IN</span><strong>Ganderbal, Jammu &amp; Kashmir, India</strong></div>
              </div>
              <div className="developer-links">
                <a href="https://github.com/officialhazim42" target="_blank" rel="noreferrer">GitHub <Icon name="arrow" size={14} /></a>
                <a href="https://haxim.vercel.app/" target="_blank" rel="noreferrer">Portfolio <Icon name="arrow" size={14} /></a>
                <a href="mailto:hazimbashir.dev@gmail.com">Email <Icon name="arrow" size={14} /></a>
              </div>
            </div>
            <span className="about-watermark" aria-hidden="true">HBF</span>
          </div>
        </section>

        <section className="privacy-section section-wrap" id="privacy">
          <div className="privacy-icon"><Icon name="lock" size={22} /></div>
          <div><span className="eyebrow">PRIVACY, BY DESIGN</span><h2>Your media stays <span>yours.</span></h2><p>ASCII Studio works in your browser. Selected media is not sent to a server, and there are no accounts, trackers, or API keys. Temporary preview URLs are released when you replace the media or leave the page.</p></div>
          <div className="privacy-facts"><span><i /> No server uploads</span><span><i /> No sign-in</span><span><i /> No stored files</span></div>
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
            <img src={`${import.meta.env.BASE_URL}site-qr.png`} alt="Scan to open ASCII Studio live website" />
          </a>
        </section>
      </main>

      <footer className="site-footer">
        <a className="brand footer-brand" href="#home"><span className="brand-mark"><span>&gt;</span><b>_</b></span><span>ASCII<span className="brand-light">STUDIO</span></span></a>
        <span>Made for the love of pixels and monospace.</span>
        <a href="#home">BACK TO TOP ↑</a>
      </footer>
    </>
  );
}

export default App;
