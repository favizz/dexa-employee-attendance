import { ChangeEvent, useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Check, ImageUp, RefreshCw, SwitchCamera, X } from 'lucide-react';
import { shrinkImage } from '../image';
import { LIMITS } from '../limits';
import { PermissionHelp } from './PermissionHelp';
import { Button } from './ui';

const MAX_PICK_BYTES = 25 * 1024 * 1024; // a raw phone photo; it is resized below LIMITS.photoBytes before upload
const PORTRAIT = 3 / 4; // every attendance photo is a 3:4 portrait, like a phone selfie

/** Phones and small tablets get the full-screen camera; desktops keep it inline in the dialog. */
export const usePhoneCamera = () => {
  const query = '(max-width: 860px), (pointer: coarse) and (max-width: 1024px)';
  const [phone, setPhone] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const on = () => setPhone(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return phone;
};

/** Grabs the current frame, cropped to a centred 3:4 portrait and mirrored like the preview. */
function grabPortrait(v: HTMLVideoElement): Promise<Blob | null> {
  const vw = v.videoWidth, vh = v.videoHeight;
  const cropW = vw / vh > PORTRAIT ? Math.round(vh * PORTRAIT) : vw;
  const cropH = vw / vh > PORTRAIT ? vh : Math.round(vw / PORTRAIT);
  const canvas = document.createElement('canvas');
  canvas.width = cropW; canvas.height = cropH;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(cropW, 0); ctx.scale(-1, 1); // save what the person saw in the mirrored preview
  ctx.drawImage(v, (vw - cropW) / 2, (vh - cropH) / 2, cropW, cropH, 0, 0, cropW, cropH);
  return new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.9));
}

