import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { API_BASE, tokenStore } from '../api';

// Attendance photos are private, so an <img src> cannot load them directly: fetch with the token, then show a blob URL.
export function AuthImage({ src, alt, className, onClick }: { src: string; alt: string; className?: string; onClick?: () => void }) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let revoked = false; let objectUrl: string | null = null;
    setUrl(null); setFailed(false);
    fetch(`${API_BASE}${src}`, { headers: { Authorization: `Bearer ${tokenStore.get() ?? ''}` } })
      .then((r) => (r.ok ? r.blob() : Promise.reject()))
      .then((b) => { if (!revoked) { objectUrl = URL.createObjectURL(b); setUrl(objectUrl); } })
      .catch(() => !revoked && setFailed(true));
    return () => { revoked = true; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [src]);
  if (failed) return <span className={`photo-missing ${className ?? ''}`} title="Photo unavailable"><ImageOff size={16} /></span>;
  if (!url) return <span className={`skeleton ${className ?? ''}`} />;
  return onClick
    ? <button type="button" className="photo-btn" onClick={onClick} aria-label={`View ${alt}`}><img src={url} alt={alt} className={className} /></button>
    : <img src={url} alt={alt} className={className} />;
}
