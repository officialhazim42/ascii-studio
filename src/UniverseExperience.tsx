import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

type Point = [number, number, number, number, number, number];
type Particles = { positions: Float32Array; colors: Float32Array };
type StoryScene = {
  shape: () => Particles;
  caption: string;
  size: number;
  alpha: number;
  duration: number;
  beat?: boolean;
  tilt?: number;
  wide?: number;
  flat?: boolean;
};

const PHRASES = `English|I love you;Hindi|मैं तुमसे प्यार करता हूँ;Spanish|Te amo;French|Je t'aime;German|Ich liebe dich;Italian|Ti amo;Portuguese|Eu te amo;Russian|Я тебя люблю;Japanese|愛してる;Korean|사랑해;Chinese|我爱你;Arabic|أحبك;Bengali|আমি তোমাকে ভালোবাসি;Punjabi|ਮੈਂ ਤੈਨੂੰ ਪਿਆਰ ਕਰਦਾ ਹਾਂ;Tamil|நான் உன்னை காதலிக்கிறேன்;Telugu|నేను నిన్ను ప్రేమిస్తున్నాను;Marathi|माझं तुझ्यावर प्रेम आहे;Gujarati|હું તને પ્રેમ કરું છું;Kannada|ನಾನು ನಿನ್ನನ್ನು ಪ್ರೀತಿಸುತ್ತೇನೆ;Malayalam|ഞാൻ നിന്നെ സ്നേഹിക്കുന്നു;Urdu|میں تم سے پیار کرتا ہوں;Nepali|म तिमीलाई माया गर्छु;Sinhala|මම ඔයාට ආදරෙයි;Thai|ฉันรักคุณ;Vietnamese|Anh yêu em;Indonesian|Aku cinta kamu;Malay|Saya cintakan awak;Filipino|Mahal kita;Turkish|Seni seviyorum;Persian|دوستت دارم;Hebrew|אני אוהב אותך;Greek|Σ' αγαπώ;Polish|Kocham cię;Ukrainian|Я тебе кохаю;Czech|Miluji tě;Slovak|Ľúbim ťa;Hungarian|Szeretlek;Romanian|Te iubesc;Bulgarian|Обичам те;Serbian|Волим те;Croatian|Volim te;Slovenian|Ljubim te;Dutch|Ik hou van jou;Swedish|Jag älskar dig;Norwegian|Jeg elsker deg;Danish|Jeg elsker dig;Finnish|Minä rakastan sinua;Icelandic|Ég elska þig;Estonian|Ma armastan sind;Latvian|Es tevi mīlu;Lithuanian|Aš tave myliu;Albanian|Të dua;Catalan|T'estimo;Basque|Maite zaitut;Galician|Quérote;Irish|Is breá liom thú;Welsh|Rwy'n dy garu di;Swahili|Nakupenda;Zulu|Ngiyakuthanda;Xhosa|Ndiyakuthanda;Yoruba|Mo nífẹ́ rẹ;Igbo|A hụrụ m gị n'anya;Hausa|Ina sonki;Afrikaans|Ek is lief vir jou;Somali|Waan ku jeclahay;Amharic|እወድሃለሁ;Armenian|Սիրում եմ քեզ;Georgian|მიყვარხარ;Kazakh|Мен сені сүйемін;Mongolian|Би чамд хайртай;Burmese|မင်းကိုချစ်တယ်;Khmer|ខ្ញុំស្រលាញ់អ្នក;Lao|ຂ້ອຍຮັກເຈົ້າ;Hawaiian|Aloha wau iā ʻoe;Esperanto|Mi amas vin;Haitian Creole|Mwen renmen ou;Odia|ମୁଁ ତୁମକୁ ଭଲପାଏ;Assamese|মই তোমাক ভাল পাওঁ;Sanskrit|त्वयि स्निह्यामि;Konkani|हांव तुजो मोग करतां;Sindhi|مان توسان پيار ڪيان ٿو;Pashto|زه تا سره مينه لرم;Uzbek|Men seni sevaman;Azerbaijani|Mən səni sevirəm;Turkmen|Men seni söýýärin;Kyrgyz|Мен сени сүйөм;Tajik|Ман туро дӯст медорам;Tatar|Мин сине яратам;Belarusian|Я цябе кахаю;Macedonian|Те сакам;Maltese|Inħobbok;Luxembourgish|Ech hunn dech gär;Breton|Da garout a ran;Scottish Gaelic|Tha gaol agam ort;Corsican|Ti tengu caru;Occitan|T'aimi;West Frisian|Ik hâld fan dy;Faroese|Eg elski teg;Greenlandic|Asavakkit;Manx|Ta graih aym ort;Cornish|My a'th kar;Yiddish|איך האָב דיך ליב;Kurdish|Ez ji te hez dikim;Uyghur|مەن سېنى سۆيىمەن;Javanese|Aku tresna kowe;Sundanese|Abdi bogoh ka anjeun;Cebuano|Gihigugma tika;Ilocano|Ay-ayaten ka;Māori|Kei te aroha au i a koe;Samoan|Ou te alofa ia te oe;Tongan|ʻOku ou ʻofa atu;Tahitian|Ua here vau ia ʻoe;Fijian|Au domoni iko;Malagasy|Tiako ianao;Shona|Ndinokuda;Chichewa|Ndimakukonda;Kinyarwanda|Ndagukunda;Lingala|Nalingi yo;Setswana|Ke a go rata;Sesotho|Kea u rata;Oromo|Sin jaalladha;Quechua|Kuyayki;Guarani|Rohayhu;Navajo|Ayóó ánííníshní;Hmong|Kuv hlub koj;Cantonese|我愛你;Papiamento|Mi stima bo;Jamaican Patois|Mi love yuh;Asturian|Quiérote;Ligurian|Te veuggio ben;Klingon|qamuSHa';Sicilian|Ti vogghiu beni;Friulian|O ti vuei ben;Aragonese|T'estimo;Swazi|Ngiyakutsandza;Bambara|N b'i fe;Wolof|Dama la nob;Twi|Me dɔ wo;Kapampangan|Kaluguran daka;Waray|Hinihigugma ta ikaw;Tok Pisin|Mi laikim yu;Sranan|Mi lobi yu;Chamorro|Hu guaiya hao;Interlingua|Io te ama`
  .split(";")
  .map((phrase) => phrase.split("|"));