// Takes a selfie with the camera (like Talenta's live attendance). If the camera is blocked or missing,
// the employee can upload a photo instead. Returns a resized JPEG through onChange.
export function CameraCapture({ onChange }: { onChange: (file: File | null) => void }) {
  const phone = usePhoneCamera();
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [facing, setFacing] = useState<'user' | 'environment'>('user');
  const [cameras, setCameras] = useState(0);
  const [ready, setReady] = useState(false);
  const [cameraError, setCameraError] = useState<'blocked' | 'unsupported' | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [shot, setShot] = useState<File | null>(null); // taken but not yet accepted (phone)
  const [photo, setPhoto] = useState<File | null>(null); // accepted
  const [fullscreen, setFullscreen] = useState(phone);
  const url = (f: File | null) => (f ? URL.createObjectURL(f) : null);
  const [shotUrl, setShotUrl] = useState<string | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  useEffect(() => { const u = url(shot); setShotUrl(u); return () => { if (u) URL.revokeObjectURL(u); }; }, [shot]);
  useEffect(() => { const u = url(photo); setPhotoUrl(u); return () => { if (u) URL.revokeObjectURL(u); }; }, [photo]);

  const stop = useCallback(() => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; setReady(false); }, []);
  const start = useCallback(async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) { setCameraError('unsupported'); return; }
    stop();
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
      stream.current = s;
      if (video.current) { video.current.srcObject = s; await video.current.play().catch(() => {}); }
      setReady(true);
      navigator.mediaDevices.enumerateDevices?.().then((d) => setCameras(d.filter((x) => x.kind === 'videoinput').length)).catch(() => {});
    } catch {
      setCameraError('blocked');
    }
  }, [facing, stop]);

  // The camera runs only while it is on screen: inline on desktop, full screen on a phone.
  useEffect(() => { if (!photo && !shot && (!phone || fullscreen)) start(); return stop; }, [start, stop, photo, shot, phone, fullscreen]);

  const accept = (f: File) => { setPhoto(f); setShot(null); onChange(f); setFullscreen(false); stop(); };

  const capture = async () => {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    const blob = await grabPortrait(v);
    if (!blob) return;
    const file = await shrinkImage(blob);
    if (phone) { setShot(file); stop(); } else accept(file); // on a phone, confirm before using it
  };

  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) { setFileError('Choose a JPEG, PNG or WebP image.'); return; }
    if (f.size > MAX_PICK_BYTES) { setFileError('That file is too large. Choose a photo under 25 MB.'); return; }
    try {
      const small = await shrinkImage(f);
      if (small.size > LIMITS.photoBytes) { setFileError('The photo must be 5 MB or smaller.'); return; }
      setFileError(null); accept(small);
    } catch { setFileError('This image could not be read. Try another photo.'); }
  };

  const retake = () => { setShot(null); setPhoto(null); onChange(null); setFullscreen(phone); };

  // Keyboard on desktop: Space or Enter takes the photo.
  useEffect(() => {
    if (phone || photo) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === ' ' || e.key === 'Enter') && ready && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLButtonElement)) { e.preventDefault(); capture(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  const uploadInput = <input type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} hidden />;
  const cameraProblem = cameraError && (
    <div className="camera-placeholder">
      <Camera size={30} />
      <b>{cameraError === 'unsupported' ? 'This browser cannot use the camera' : 'The camera is blocked or not found'}</b>
      <span>Upload a photo instead, or allow the camera:</span>
      {cameraError === 'blocked' && <PermissionHelp kind="camera" />}
    </div>
  );

  // ---------- phone: full-screen camera, controls in the thumb zone ----------
  if (phone && fullscreen) {
    return (
      <div className="camera-full" role="dialog" aria-modal="true" aria-label="Take your attendance photo">
        <div className="camera-full-top">
          <button type="button" className="cam-btn" onClick={() => { setFullscreen(false); stop(); }} aria-label="Close camera"><X size={22} /></button>
          <span>{shot ? 'Use this photo?' : 'Fit your face in the oval'}</span>
          <span style={{ width: 44 }} />
        </div>
        <div className="camera-full-view">
          {shotUrl ? <img src={shotUrl} alt="Your attendance photo" /> : (
            <>
              <video ref={video} playsInline muted className={ready ? '' : 'hidden'} style={facing === 'environment' ? { transform: 'none' } : undefined} />
              {ready && <div className="face-guide" aria-hidden />}
              {!ready && (cameraProblem ?? <div className="camera-placeholder"><Camera size={30} /><span>Starting camera…</span></div>)}
            </>
          )}
        </div>
        <div className="camera-full-bar">
          {shot ? (
            <>
              <button type="button" className="cam-pill" onClick={() => { setShot(null); }}><RefreshCw size={18} /> Retake</button>
              <button type="button" className="cam-pill cam-pill-primary" onClick={() => accept(shot)}><Check size={18} /> Use photo</button>
            </>
          ) : (
            <>
              <label className="cam-btn" aria-label="Upload a photo"><ImageUp size={22} />{uploadInput}</label>
              <button type="button" className="shutter" onClick={capture} disabled={!ready} aria-label="Take photo" />
              {cameras > 1
                ? <button type="button" className="cam-btn" onClick={() => setFacing(facing === 'user' ? 'environment' : 'user')} aria-label="Switch camera"><SwitchCamera size={22} /></button>
                : <span style={{ width: 44 }} />}
            </>
          )}
        </div>
        {fileError && <p className="camera-full-error">{fileError}</p>}
      </div>
    );
  }

  // ---------- desktop (and phone after accepting): inline ----------
  return (
    <div className="camera">
      <div className="camera-frame">
        {photoUrl ? <img src={photoUrl} alt="Your attendance photo" /> : phone ? (
          <button type="button" className="camera-open" onClick={() => setFullscreen(true)}><Camera size={28} /><span>Open camera</span></button>
        ) : (
          <>
            <video ref={video} playsInline muted className={ready ? '' : 'hidden'} />
            {ready && <div className="face-guide" aria-hidden />}
            {!ready && (cameraProblem ?? <div className="camera-placeholder"><Camera size={30} /><span>Starting camera…</span></div>)}
          </>
        )}
      </div>
      <div className="camera-actions">
        {photo
          ? <Button variant="secondary" type="button" onClick={retake}><RefreshCw size={16} /> Retake</Button>
          : !phone && <Button type="button" onClick={capture} disabled={!ready}><Camera size={16} /> Take photo <kbd className="kbd">Space</kbd></Button>}
        <label className="btn btn-ghost"><ImageUp size={16} /> Upload photo{uploadInput}</label>
      </div>
      {fileError && <p className="field-error">{fileError}</p>}
    </div>
  );
}
