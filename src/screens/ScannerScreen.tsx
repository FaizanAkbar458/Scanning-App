import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  ArrowLeft,
  SwitchCamera,
  Flashlight,
  FlashlightOff,
  RotateCcw,
  Upload,
  CameraOff,
  ShieldAlert,
} from 'lucide-react';
import { decodeQRCodeFromVideoCanvas, getNativeBarcodeDetector } from '../utils/qrDecoder';

interface ScannerScreenProps {
  onBack: () => void;
  onDecoded: (rawText: string, source: 'camera') => void;
  onOpenUpload: () => void;
}

type CameraErrorKind = 'permission' | 'not_found' | 'in_use' | 'insecure' | 'unsupported' | 'unknown';

interface CameraErrorState {
  kind: CameraErrorKind;
  title: string;
  message: string;
}

interface TorchCapabilities extends MediaTrackCapabilities {
  torch?: boolean;
}

interface TorchConstraintSet extends MediaTrackConstraintSet {
  torch?: boolean;
}

export const ScannerScreen: React.FC<ScannerScreenProps> = ({
  onBack,
  onDecoded,
  onOpenUpload,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastScanRef = useRef<number>(0);
  const lastValueRef = useRef<{ value: string; time: number }>({ value: '', time: 0 });
  const mountedRef = useRef(true);
  const activeRef = useRef(false);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceIndex, setDeviceIndex] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const [isStarting, setIsStarting] = useState(true);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [cameraError, setCameraError] = useState<CameraErrorState | null>(null);
  const [torchNote, setTorchNote] = useState<string>('');

  const stopStream = useCallback(() => {
    activeRef.current = false;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setTorchOn(false);
    setTorchSupported(false);
    setIsReady(false);
  }, []);

  const mapCameraError = (err: unknown): CameraErrorState => {
    if (!window.isSecureContext && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
      return {
        kind: 'insecure',
        title: 'Secure Connection Required',
        message: 'Live camera access requires HTTPS or localhost. You can still upload QR images locally.',
      };
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return {
        kind: 'unsupported',
        title: 'Camera Unavailable',
        message: 'Your browser does not support live camera access. Please upload a QR code image instead.',
      };
    }
    const name = err instanceof DOMException ? err.name : '';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      return {
        kind: 'permission',
        title: 'Camera Permission Denied',
        message: 'Allow camera permission in your browser settings, then tap Restart Camera.',
      };
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      return {
        kind: 'not_found',
        title: 'No Camera Found',
        message: 'No webcam or smartphone camera was detected on this device. You can upload an image instead.',
      };
    }
    if (name === 'NotReadableError' || name === 'TrackStartError') {
      return {
        kind: 'in_use',
        title: 'Camera Already in Use',
        message: 'Another app or browser tab may be using the camera. Close it and tap Restart Camera.',
      };
    }
    return {
      kind: 'unknown',
      title: 'Unable to Start Camera',
      message: err instanceof Error && err.message ? err.message : 'Camera initialization failed. Please try again.',
    };
  };

  const startScanner = useCallback(
    async (overrideDeviceId?: string, overrideFacing?: 'environment' | 'user') => {
      stopStream();
      setIsStarting(true);
      setCameraError(null);
      setTorchNote('');

      if (
        !window.isSecureContext &&
        location.hostname !== 'localhost' &&
        location.hostname !== '127.0.0.1'
      ) {
        setIsStarting(false);
        setCameraError(mapCameraError(new Error('insecure')));
        return;
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setIsStarting(false);
        setCameraError(mapCameraError(new Error('unsupported')));
        return;
      }

      try {
        const videoConstraints: MediaTrackConstraints = overrideDeviceId
          ? {
              deviceId: { exact: overrideDeviceId },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            }
          : {
              facingMode: { ideal: overrideFacing ?? facingMode },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            };

        const stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: false,
        });

        if (!mountedRef.current) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;

        const videoEl = videoRef.current;
        if (!videoEl) return;
        videoEl.srcObject = stream;
        await videoEl.play();

        // Check torch capability
        const track = stream.getVideoTracks()[0];
        if (track && typeof track.getCapabilities === 'function') {
          try {
            const caps = track.getCapabilities() as TorchCapabilities;
            setTorchSupported(Boolean(caps.torch));
          } catch {
            setTorchSupported(false);
          }
        }

        // Enumerate devices after permission granted
        try {
          const all = await navigator.mediaDevices.enumerateDevices();
          const videoInputs = all.filter((d) => d.kind === 'videoinput');
          setDevices(videoInputs);
        } catch {
          // Ignore enumeration failure
        }

        activeRef.current = true;
        setIsReady(true);
        setIsStarting(false);

        const nativeDetector = getNativeBarcodeDetector();

        const scanLoop = async (ts: number) => {
          if (!mountedRef.current || !activeRef.current) return;
          const v = videoRef.current;
          const c = canvasRef.current;

          if (v && c && v.readyState >= 2 && ts - lastScanRef.current > 140) {
            lastScanRef.current = ts;
            let detectedText: string | null = null;

            if (nativeDetector) {
              try {
                const hits = await nativeDetector.detect(v);
                if (hits[0]?.rawValue) {
                  detectedText = hits[0].rawValue.trim();
                }
              } catch {
                // Fall back to jsQR below
              }
            }

            if (!detectedText && v.videoWidth > 0 && v.videoHeight > 0) {
              const targetW = Math.min(720, v.videoWidth);
              const scale = targetW / v.videoWidth;
              c.width = targetW;
              c.height = Math.max(1, Math.round(v.videoHeight * scale));
              const ctx = c.getContext('2d', { willReadFrequently: true });
              if (ctx) {
                ctx.drawImage(v, 0, 0, c.width, c.height);
                detectedText = decodeQRCodeFromVideoCanvas(c);
              }
            }

            if (detectedText && mountedRef.current && activeRef.current) {
              const now = Date.now();
              const isDuplicate =
                lastValueRef.current.value === detectedText && now - lastValueRef.current.time < 2200;
              if (!isDuplicate) {
                lastValueRef.current = { value: detectedText, time: now };
                stopStream();
                onDecoded(detectedText, 'camera');
                return;
              }
            }
          }

          rafRef.current = requestAnimationFrame((nextTs) => {
            void scanLoop(nextTs);
          });
        };

        rafRef.current = requestAnimationFrame((ts) => {
          void scanLoop(ts);
        });
      } catch (err) {
        if (!mountedRef.current) return;
        setIsStarting(false);
        setCameraError(mapCameraError(err));
      }
    },
    [facingMode, onDecoded, stopStream],
  );

  useEffect(() => {
    mountedRef.current = true;
    void startScanner();
    return () => {
      mountedRef.current = false;
      stopStream();
    };
    // Run once on mount; manual switches invoke startScanner directly
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSwitchCamera = () => {
    if (devices.length > 1) {
      const nextIdx = (deviceIndex + 1) % devices.length;
      setDeviceIndex(nextIdx);
      void startScanner(devices[nextIdx].deviceId);
    } else {
      const nextFacing = facingMode === 'environment' ? 'user' : 'environment';
      setFacingMode(nextFacing);
      void startScanner(undefined, nextFacing);
    }
  };

  const handleToggleTorch = async () => {
    if (!streamRef.current || !torchSupported) {
      setTorchNote('Flashlight control is not supported by this camera or browser.');
      return;
    }
    const track = streamRef.current.getVideoTracks()[0];
    if (!track) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({
        advanced: [{ torch: next } as TorchConstraintSet],
      });
      setTorchOn(next);
      setTorchNote('');
    } catch {
      setTorchSupported(false);
      setTorchNote('Your device blocked flashlight control for this camera.');
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-[#080E1D] text-white relative">
      {/* Top Overlay Bar */}
      <header className="shrink-0 h-14 px-3 flex items-center justify-between z-20 bg-[#080E1D]/90 backdrop-blur-md">
        <button
          type="button"
          onClick={() => {
            stopStream();
            onBack();
          }}
          aria-label="Close scanner"
          className="w-10 h-10 rounded-xl flex items-center justify-center text-white hover:bg-white/10 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-[16px] font-bold tracking-tight">QR Scanner</h1>
        <button
          type="button"
          onClick={() => void handleToggleTorch()}
          aria-label={torchOn ? 'Turn flashlight off' : 'Turn flashlight on'}
          title={torchSupported ? 'Toggle flashlight' : 'Flashlight unavailable'}
          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
            torchOn
              ? 'bg-amber-400 text-slate-950'
              : torchSupported
                ? 'text-white hover:bg-white/10'
                : 'text-white/40 hover:bg-white/10'
          }`}
        >
          {torchOn ? <FlashlightOff className="w-5 h-5" /> : <Flashlight className="w-5 h-5" />}
        </button>
      </header>

      {/* Camera Stage */}
      <div className="flex-1 min-h-0 relative flex items-center justify-center overflow-hidden bg-[#04070F]">
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className={`w-full h-full object-cover transition-opacity duration-300 ${
            isReady ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

        {/* Viewfinder Overlay when active */}
        {isReady && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <div className="relative w-[224px] h-[224px]">
              {/* Corner brackets */}
              <span className="absolute top-0 left-0 w-10 h-10 border-t-[4px] border-l-[4px] border-[#3985FF] rounded-tl-2xl" />
              <span className="absolute top-0 right-0 w-10 h-10 border-t-[4px] border-r-[4px] border-[#3985FF] rounded-tr-2xl" />
              <span className="absolute bottom-0 left-0 w-10 h-10 border-b-[4px] border-l-[4px] border-[#3985FF] rounded-bl-2xl" />
              <span className="absolute bottom-0 right-0 w-10 h-10 border-b-[4px] border-r-[4px] border-[#3985FF] rounded-br-2xl" />

              {/* Scanning Laser Line */}
              <div className="absolute left-3 right-3 top-2.5 h-[3px] rounded-full bg-gradient-to-r from-transparent via-[#3985FF] to-transparent shadow-[0_0_16px_rgba(57,133,255,0.95)] animate-scan-beam" />
            </div>
            <p className="mt-7 px-4 py-1.5 rounded-full bg-slate-950/65 text-[13px] font-medium text-white/95 backdrop-blur-sm">
              Point your camera at a QR code
            </p>
            {torchNote && (
              <p className="mt-2 px-4 text-center text-[11.5px] text-amber-300 max-w-[260px]">
                {torchNote}
              </p>
            )}
          </div>
        )}

        {/* Loading state */}
        {isStarting && !cameraError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[#080E1D]">
            <div className="w-12 h-12 rounded-full border-[3px] border-[#3985FF]/30 border-t-[#3985FF] animate-spin mb-4" />
            <p className="text-sm font-semibold text-white">Starting camera…</p>
            <p className="text-xs text-slate-400 mt-1 max-w-[240px]">
              Accept the browser camera prompt when asked to scan live QR codes.
            </p>
          </div>
        )}

        {/* Friendly Error State */}
        {cameraError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[#080E1D]">
            <div className="w-14 h-14 rounded-2xl bg-[#F04452]/15 text-[#FF7A85] flex items-center justify-center mb-4">
              {cameraError.kind === 'insecure' ? (
                <ShieldAlert className="w-7 h-7" />
              ) : (
                <CameraOff className="w-7 h-7" />
              )}
            </div>
            <h2 className="text-lg font-bold text-white">{cameraError.title}</h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-300 max-w-[270px]">
              {cameraError.message}
            </p>
            <div className="mt-6 w-full max-w-[260px] space-y-2.5">
              <button
                type="button"
                onClick={() => void startScanner()}
                className="w-full min-h-[46px] rounded-xl bg-[#1769FF] hover:bg-[#0F4EC9] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Restart Camera</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  stopStream();
                  onOpenUpload();
                }}
                className="w-full min-h-[46px] rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <Upload className="w-4 h-4" />
                <span>Upload Image Instead</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Camera Controls */}
      <div className="shrink-0 px-6 py-4 bg-[#080E1D] flex items-center justify-around">
        <button
          type="button"
          onClick={handleSwitchCamera}
          className="flex flex-col items-center gap-1 text-white/90 hover:text-white min-w-[64px] min-h-[56px] justify-center rounded-xl hover:bg-white/5 transition-colors"
        >
          <SwitchCamera className="w-6 h-6" />
          <span className="text-[11px] font-medium">Switch</span>
        </button>

        <button
          type="button"
          onClick={() => void startScanner()}
          aria-label="Restart camera scan"
          className="w-16 h-16 rounded-full border-4 border-white/85 flex items-center justify-center active:scale-95 transition-transform"
        >
          <span className="w-12 h-12 rounded-full bg-gradient-to-br from-[#3985FF] to-[#1769FF]" />
        </button>

        <button
          type="button"
          onClick={() => {
            stopStream();
            onOpenUpload();
          }}
          className="flex flex-col items-center gap-1 text-white/90 hover:text-white min-w-[64px] min-h-[56px] justify-center rounded-xl hover:bg-white/5 transition-colors"
        >
          <Upload className="w-6 h-6" />
          <span className="text-[11px] font-medium">Gallery</span>
        </button>
      </div>
    </div>
  );
};