const randomBetween = (min: number, max: number) => min + (max - min) * Math.random();

export default function UniverseExperience({ preview = false, paused = false }: { preview?: boolean; paused?: boolean }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const pausedRef = useRef(paused);
  const startStoryRef = useRef<() => void>(() => {});
  const scatterRef = useRef<() => void>(() => {});
  const advanceRef = useRef<() => void>(() => {});
  const nameRef = useRef("You");
  const [started, setStarted] = useState(false);
  const [caption, setCaption] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const stage = stageRef.current;
    const canvasHost = canvasHostRef.current;
    if (!stage || !canvasHost) return;

    const compact = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 700;
    const particleCount = compact ? 5000 : 9000;
    const tau = Math.PI * 2;
    let renderer: THREE.WebGLRenderer;

    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, compact ? 1.4 : 1.75));
    } catch {
      setError("This interactive scene needs WebGL. Enable hardware acceleration or try a WebGL-capable browser.");
      return;
    }

    const canvas = renderer.domElement;
    canvas.setAttribute("aria-label", preview
      ? "Preview of the animated multilingual particle story."
      : "Animated multilingual particle scene. Drag to rotate, click to scatter, or double-click to advance.");
    canvas.tabIndex = preview ? -1 : 0;
    canvasHost.append(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    const atlas = document.createElement("canvas");
    atlas.width = atlas.height = 2048;
    const atlasContext = atlas.getContext("2d");
    if (!atlasContext) {
      setError("The browser could not create the canvas needed for the particle textures.");
      renderer.dispose();
      canvas.remove();
      return;
    }
    atlasContext.fillStyle = "#fff";
    atlasContext.textAlign = "center";
    atlasContext.textBaseline = "middle";
    atlasContext.font = '700 42px "Segoe UI", sans-serif';
    PHRASES.forEach((phrase, index) => {
      atlasContext.fillText(phrase[1], (index % 4) * 512 + 256, (Math.floor(index / 4) * 2048) / 36 + 1024 / 36, 490);
    });

    const makeParticles = (createPoint: (index: number) => Point): Particles => {
      const positions = new Float32Array(particleCount * 3);
      const colors = new Float32Array(particleCount * 3);
      const color = new THREE.Color();
      for (let index = 0; index < particleCount; index += 1) {
        const [x, y, z, hue, saturation, lightness] = createPoint(index);
        positions.set([x, y, z], index * 3);
        color.setHSL(hue, saturation, lightness);
        colors.set([color.r, color.g, color.b], index * 3);
      }
      return { positions, colors };
    };

    const sky = () => makeParticles(() => {
      const radius = randomBetween(3, 11);
      const angle = Math.random() * tau;
      const vertical = randomBetween(-1, 1);
      const horizontal = Math.sqrt(1 - vertical * vertical);
      return [
        radius * horizontal * Math.cos(angle),
        radius * vertical,
        radius * horizontal * Math.sin(angle) - 2,
        Math.random() < 0.7 ? randomBetween(0.74, 0.92) : randomBetween(0.55, 0.62),
        0.9,
        randomBetween(0.55, 0.85),
      ];
    });
    const heart = () => makeParticles(() => {
      let x = 0;
      let y = 0;
      let z = 0;
      let value = 0;
      do {
        x = randomBetween(-1.2, 1.2);
        y = randomBetween(-1.1, 1.3);
        z = randomBetween(-0.7, 0.7);
        const q = x * x + 2.25 * z * z + y * y - 1;
        value = q * q * q - x * x * y * y * y - 0.1125 * z * z * y * y * y;
      } while (value > 0 || (value < -0.06 && Math.random() < 0.93));
      return [x * 2.1, y * 2.1 - 0.2, z * 2.1, randomBetween(0.91, 1), 0.95, randomBetween(0.45, 0.72)];
    });
    const galaxy = () => makeParticles((index) => {
      const radius = Math.pow(Math.random(), 1.6) * 3.6;
      const angle = (index % 4) * tau / 4 + radius * 1.7 + randomBetween(-0.35, 0.35);
      return [
        Math.cos(angle) * radius + randomBetween(-0.1, 0.1),
        randomBetween(-0.18, 0.18) * (1.3 - radius / 3.6),
        Math.sin(angle) * radius + randomBetween(-0.1, 0.1),
        radius < 0.7 ? 0.1 : randomBetween(0.6, 0.9),
        0.9,
        radius < 0.7 ? 0.75 : randomBetween(0.5, 0.72),
      ];
    });
    const rose = () => makeParticles((index) => {
      if (index % 6 === 0) {
        const t = Math.random();
        if (Math.random() < 0.7) {
          return [Math.sin(t * 3) * 0.12 + randomBetween(-0.05, 0.05), -3.4 + t * 3.6, randomBetween(-0.05, 0.05), 0.42, 0.8, randomBetween(0.35, 0.6)];
        }
        const side = Math.random() < 0.5 ? -1 : 1;
        const width = Math.sin(Math.PI * t) * 0.35 * randomBetween(-1, 1);
        return [side * t * 1.2, -2.2 + side * 0.3 + t * 0.6 + width, width * 0.5, 0.4, 0.75, randomBetween(0.35, 0.6)];
      }
      const pick = Math.random();
      const ring = pick < 0.1 ? 0 : pick < 0.22 ? 1 : pick < 0.42 ? 2 : pick < 0.68 ? 3 : 4;
      const [petals, radius, height, base] = [
        [3, 0.4, 1.5, 0.25],
        [4, 0.75, 1.4, 0.2],
        [5, 1.2, 1.2, 0.05],
        [5, 1.75, 0.85, -0.15],
        [6, 2.35, 0.45, -0.35],
      ][ring];
      const petal = Math.floor(Math.random() * petals);
      const u = randomBetween(-1, 1);
      const rim = Math.random() < 0.55;
      const v = (rim ? 1 : Math.sqrt(Math.random())) * (1 - 0.28 * u ** 4);
      const angle = (petal + u * 0.56) / petals * tau + ring * 0.8;
      const r = 0.08 + radius * Math.pow(v, 0.8);
      return [Math.cos(angle) * r, base + height * v * v + 0.1 * u * u * v, Math.sin(angle) * r, rim ? 0.95 : 0.93, 0.9, rim ? 0.72 : 0.16 + v * 0.22];
    });
    const words = (lines: string[]) => {
      const textCanvas = document.createElement("canvas");
      textCanvas.width = textCanvas.height = 600;
      const context = textCanvas.getContext("2d");
      if (!context) throw new Error("The browser could not create a canvas for the message.");
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillStyle = "#fff";
      lines.forEach((line, index) => {
        let size = 200;
        do {
          context.font = `900 ${size}px Arial, sans-serif`;
          size -= 4;
        } while (context.measureText(line).width > 570 && size > 4);
        context.fillText(line, 300, 300 + (index - (lines.length - 1) / 2) * 185);
      });
      const data = context.getImageData(0, 0, 600, 600).data;
      const points: [number, number][] = [];
      for (let y = 0; y < 600; y += 3) {
        for (let x = 0; x < 600; x += 3) {
          if (data[(y * 600 + x) * 4 + 3] > 128) points.push([x, y]);
        }
      }
      return makeParticles(() => {
        const [x, y] = points[Math.floor(Math.random() * points.length)];
        return [(x - 300) / 103, (300 - y) / 103, randomBetween(-0.08, 0.08), randomBetween(0.9, 1.02) % 1, 0.95, randomBetween(0.62, 0.85)];
      });
    };

    const quad = new THREE.PlaneGeometry(1, 1);
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.index = quad.index;
    geometry.attributes.position = quad.attributes.position;
    geometry.attributes.uv = quad.attributes.uv;
    const attach = (name: string, values: Float32Array, itemSize: number) => {
      const attribute = new THREE.InstancedBufferAttribute(values, itemSize);
      geometry.setAttribute(name, attribute);
      return attribute;
    };
    const initial = sky();
    const fromPositions = attach("aA", initial.positions.slice(), 3);
    const toPositions = attach("aB", initial.positions.slice(), 3);
    const fromColors = attach("cA", initial.colors.slice(), 3);
    const toColors = attach("cB", initial.colors.slice(), 3);
    const info = new Float32Array(particleCount * 2);
    for (let index = 0; index < particleCount; index += 1) {
      info.set([index % PHRASES.length, Math.random()], index * 2);
    }
    attach("aI", info, 2);

    const uniforms = {
      map: { value: new THREE.CanvasTexture(atlas) },
      mixT: { value: 1 },
      time: { value: 0 },
      size: { value: 0.12 },
      burst: { value: 0 },
      beat: { value: 0 },
      wide: { value: 9 },
      alpha: { value: 0.8 },
    };
    const material = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute vec3 aA, aB, cA, cB;
        attribute vec2 aI;
        uniform float mixT, time, size, burst, beat, wide;
        varying vec2 vUv;
        varying vec3 vC;
        void main() {
          float g = smoothstep(0.0, 1.0, clamp(mixT * 1.6 - aI.y * 0.6, 0.0, 1.0));
          vec3 p = mix(aA, aB, g);
          float sw = sin(g * 3.14159) * (0.6 + aI.y);
          p += vec3(sin(aI.y * 40.0 + time), cos(aI.y * 71.0 + time), sin(aI.y * 93.0)) * sw * 0.7;
          p += vec3(sin(time * 0.8 + aI.y * 50.0), cos(time * 0.7 + aI.y * 31.0), 0.0) * 0.025;
          p *= 1.0 + beat * 0.09 + burst * (0.3 + aI.y * aI.y * 1.6);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float h = size * (0.6 + aI.y * aI.y * 1.1);
          mv.xy += position.xy * vec2(h * wide, h);
          gl_Position = projectionMatrix * mv;
          vec2 cell = vec2(mod(aI.x, 4.0), floor(aI.x / 4.0));
          vUv = vec2((cell.x + uv.x) / 4.0, 1.0 - (cell.y + 1.0 - uv.y) / 36.0);
          vC = mix(cA, cB, g) * (0.8 + 0.35 * sin(time * 2.0 + aI.y * 60.0));
        }`,
      fragmentShader: `
        uniform sampler2D map;
        uniform float alpha;
        varying vec2 vUv;
        varying vec3 vC;
        void main() {
          float a = texture2D(map, vUv).a;
          if (a < 0.03) discard;
          gl_FragColor = vec4(vC, a * alpha);
        }`,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    const group = new THREE.Group();
    group.add(mesh);
    scene.add(group);

    let scenes: StoryScene[] = [];
    let sceneIndex = 0;
    let sceneClock = 0;
    let isStarted = false;
    let burst = 0;
    let yaw = 0;
    let pitch = 0;
    let spin = 0;
    let pointer: { x: number; y: number; moved: number } | null = null;
    let lastTap = 0;
    let lastFrame = 0;
    let beatNumber = 0;
    let width = 0;
    let height = 0;
    let animationFrame = 0;
    let captionTimer = 0;
    let audio: AudioContext | undefined;

    const buildStory = () => {
      const name = nameRef.current;
      scenes = [
        { shape: sky, caption: "Out of all these stars…", size: 0.11, alpha: 0.9, duration: 4 },
        { shape: heart, caption: "my heart found one.", size: 0.085, alpha: 0.6, duration: 7, beat: true },
        { shape: galaxy, caption: "In every universe,", size: 0.075, alpha: 0.55, duration: 6, tilt: 0.6 },
        { shape: rose, caption: "in every language,", size: 0.064, alpha: 0.85, duration: 7, tilt: 0.6, wide: 3.5 },
        { shape: () => words([name.toUpperCase()]), caption: "it is always you.", size: 0.05, alpha: 0.5, duration: 5, flat: true },
        { shape: () => words(["I LOVE", "YOU"]), caption: `${name}, this was made for you.`, size: 0.055, alpha: 0.5, duration: Number.POSITIVE_INFINITY, flat: true, beat: true },
      ];
    };

    const goToScene = (index: number) => {
      sceneIndex = index;
      sceneClock = 0;
      const storyScene = scenes[index];
      const particles = storyScene.shape();
      fromPositions.array.set(toPositions.array);
      fromColors.array.set(toColors.array);
      toPositions.array.set(particles.positions);
      toColors.array.set(particles.colors);
      [fromPositions, fromColors, toPositions, toColors].forEach((attribute) => {
        attribute.needsUpdate = true;
      });
      uniforms.mixT.value = 0;
      yaw = 0;
      pitch = 0;
      setCaption("");
      window.clearTimeout(captionTimer);
      captionTimer = window.setTimeout(() => {
        if (sceneIndex === index) setCaption(storyScene.caption);
      }, 900);
    };

    const scatter = () => {
      if (isStarted) burst = 1;
    };
    const advance = () => {
      if (isStarted && scenes.length > 0) goToScene((sceneIndex + 1) % scenes.length);
    };
    const onPointerDown = (event: PointerEvent) => {
      pointer = { x: event.clientX, y: event.clientY, moved: 0 };
      canvas.setPointerCapture(event.pointerId);
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!pointer) return;
      const deltaX = event.clientX - pointer.x;
      const deltaY = event.clientY - pointer.y;
      pointer.moved += Math.abs(deltaX) + Math.abs(deltaY);
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      yaw += deltaX * 0.008;
      pitch = Math.max(-1, Math.min(1, pitch + deltaY * 0.005));
    };
    const onPointerUp = (event: PointerEvent) => {
      if (pointer && pointer.moved < 10 && isStarted) {
        const now = performance.now();
        if (now - lastTap < 350) advance();
        else scatter();
        lastTap = now;
      }
      pointer = null;
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    };
    const onPointerCancel = () => {
      pointer = null;
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isStarted) return;
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        advance();
      } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        yaw += event.key === "ArrowLeft" ? -0.25 : 0.25;
      } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
        pitch = Math.max(-1, Math.min(1, pitch + (event.key === "ArrowUp" ? -0.2 : 0.2)));
      }
    };
    const resize = () => {
      width = stage.clientWidth;
      height = stage.clientHeight;
      if (width === 0 || height === 0) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(stage);
    if (!preview) {
      canvas.addEventListener("pointerdown", onPointerDown);
      canvas.addEventListener("pointermove", onPointerMove);
      canvas.addEventListener("pointerup", onPointerUp);
      canvas.addEventListener("pointercancel", onPointerCancel);
      canvas.addEventListener("keydown", onKeyDown);
    }
    window.addEventListener("resize", resize);
    resize();

    const playHeartbeat = () => {
      if (!audio) return;
      [0, 0.22].forEach((delay, index) => {
        const oscillator = audio!.createOscillator();
        const gain = audio!.createGain();
        const time = audio!.currentTime + delay;
        oscillator.frequency.setValueAtTime(95, time);
        oscillator.frequency.exponentialRampToValueAtTime(42, time + 0.16);
        gain.gain.setValueAtTime(index === 0 ? 0.4 : 0.25, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);
        oscillator.connect(gain).connect(audio!.destination);
        oscillator.start(time);
        oscillator.stop(time + 0.22);
      });
    };

    const frame = (now: number) => {
      const delta = Math.min((now - lastFrame) / 1000, 0.05) || 0;
      lastFrame = now;
      uniforms.time.value += delta;
      camera.position.z = Math.max(10, 3.3 / (0.414 * camera.aspect));
      const currentScene = isStarted ? scenes[sceneIndex] : undefined;
      if (isStarted && currentScene && !pausedRef.current) {
        sceneClock += delta;
        if (sceneClock > currentScene.duration && !pointer) advance();
      }
      uniforms.mixT.value = Math.min(1, uniforms.mixT.value + delta / 2.6);
      const size = currentScene?.size ?? 0.11;
      const alpha = currentScene?.alpha ?? 0.8;
      const wide = currentScene?.wide ?? 9;
      uniforms.size.value += (size - uniforms.size.value) * delta * 2;
      uniforms.alpha.value += (alpha - uniforms.alpha.value) * delta * 2;
      uniforms.wide.value += (wide - uniforms.wide.value) * delta * 2;
      burst *= Math.pow(0.12, delta);
      uniforms.burst.value = Math.sin(Math.min(1, burst) * Math.PI) * 0.5 + burst * 0.25;

      let beat = 0;
      if (currentScene?.beat) {
        const cycle = sceneClock % 1.15;
        beat = Math.exp(-Math.pow((cycle - 0.12) / 0.07, 2))
          + 0.6 * Math.exp(-Math.pow((cycle - 0.36) / 0.07, 2));
        const currentBeat = Math.floor(sceneClock / 1.15);
        if (currentBeat !== beatNumber && sceneClock > 1) {
          beatNumber = currentBeat;
          if (!preview) playHeartbeat();
        }
      }
      uniforms.beat.value = beat;
      spin = currentScene?.flat
        ? Math.sin(uniforms.time.value * 0.4) * 0.12
        : spin + delta * 0.28;
      if (currentScene?.flat && !pointer) {
        yaw *= 0.96;
        pitch *= 0.96;
      }
      group.rotation.y += Math.atan2(Math.sin(spin + yaw - group.rotation.y), Math.cos(spin + yaw - group.rotation.y)) * Math.min(1, delta * 4);
      group.rotation.x += ((currentScene?.tilt ?? 0) + pitch - group.rotation.x) * Math.min(1, delta * 3);
      if (!pausedRef.current) renderer.render(scene, camera);
      animationFrame = window.requestAnimationFrame(frame);
    };
    animationFrame = window.requestAnimationFrame(frame);

    const startStory = () => {
      nameRef.current = nameInputRef.current?.value.trim() || "You";
      buildStory();
      try {
        audio = new AudioContext();
      } catch (cause) {
        setError(cause instanceof Error ? `The scene will run without heartbeat audio: ${cause.message}` : "The scene will run without heartbeat audio.");
      }
      isStarted = true;
      setStarted(true);
      goToScene(0);
      canvas.focus({ preventScroll: true });
    };
    if (preview) {
      buildStory();
      isStarted = true;
      goToScene(0);
    }
    startStoryRef.current = startStory;
    scatterRef.current = scatter;
    advanceRef.current = advance;

    return () => {
      window.cancelAnimationFrame(animationFrame);
      window.clearTimeout(captionTimer);
      window.removeEventListener("resize", resize);
      resizeObserver.disconnect();
      if (!preview) {
        canvas.removeEventListener("pointerdown", onPointerDown);
        canvas.removeEventListener("pointermove", onPointerMove);
        canvas.removeEventListener("pointerup", onPointerUp);
        canvas.removeEventListener("pointercancel", onPointerCancel);
        canvas.removeEventListener("keydown", onKeyDown);
      }
      void audio?.close();
      uniforms.map.value.dispose();
      material.dispose();
      geometry.dispose();
      quad.dispose();
      renderer.dispose();
      canvas.remove();
      startStoryRef.current = () => {};
      scatterRef.current = () => {};
      advanceRef.current = () => {};
    };
  }, [preview]);

  if (preview) {
    return (
      <div className="universe-preview-stage" ref={stageRef}>
        <div className="universe-canvas" ref={canvasHostRef} />
        {caption && <p className="universe-caption">{caption}</p>}
        {error && <p className="universe-error" role="alert">{error}</p>}
      </div>
    );
  }

  return (
    <section className="universe-page" aria-label="Every Universe Says I Love You interactive story">
      <header className="universe-intro">
        <span className="eyebrow">AN INTERACTIVE PARTICLE STORY</span>
        <h1>Every universe says <span>I love you.</span></h1>
        <p>Thousands of words drift through the stars, then gather into a message made just for you.</p>
      </header>
      <div className="universe-stage" ref={stageRef}>
        <div className="universe-canvas" ref={canvasHostRef} />
        <form
          className={started ? "universe-start is-dismissed" : "universe-start"}
          onSubmit={(event) => {
            event.preventDefault();
            startStoryRef.current();
          }}
          aria-hidden={started}
        >
          <span className="universe-orbit-mark" aria-hidden="true">∞</span>
          <h2>Someone left a universe<br />for you.</h2>
          <p>Enter your name to open the story.</p>
          <label className="sr-only" htmlFor="universe-name">Your name</label>
          <input
            id="universe-name"
            ref={nameInputRef}
            type="text"
            maxLength={16}
            placeholder="Type your name"
            autoComplete="off"
            disabled={started || Boolean(error)}
          />
          <button className="button button-primary" type="submit" disabled={started || Boolean(error)}>Open it <span aria-hidden="true">↗</span></button>
        </form>
        {caption && <p className="universe-caption" aria-live="polite">{caption}</p>}
        <p className={started ? "universe-hint is-visible" : "universe-hint"}>drag to turn · tap to scatter · double tap for next</p>
        {started && (
          <div className="universe-actions" aria-label="Scene controls">
            <button className="button button-outline" type="button" onClick={() => scatterRef.current()}>Scatter</button>
            <button className="button button-outline" type="button" onClick={() => advanceRef.current()}>Next scene</button>
          </div>
        )}
        {error && <p className="universe-error" role="alert">{error}</p>}
        <a className="universe-credit" href="https://haxim.vercel.app" target="_blank" rel="noopener noreferrer">Created by Hazim</a>
      </div>
    </section>
  );
}
