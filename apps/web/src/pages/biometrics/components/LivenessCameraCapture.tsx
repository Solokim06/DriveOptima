import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Video,
  VideoOff,
  XCircle,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

type CameraStatus =
  | "idle"
  | "requesting"
  | "ready"
  | "capturing"
  | "captured"
  | "denied"
  | "unavailable"
  | "error";

interface CameraDevice {
  deviceId: string;
  label: string;
}

export interface LivenessCameraCaptureProps {
  sessionId: string;
  disabled?: boolean;
  onCaptureComplete: (captureToken: string) => void | Promise<void>;
}

const MAX_CAPTURE_BYTES = 8 * 1024 * 1024;
const CAPTURE_TYPE = "image/jpeg";
const CAPTURE_QUALITY = 0.88;

function getCameraErrorMessage(error: unknown): {
  status: CameraStatus;
  message: string;
} {
  if (error instanceof DOMException) {
    switch (error.name) {
      case "NotAllowedError":
      case "PermissionDeniedError":
        return {
          status: "denied",
          message:
            "Camera access was denied. Allow camera permission in your browser settings and try again.",
        };

      case "NotFoundError":
      case "DevicesNotFoundError":
        return {
          status: "unavailable",
          message: "No compatible camera was found on this device.",
        };

      case "NotReadableError":
      case "TrackStartError":
        return {
          status: "error",
          message:
            "The camera could not be started. It may already be in use by another application.",
        };

      case "OverconstrainedError":
        return {
          status: "error",
          message:
            "The selected camera does not support the requested capture settings.",
        };

      case "SecurityError":
        return {
          status: "error",
          message:
            "Camera access requires a secure context. Use HTTPS or localhost.",
        };

      default:
        break;
    }
  }

  return {
    status: "error",
    message:
      error instanceof Error
        ? error.message
        : "An unexpected camera error occurred.",
  };
}

function createCaptureToken(blob: Blob): string {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () => {
      reject(new Error("The captured image could not be prepared."));
    };

    reader.onload = () => {
      if (typeof reader.result !== "string") {
        reject(new Error("The captured image could not be encoded."));
        return;
      }

      resolve(reader.result);
    };

    reader.readAsDataURL(blob);
  }) as unknown as string;
}

