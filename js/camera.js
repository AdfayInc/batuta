// Cámara + detección del cuerpo (MediaPipe Pose Landmarker, corre en tu compu, nada se sube).
import { FilesetResolver, PoseLandmarker, HandLandmarker } from '../vendor/mediapipe/vision_bundle.mjs';

const WASM = new URL('../vendor/mediapipe/wasm', import.meta.url).href;
const MODEL = new URL('../models/pose_landmarker_lite.task', import.meta.url).href;
const HAND_MODEL = new URL('../models/hand_landmarker.task', import.meta.url).href;

export class PoseTracker {
  constructor(video) {
    this.video = video;
    this.landmarker = null;
    this.stream = null;
    this.running = false;
    this.landmarks = null;
    this.hands = [];
    this.handLandmarker = null;
    this.onResult = null;
    this.camFps = 0; // imágenes por segundo que entrega la cámara
    this.detectFps = 0; // imágenes por segundo que alcanza a analizar el detector
    this._lastVideoTime = -1;
    this._frames = 0;
    this._fpsStart = 0;
    this._camFrames = 0;
    this._camStart = 0;
    this._loop = this._loop.bind(this);
    this._onVideoFrame = this._onVideoFrame.bind(this);
  }

  get aspect() {
    return this.video.videoWidth && this.video.videoHeight ? this.video.videoWidth / this.video.videoHeight : 4 / 3;
  }

  async start() {
    if (this.running) return;
    this.stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 }, facingMode: 'user' },
      audio: false,
    });
    this.video.srcObject = this.stream;
    this.video.muted = true;
    this.video.playsInline = true;
    await this.video.play();

    if (!this.landmarker) {
      const fileset = await FilesetResolver.forVisionTasks(WASM);
      const opts = (delegate) => ({
        baseOptions: { modelAssetPath: MODEL, delegate },
        runningMode: 'VIDEO',
        numPoses: 1,
        minPoseDetectionConfidence: 0.5,
        minPosePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
      try {
        this.landmarker = await PoseLandmarker.createFromOptions(fileset, opts('GPU'));
        this.delegate = 'GPU';
      } catch (err) {
        console.warn('[batuta] GPU no disponible, uso CPU', err);
        this.landmarker = await PoseLandmarker.createFromOptions(fileset, opts('CPU'));
        this.delegate = 'CPU';
      }
      // Manos: para seguir la punta del dedo. Si falla, el juego sigue con la pose.
      try {
        this.handLandmarker = await HandLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: HAND_MODEL, delegate: this.delegate },
          runningMode: 'VIDEO',
          numHands: 2,
          minHandDetectionConfidence: 0.5,
          minHandPresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });
      } catch (err) {
        console.warn('[batuta] sin detector de manos, uso solo la pose', err);
        this.handLandmarker = null;
      }
    }
    this.running = true;
    this._fpsStart = this._camStart = performance.now();
    this._frames = this._camFrames = 0;
    if ('requestVideoFrameCallback' in this.video) this.video.requestVideoFrameCallback(this._onVideoFrame);
    requestAnimationFrame(this._loop);
  }

  _onVideoFrame(now) {
    if (!this.running) return;
    this._camFrames += 1;
    if (now - this._camStart >= 1000) {
      this.camFps = (this._camFrames * 1000) / (now - this._camStart);
      this._camFrames = 0;
      this._camStart = now;
    }
    this.video.requestVideoFrameCallback(this._onVideoFrame);
  }

  _loop() {
    if (!this.running) return;
    const v = this.video;
    if (v.readyState >= 2 && v.currentTime !== this._lastVideoTime) {
      this._lastVideoTime = v.currentTime;
      const now = performance.now();
      this._frames += 1;
      if (now - this._fpsStart >= 1000) {
        this.detectFps = (this._frames * 1000) / (now - this._fpsStart);
        if (!('requestVideoFrameCallback' in v)) this.camFps = this.detectFps;
        this._frames = 0;
        this._fpsStart = now;
      }
      try {
        const res = this.landmarker.detectForVideo(v, now);
        this.landmarks = res.landmarks && res.landmarks[0] ? res.landmarks[0] : null;
      } catch (err) {
        console.warn('[batuta] fallo de detección', err);
        this.landmarks = null;
      }
      this.hands = [];
      if (this.handLandmarker && this.landmarks) {
        try {
          const hr = this.handLandmarker.detectForVideo(v, now);
          this.hands = hr.landmarks || [];
        } catch (err) {
          console.warn('[batuta] fallo del detector de manos', err);
        }
      }
      if (this.onResult) this.onResult(this.landmarks, this.hands, now);
    }
    requestAnimationFrame(this._loop);
  }

  stop() {
    this.running = false;
    if (this.stream) this.stream.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.landmarks = null;
    this.hands = [];
  }
}

// Dibuja el video en espejo, el esqueleto de brazos y hombros y el dedo que dirige.
// point = punto de la batuta en coordenadas de la imagen; hand = mano detectada (21 puntos) o null.
const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24]];
const FINGER = [0, 5, 6, 7, 8];

export function drawPreview(canvas, video, lm, point, hand) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  ctx.translate(w, 0);
  ctx.scale(-1, 1);
  // en blanco y negro, como el resto del juego
  ctx.filter = 'grayscale(1) contrast(1.05)';
  if (video.readyState >= 2) ctx.drawImage(video, 0, 0, w, h);
  ctx.filter = 'none';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (lm) {
    ctx.lineWidth = Math.max(2, w / 120);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    for (const [a, b] of BONES) {
      const p = lm[a];
      const q = lm[b];
      if ((p.visibility ?? 1) < 0.3 || (q.visibility ?? 1) < 0.3) continue;
      ctx.beginPath();
      ctx.moveTo(p.x * w, p.y * h);
      ctx.lineTo(q.x * w, q.y * h);
      ctx.stroke();
    }
  }
  if (hand) {
    const lw = Math.max(3, w / 90);
    ctx.beginPath();
    FINGER.forEach((i, k) => (k ? ctx.lineTo(hand[i].x * w, hand[i].y * h) : ctx.moveTo(hand[i].x * w, hand[i].y * h)));
    ctx.lineWidth = lw + 3;
    ctx.strokeStyle = '#fff';
    ctx.stroke();
    ctx.lineWidth = lw;
    ctx.strokeStyle = '#000';
    ctx.stroke();
  }
  if (point) {
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(point.x * w, point.y * h, Math.max(5, w / 45), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}
