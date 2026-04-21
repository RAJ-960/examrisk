import { useEffect, useRef, useState } from "react";

export function WebcamFeed({
  overlay = true,
  annotatedImage = null,
  onFrameCapture = undefined,
  readyForNextFrame = false
}: {
  overlay?: boolean;
  annotatedImage?: string | null;
  onFrameCapture?: (base64: string) => void;
  readyForNextFrame?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    let stream: MediaStream | null = null;

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: true });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          setActive(true);
        }
      } catch (err) {
        // Fallback if microphone is denied or absent
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: false });
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            setActive(true);
          }
        } catch (fallbackErr) {
          setError("Camera access denied or unavailable");
        }
      }
    })();

    return () => {
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // Frame Capture logic (Ping-Pong controlled & fail-safe)
  useEffect(() => {
    if (!active || !videoRef.current || !canvasRef.current || !onFrameCapture) return;

    const interval = setInterval(() => {
      // Continuously poll. If ping-pong is locked or video isn't loaded, skip this tick.
      if (!readyForNextFrame) return;
      if (videoRef.current?.readyState !== videoRef.current?.HAVE_ENOUGH_DATA) return;

      const ctx = canvasRef.current?.getContext("2d");
      if (ctx && canvasRef.current && videoRef.current) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        ctx.drawImage(videoRef.current, 0, 0, canvasRef.current.width, canvasRef.current.height);

        // This MUST be called to flip the readyForNextFrame hook inside Dashboard
        const dataUrl = canvasRef.current.toDataURL("image/jpeg", 0.85);
        onFrameCapture(dataUrl);
      }
    }, 100); // 10 times a second poll (maximum possible 10 FPS cap to protect the Python Backend)

    return () => clearInterval(interval);
  }, [readyForNextFrame, onFrameCapture, active]);

  return (
    <div className="relative w-full aspect-video bg-black/60 rounded-md overflow-hidden border border-border flex items-center justify-center scanline">

      {/* Raw Camera (Keep it visible to force browser to process it, but layer it behind the annotated image) */}
      <video ref={videoRef} autoPlay playsInline muted className="absolute inset-0 w-full h-full object-cover z-0" />
      <canvas ref={canvasRef} className="hidden" />

      {/* Annotated AI Output (Rendered on top) */}
      {annotatedImage && (
        <img src={`data:image/jpeg;base64,${annotatedImage}`} className="absolute inset-0 w-full h-full object-cover z-10 bg-black/90" />
      )}

      {!active && !error && (
        <div className="absolute inset-0 flex items-center justify-center text-xs font-mono text-muted-foreground tracking-[0.2em] uppercase z-20">
          Initializing Camera…
        </div>
      )}
      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center px-4 z-20">
          <div className="text-[var(--neon-red)] font-display text-sm tracking-widest">CAMERA OFFLINE</div>
          <div className="text-xs text-muted-foreground font-mono max-w-xs">{error}</div>
        </div>
      )}

      {overlay && active && (
        <>
          {/* Corner brackets */}
          <div className="absolute top-3 left-3 w-8 h-8 border-l-2 border-t-2 border-[var(--cyan)]" />
          <div className="absolute top-3 right-3 w-8 h-8 border-r-2 border-t-2 border-[var(--cyan)]" />
          <div className="absolute bottom-3 left-3 w-8 h-8 border-l-2 border-b-2 border-[var(--cyan)]" />
          <div className="absolute bottom-3 right-3 w-8 h-8 border-r-2 border-b-2 border-[var(--cyan)]" />

          {/* Scan line */}
          <div className="absolute inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[var(--cyan)] to-transparent scan-line opacity-70" />

          {/* HUD */}
          <div className="absolute top-3 left-1/2 -translate-x-1/2 flex items-center gap-2 px-3 py-1 bg-black/70 border border-[var(--cyan)]/40 rounded-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--neon-red)] flicker" />
            <span className="text-[10px] font-mono tracking-[0.3em] text-[var(--cyan)]">REC • LIVE API</span>
          </div>

          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2 text-[9px] font-mono text-[var(--cyan)]/80">
            <span className="px-2 py-0.5 bg-black/60 rounded-sm">FPS 30</span>
            <span className="px-2 py-0.5 bg-black/60 rounded-sm">640×480</span>
            <span className="px-2 py-0.5 bg-black/60 rounded-sm">WEBSOCKET AI ACTIVE</span>
          </div>
        </>
      )}
    </div>
  );
}
