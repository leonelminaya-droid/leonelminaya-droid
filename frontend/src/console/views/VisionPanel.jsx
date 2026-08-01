import { useRef, useState, useEffect } from "react";
import { toast } from "sonner";
import { Camera, Upload, X, Loader2, Aperture } from "lucide-react";
import api from "../api";
import { Btn } from "./ui";
import { Modal } from "./Inventario";

export default function VisionPanel({ onClose, onResult }) {
  const [image, setImage] = useState(null); // dataURL
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [camOn, setCamOn] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileRef = useRef(null);

  useEffect(() => {
    startCam();
    return () => stopCam();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startCam = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      streamRef.current = stream;
      setCamOn(true);
      setTimeout(() => { if (videoRef.current) videoRef.current.srcObject = stream; }, 50);
    } catch {
      toast.error("No se pudo acceder a la cámara");
    }
  };
  const stopCam = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCamOn(false);
  };
  const capture = () => {
    const v = videoRef.current;
    if (!v) return;
    const c = document.createElement("canvas");
    c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext("2d").drawImage(v, 0, 0);
    setImage(c.toDataURL("image/jpeg", 0.85));
    stopCam();
  };
  const onFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onloadend = () => setImage(reader.result);
    reader.readAsDataURL(f);
  };

  const analyze = async () => {
    if (!image) return toast.error("Captura o sube una imagen");
    setLoading(true);
    try {
      const { data } = await api.post("/parrake/vision", { image_base64: image, prompt });
      onResult(prompt || "¿Qué ves en esta imagen?", data.reply);
      onClose();
    } catch {
      toast.error("No se pudo analizar la imagen");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal onClose={() => { stopCam(); onClose(); }} title="PARRAKE ve">
      <div className="space-y-4" data-testid="vision-panel">
        <div className="aspect-video rounded-xl border border-border bg-background overflow-hidden flex items-center justify-center">
          {camOn ? (
            <video ref={videoRef} autoPlay playsInline className="h-full w-full object-cover" />
          ) : image ? (
            <img src={image} alt="captura" className="h-full w-full object-cover" />
          ) : (
            <span className="font-mono text-xs text-muted-foreground">Sin imagen</span>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {camOn ? (
            <Btn testid="vision-capture" onClick={capture}><Aperture size={14} /> Capturar</Btn>
          ) : (
            <Btn variant="outline" testid="vision-camera" onClick={startCam}><Camera size={14} /> Cámara</Btn>
          )}
          <Btn variant="outline" testid="vision-upload-btn" onClick={() => fileRef.current?.click()}><Upload size={14} /> Subir</Btn>
          <input ref={fileRef} type="file" accept="image/*" onChange={onFile} className="hidden" data-testid="vision-file" />
          {image && <Btn variant="ghost" onClick={() => setImage(null)}><X size={14} /> Quitar</Btn>}
        </div>

        <input
          data-testid="vision-prompt"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="¿Qué quieres saber de la imagen?"
          className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
        />

        <div className="flex justify-end gap-3">
          <Btn variant="ghost" onClick={() => { stopCam(); onClose(); }}>Cancelar</Btn>
          <Btn testid="vision-analyze" onClick={analyze} disabled={loading || !image}>
            {loading ? <Loader2 size={14} className="animate-spin" /> : "Analizar"}
          </Btn>
        </div>
      </div>
    </Modal>
  );
}
