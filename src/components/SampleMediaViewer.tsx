import { useEffect, useState } from 'react';
import { AudioLines, Image as ImageIcon, Loader2 } from 'lucide-react';
import {
  fetchSampleBlobObjectUrl,
  type SampleMediaKind,
} from '../firebase/chronicleService';

interface SampleMediaViewerProps {
  mediaUrl: string;
  mediaKind: SampleMediaKind;
  title: string;
  compactAudio?: boolean;
}

export function SampleMediaViewer({
  mediaUrl,
  mediaKind,
  title,
  compactAudio = false,
}: SampleMediaViewerProps) {
  const isFirestoreBlob = mediaUrl.startsWith('firestore://');
  const [resolvedUrl, setResolvedUrl] = useState<string>(() =>
    isFirestoreBlob ? '' : mediaUrl
  );
  const [loading, setLoading] = useState<boolean>(isFirestoreBlob);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let createdObjectUrl = '';

    if (!mediaUrl) {
      setResolvedUrl('');
      setLoading(false);
      return;
    }

    if (!mediaUrl.startsWith('firestore://')) {
      setResolvedUrl(mediaUrl);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    fetchSampleBlobObjectUrl(mediaUrl)
      .then((objUrl) => {
        if (!active) {
          URL.revokeObjectURL(objUrl);
          return;
        }
        createdObjectUrl = objUrl;
        setResolvedUrl(objUrl);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Gagal memuat media sample.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
      }
    };
  }, [mediaUrl]);

  if (!mediaUrl) return null;

  if (loading) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-[#BFC8C1]/12 bg-[#080B09] px-3 py-2 text-[11px] font-mono text-[#7E8982]">
        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6EE7B7]" />
        <span>Memuat media sample...</span>
      </div>
    );
  }

  if (error) {
    return (
      <p className="rounded-lg border border-rose-400/30 bg-rose-950/25 px-3 py-2 text-[11px] text-rose-200">
        {error}
      </p>
    );
  }

  if (!resolvedUrl) return null;

  if (mediaKind === 'audio') {
    if (compactAudio) {
      return (
        <div className="flex items-center gap-2 rounded-lg border border-[#BFC8C1]/12 bg-[#080B09] p-2">
          <AudioLines className="h-4 w-4 text-[#6EE7B7] shrink-0" />
          <audio controls preload="metadata" src={resolvedUrl} className="w-full h-8" />
        </div>
      );
    }
    return <audio controls preload="metadata" src={resolvedUrl} className="w-full h-9" />;
  }

  if (mediaKind === 'image') {
    return (
      <a
        href={resolvedUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="block overflow-hidden rounded-lg border border-[#BFC8C1]/15"
      >
        <img
          src={resolvedUrl}
          alt={title}
          referrerPolicy="no-referrer"
          className="h-36 w-full object-cover"
        />
        {compactAudio && (
          <span className="flex items-center gap-1 bg-[#080B09] px-2.5 py-1 text-[10px] font-mono text-[#BFC8C1]">
            <ImageIcon className="h-3 w-3 text-[#6EE7B7]" />
            <span>Lihat Penuh</span>
          </span>
        )}
      </a>
    );
  }

  if (mediaKind === 'video') {
    return (
      <video
        controls
        preload="metadata"
        src={resolvedUrl}
        className="max-h-44 w-full rounded-lg bg-black"
      />
    );
  }

  return null;
}