export default function LivenessCameraCapture({
  sessionId,
  disabled = false,
  onCaptureComplete,
}: LivenessCameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mountedRef = useRef(true);
  const captureInProgressRef = useRef(false);

  const [status, setStatus] = useState<CameraStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [devices, setDevices] = useState<CameraDevice[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState("");
  const [capturePreview, setCapturePreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const stopCamera = useCallback(() => {
    const stream = streamRef.current;

    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const revokeCapturePreview = useCallback(() => {
    if (capturePreview) {
      URL.revokeObjectURL(capturePreview);
      setCapturePreview(null);
    }
  }, [capturePreview]);

  const enumerateCameras = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) {
      setDevices([]);
      return;
    }

    try {
      const allDevices = await navigator.mediaDevices.enumerateDevices();
      const cameras = allDevices
        .filter((device) => device.kind === "videoinput")
        .map((device, index) => ({
          deviceId: device.deviceId,
          label: device.label || `Camera ${index + 1}`,
        }));

      if (mountedRef.current) {
        setDevices(cameras);

        if (
          !selectedDeviceId &&
          cameras.length > 0
        ) {
          setSelectedDeviceId(cameras[0].deviceId);
        }
      }
    } catch {
      if (mountedRef.current) {
        setDevices([]);
      }
    }
  }, [selectedDeviceId]);

  const startCamera = useCallback(async () => {
    if (disabled || !sessionId) {
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus("unavailable");
      setError(
        "Camera access is not supported by this browser or environment.",
      );
      return;
    }

    stopCamera();
    revokeCapturePreview();

    setError(null);
    setStatus("requesting");

    try {
      const videoConstraints: MediaTrackConstraints = {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        facingMode: "user",
      };

      if (selectedDeviceId) {
        videoConstraints.deviceId = { exact: selectedDeviceId };
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: videoConstraints,
      });

      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;

      const video = videoRef.current;

      if (!video) {
        stopCamera();
        setStatus("error");
        setError("The camera preview could not be initialized.");
        return;
      }

      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;

      await video.play();

      if (!mountedRef.current) {
        stopCamera();
        return;
      }

      setStatus("ready");
      await enumerateCameras();
    } catch (cameraError) {
      if (!mountedRef.current) {
        return;
      }

      stopCamera();

      const result = getCameraErrorMessage(cameraError);
      setStatus(result.status);
      setError(result.message);
    }
  }, [
    disabled,
    sessionId,
    selectedDeviceId,
    stopCamera,
    revokeCapturePreview,
    enumerateCameras,
  ]);

  const captureFrame = useCallback(async () => {
    if (
      !videoRef.current ||
      !canvasRef.current ||
      !streamRef.current ||
      captureInProgressRef.current
    ) {
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (
      video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA ||
      video.videoWidth === 0 ||
      video.videoHeight === 0
    ) {
      setError("The camera is not ready. Wait for the preview and try again.");
      return;
    }

    captureInProgressRef.current = true;
    setStatus("capturing");
    setError(null);

    try {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      const context = canvas.getContext("2d", {
        alpha: false,
        willReadFrequently: false,
      });

      if (!context) {
        throw new Error("Unable to initialize image capture.");
      }

      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (result) => {
            if (!result) {
              reject(new Error("The camera image could not be captured."));
              return;
            }

            resolve(result);
          },
          CAPTURE_TYPE,
          CAPTURE_QUALITY,
        );
      });

      if (blob.size > MAX_CAPTURE_BYTES) {
        throw new Error(
          "The captured image exceeds the permitted upload size. Adjust camera resolution and try again.",
        );
      }

      const previewUrl = URL.createObjectURL(blob);

      if (!mountedRef.current) {
        URL.revokeObjectURL(previewUrl);
        return;
      }

      setCapturePreview(previewUrl);
      setStatus("captured");
      stopCamera();

      /*
       * This is a transport token for the verification flow, not
       * a liveness verdict. The backend must validate the challenge,
       * session, capture integrity and liveness policy.
       */
      const token = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();

        reader.onerror = () =>
          reject(new Error("The captured image could not be prepared."));

        reader.onload = () => {
          if (typeof reader.result !== "string") {
            reject(new Error("The captured image could not be encoded."));
            return;
          }

          resolve(reader.result);
        };

        reader.readAsDataURL(blob);
      });

      if (!mountedRef.current) {
        return;
      }

      setIsSubmitting(true);

      try {
        await onCaptureComplete(token);
      } finally {
        if (mountedRef.current) {
          setIsSubmitting(false);
        }
      }
    } catch (captureError) {
      if (mountedRef.current) {
        setStatus("error");
        setError(
          captureError instanceof Error
            ? captureError.message
            : "The capture could not be completed.",
        );
      }
    } finally {
      captureInProgressRef.current = false;
    }
  }, [onCaptureComplete, stopCamera]);

  const retryCapture = useCallback(() => {
    revokeCapturePreview();
    setError(null);
    setStatus("idle");
    void startCamera();
  }, [revokeCapturePreview, startCamera]);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      const stream = streamRef.current;

      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      if (capturePreview) {
        URL.revokeObjectURL(capturePreview);
      }
    };
  }, [capturePreview]);

  useEffect(() => {
    if (disabled) {
      stopCamera();
      setStatus("idle");
      return;
    }

    void enumerateCameras();
  }, [disabled, enumerateCameras, stopCamera]);

  const isCameraActive =
    status === "ready" ||
    status === "capturing";

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-blue-50 p-2 dark:bg-blue-950/40">
            <Camera className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          </div>

          <div>
            <h3 className="font-semibold text-slate-900 dark:text-white">
              Secure camera capture
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Verification session: {sessionId.slice(0, 12)}
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${
            isCameraActive
              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
              : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              isCameraActive ? "bg-emerald-500" : "bg-slate-400"
            }`}
          />
          {status === "requesting"
            ? "Requesting access"
            : status === "ready"
              ? "Camera active"
              : status === "capturing"
                ? "Capturing"
                : status === "captured"
                  ? "Captured"
                  : "Camera inactive"}
        </span>
      </div>

      <div className="space-y-4 p-5">
        <div className="relative aspect-video overflow-hidden rounded-xl bg-slate-950">
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className={`h-full w-full object-cover ${
              isCameraActive ? "block" : "hidden"
            }`}
            aria-label="Live camera preview"
          />

          {status === "captured" && capturePreview ? (
            <img
              src={capturePreview}
              alt="Captured verification image preview"
              className="h-full w-full object-contain"
            />
          ) : !isCameraActive ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
              {status === "requesting" ? (
                <Loader2 className="h-10 w-10 animate-spin text-blue-400" />
              ) : status === "denied" ? (
                <VideoOff className="h-10 w-10 text-slate-500" />
              ) : status === "captured" ? (
                <CheckCircle2 className="h-10 w-10 text-emerald-400" />
              ) : (
                <Video className="h-10 w-10 text-slate-500" />
              )}

              <p className="text-sm font-medium text-white">
                {status === "requesting"
                  ? "Waiting for camera permission..."
                  : status === "denied"
                    ? "Camera permission required"
                    : status === "unavailable"
                      ? "Camera unavailable"
                      : status === "captured"
                        ? "Image captured successfully"
                        : "Camera preview is inactive"}
              </p>

              <p className="max-w-sm text-xs leading-relaxed text-slate-400">
                {status === "captured"
                  ? "Review the captured frame before continuing."
                  : "Camera access is used only for this verification session. The application must follow its configured retention and processing policy."}
              </p>
            </div>
          ) : (
            <div className="pointer-events-none absolute inset-0 border border-white/10" />
          )}

          {isCameraActive && (
            <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between p-3">
              <span className="rounded-md bg-black/60 px-2 py-1 text-xs font-medium text-white">
                LIVE PREVIEW
              </span>
              <span className="rounded-md bg-black/60 px-2 py-1 text-xs text-white">
                Audio disabled
              </span>
            </div>
          )}
        </div>

        <canvas ref={canvasRef} className="hidden" />

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {!disabled && devices.length > 1 && status !== "captured" && (
          <div>
            <label
              htmlFor="biometric-camera-device"
              className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Camera device
            </label>

            <select
              id="biometric-camera-device"
              value={selectedDeviceId}
              onChange={(event) => {
                setSelectedDeviceId(event.target.value);
                stopCamera();
                setStatus("idle");
              }}
              disabled={isCameraActive || status === "requesting"}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {devices.map((device) => (
                <option key={device.deviceId} value={device.deviceId}>
                  {device.label}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex flex-col gap-3 sm:flex-row">
          {!isCameraActive && status !== "captured" && (
            <button
              type="button"
              onClick={() => void startCamera()}
              disabled={disabled || status === "requesting"}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
            >
              {status === "requesting" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Camera className="h-4 w-4" />
              )}
              {status === "denied" ? "Try camera again" : "Enable camera"}
            </button>
          )}

          {isCameraActive && (
            <>
              <button
                type="button"
                onClick={() => void captureFrame()}
                disabled={disabled || status === "capturing" || isSubmitting}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                {status === "capturing" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Camera className="h-4 w-4" />
                )}
                Capture frame
              </button>

              <button
                type="button"
                onClick={stopCamera}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-900"
              >
                <VideoOff className="h-4 w-4" />
                Stop camera
              </button>
            </>
          )}

          {status === "captured" && (
            <button
              type="button"
              onClick={retryCapture}
              disabled={disabled || isSubmitting}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-900"
            >
              <RefreshCw className="h-4 w-4" />
              Retake image
            </button>
          )}
        </div>

        {isSubmitting && (
          <div
            className="flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-700 dark:bg-blue-950/30 dark:text-blue-300"
            role="status"
          >
            <Loader2 className="h-4 w-4 animate-spin" />
            Submitting capture for server-side verification...
          </div>
        )}

        <div className="flex items-start gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
          <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            A captured image is not proof of identity or liveness. Active
            challenge validation, anti-spoofing checks, session binding, and
            verification decisions must be performed by the trusted
            verification service. Camera access requires HTTPS or localhost.
          </p>
        </div>
      </div>
    </section>
  );
}
