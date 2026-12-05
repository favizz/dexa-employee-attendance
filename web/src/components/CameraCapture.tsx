import { ChangeEvent, useCallback, useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, Upload } from 'lucide-react';
import { Button } from './ui';

import { shrinkImage } from '../image';
import { LIMITS } from '../limits';

const MAX_PICK_BYTES = 25 * 1024 * 1024; // a raw phone photo; it is resized below LIMITS.photoBytes before upload

// Takes a selfie with the webcam (like Talenta's live attendance). If the camera is blocked or missing,
// the employee can upload a photo instead. Returns a JPEG/PNG/WebP file through onChange.
export function CameraCapture({ onChange }: { onChange: (file: File | null) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const stop = useCallback(() => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; setReady(false); }, []);

  const start = useCallback(async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) { setCameraError('This browser cannot use the camera. Upload a photo instead.'); return; }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 720 } }, audio: false });
      stream.current = s;
      if (video.current) { video.current.srcObject = s; await video.current.play().catch(() => {}); }
      setReady(true);
    } catch {
      setCameraError('Camera access was blocked or no camera was found. Allow camera access, or upload a photo instead.');
    }
  }, []);

  useEffect(() => { start(); return stop; }, [start, stop]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const capture = () => {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = v.videoWidth; canvas.height = v.videoHeight;
    const ctx = canvas.getContext('2d')!;
    ctx.translate(canvas.width, 0); ctx.scale(-1, 1); // save the mirrored view the employee saw
    ctx.drawImage(v, 0, 0);
    canvas.toBlob(async (b) => {
      if (!b) return;
      const file = await shrinkImage(b);
      setPreview(URL.createObjectURL(file)); onChange(file); stop();
    }, 'image/jpeg', 0.9);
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
      setFileError(null); stop(); setPreview(URL.createObjectURL(small)); onChange(small);
    } catch { setFileError('This image could not be read. Try another photo.'); }
  };

  const retake = () => { setPreview(null); onChange(null); start(); };

  return (
    <div className="camera">
      <div className="camera-frame">
        {preview ? <img src={preview} alt="Your attendance photo" /> : (
          <>
            <video ref={video} playsInline muted className={ready ? '' : 'hidden'} />
            {!ready && <div className="camera-placeholder"><Camera size={36} /><span>{cameraError ?? 'Starting camera...'}</span></div>}
          </>
        )}
      </div>
      <div className="camera-actions">
        {preview
          ? <Button variant="secondary" type="button" onClick={retake}><RefreshCw size={16} /> Retake</Button>
          : <Button type="button" onClick={capture} disabled={!ready}><Camera size={16} /> Take photo</Button>}
        <label className="btn btn-ghost">
          <Upload size={16} /> Upload photo
          <input type="file" accept="image/jpeg,image/png,image/webp" capture="user" onChange={pick} hidden />
        </label>
      </div>
      {fileError && <p className="field-error">{fileError}</p>}
    </div>
  );
}
