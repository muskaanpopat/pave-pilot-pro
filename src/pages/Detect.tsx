// import { useState, useRef, useCallback, useEffect } from "react";
// import {
//   Upload, Scan, ZoomIn, ZoomOut, RotateCcw, Download,
//   AlertTriangle, CheckCircle, Camera, Cpu, ChevronRight, X, Info
// } from "lucide-react";
// import SeverityBadge, { Severity } from "@/components/SeverityBadge";

// // ── Types ──────────────────────────────────────────────────────────
// interface Detection {
//   id:         string;
//   severity:   Severity;
//   confidence: number;
//   x:          number;   // 0–1 normalised
//   y:          number;
//   w:          number;
//   h:          number;
//   label:      string;
// }

// type ScanStep = "idle" | "uploading" | "preprocessing" | "running" | "postprocessing" | "done";

// // ── Helpers ────────────────────────────────────────────────────────

// /** Seeded pseudo-random so the same image always gives the same result */
// function seededRand(seed: number) {
//   let s = seed;
//   return () => {
//     s = (s * 1664525 + 1013904223) & 0xffffffff;
//     return (s >>> 0) / 0xffffffff;
//   };
// }

// function generateDetections(imageSeed: number): Detection[] {
//   const rand  = seededRand(imageSeed);
//   const count = 2 + Math.floor(rand() * 5);           // 2–6 detections
//   const severities: Severity[] = ["severe", "moderate", "minor"];

//   return Array.from({ length: count }, (_, i) => {
//     const w = 0.06 + rand() * 0.14;
//     const h = 0.05 + rand() * 0.10;
//     return {
//       id:         `PTH-${String(i + 1).padStart(3, "0")}`,
//       severity:   severities[Math.floor(rand() * severities.length)],
//       confidence: 0.74 + rand() * 0.25,
//       x:          0.05 + rand() * (0.90 - w),
//       y:          0.30 + rand() * (0.65 - h),         // lower half of image (roads)
//       w,
//       h,
//       label:      ["Pothole", "Crack", "Surface Damage", "Pothole"][Math.floor(rand() * 4)],
//     };
//   });
// }

// const SEVERITY_COLOR: Record<Severity, string> = {
//   minor:    "#22c55e",
//   moderate: "#f97316",
//   severe:   "#ef4444",
// };

// const SCAN_STEPS: { step: ScanStep; label: string; ms: number }[] = [
//   { step: "uploading",      label: "Loading image…",           ms: 600  },
//   { step: "preprocessing",  label: "Pre-processing frame…",    ms: 800  },
//   { step: "running",        label: "Running YOLOv8 inference…", ms: 1400 },
//   { step: "postprocessing", label: "Applying NMS filter…",     ms: 700  },
//   { step: "done",           label: "Detection complete",        ms: 0    },
// ];

// // ── Component ──────────────────────────────────────────────────────
// export default function Detect() {
//   const [imageSrc,    setImageSrc]    = useState<string | null>(null);
//   const [detections,  setDetections]  = useState<Detection[]>([]);
//   const [scanStep,    setScanStep]    = useState<ScanStep>("idle");
//   const [scanLabel,   setScanLabel]   = useState("");
//   const [scanPct,     setScanPct]     = useState(0);
//   const [hovered,     setHovered]     = useState<string | null>(null);
//   const [showBoxes,   setShowBoxes]   = useState(true);
//   const [showLabels,  setShowLabels]  = useState(true);
//   const [dragOver,    setDragOver]    = useState(false);
//   const [zoom,        setZoom]        = useState(1);

//   const canvasRef   = useRef<HTMLCanvasElement>(null);
//   const imgRef      = useRef<HTMLImageElement | null>(null);
//   const fileInputRef = useRef<HTMLInputElement>(null);

//   // ── Draw detections on canvas ────────────────────────────────────
//   const draw = useCallback(() => {
//     const canvas = canvasRef.current;
//     if (!canvas || !imgRef.current) return;
//     const ctx = canvas.getContext("2d");
//     if (!ctx) return;

//     const img = imgRef.current;
//     canvas.width  = img.naturalWidth;
//     canvas.height = img.naturalHeight;

//     ctx.drawImage(img, 0, 0);

//     if (!showBoxes) return;

//     const cw = canvas.width;
//     const ch = canvas.height;

//     // Scan-line overlay
//     const grad = ctx.createLinearGradient(0, 0, 0, ch);
//     grad.addColorStop(0,   "rgba(0,212,212,0)");
//     grad.addColorStop(0.5, "rgba(0,212,212,0.05)");
//     grad.addColorStop(1,   "rgba(0,212,212,0)");
//     ctx.fillStyle = grad;
//     ctx.fillRect(0, 0, cw, ch);

//     for (const d of detections) {
//       const isHov = hovered === d.id;
//       const x  = d.x * cw;
//       const y  = d.y * ch;
//       const bw = d.w * cw;
//       const bh = d.h * ch;
//       const c  = SEVERITY_COLOR[d.severity];

//       // Corner brackets instead of full rect (cleaner)
//       ctx.strokeStyle = c;
//       ctx.lineWidth   = isHov ? 3 : 2;
//       ctx.shadowColor = c;
//       ctx.shadowBlur  = isHov ? 16 : 8;
//       const cs = Math.min(bw, bh) * 0.3;   // corner size

//       const corners = [
//         { ox: 0,  oy: 0,  dx: cs,  dy: 0,   dx2: 0,  dy2: cs  },  // TL
//         { ox: bw, oy: 0,  dx: -cs, dy: 0,   dx2: 0,  dy2: cs  },  // TR
//         { ox: 0,  oy: bh, dx: cs,  dy: 0,   dx2: 0,  dy2: -cs },  // BL
//         { ox: bw, oy: bh, dx: -cs, dy: 0,   dx2: 0,  dy2: -cs },  // BR
//       ];

//       for (const { ox, oy, dx, dy, dx2, dy2 } of corners) {
//         ctx.beginPath();
//         ctx.moveTo(x + ox + dx,  y + oy + dy);
//         ctx.lineTo(x + ox,       y + oy);
//         ctx.lineTo(x + ox + dx2, y + oy + dy2);
//         ctx.stroke();
//       }

//       // Dashed inner rectangle
//       ctx.setLineDash([4, 4]);
//       ctx.lineWidth = 1;
//       ctx.strokeStyle = c + "88";
//       ctx.shadowBlur  = 0;
//       ctx.strokeRect(x, y, bw, bh);
//       ctx.setLineDash([]);

//       // Fill overlay
//       ctx.fillStyle = c + "18";
//       ctx.fillRect(x, y, bw, bh);

//       // Label tag
//       if (showLabels) {
//         const tag     = `${d.label}  ${(d.confidence * 100).toFixed(0)}%`;
//         const fontSize = Math.max(11, Math.min(14, cw / 60));
//         ctx.font        = `bold ${fontSize}px 'Space Mono', monospace`;
//         const tw = ctx.measureText(tag).width;
//         const th = fontSize + 6;
//         const tx = x;
//         const ty = y > th + 4 ? y - th - 2 : y + bh + 2;

//         // Tag background
//         ctx.fillStyle = c;
//         ctx.fillRect(tx, ty, tw + 10, th);

//         // Tag text
//         ctx.fillStyle = "#000";
//         ctx.shadowBlur = 0;
//         ctx.fillText(tag, tx + 5, ty + th - 4);

//         // ID label (small, bottom-right of box)
//         ctx.font      = `${fontSize - 2}px 'Space Mono', monospace`;
//         ctx.fillStyle = c + "cc";
//         ctx.fillText(d.id, x + bw - ctx.measureText(d.id).width - 4, y + bh - 4);
//       }
//     }
//   }, [detections, hovered, showBoxes, showLabels]);

//   useEffect(() => { draw(); }, [draw]);

//   // ── Run simulated pipeline ────────────────────────────────────────
//   async function runPipeline(src: string, seed: number) {
//     let pct = 0;
//     for (const { step, label, ms } of SCAN_STEPS) {
//       setScanStep(step);
//       setScanLabel(label);
//       if (ms > 0) {
//         const start = Date.now();
//         await new Promise<void>(resolve => {
//           const tick = () => {
//             const elapsed = Date.now() - start;
//             pct = Math.min(pct + 1, Math.round((elapsed / ms) * 20) + pct);
//             setScanPct(Math.min(pct, 98));
//             if (elapsed < ms) requestAnimationFrame(tick);
//             else resolve();
//           };
//           requestAnimationFrame(tick);
//         });
//       }
//     }
//     setScanPct(100);
//     setDetections(generateDetections(seed));
//   }

//   // ── File handling ─────────────────────────────────────────────────
//   const loadFile = (file: File) => {
//     if (!file.type.startsWith("image/")) return;
//     const reader = new FileReader();
//     reader.onload = async (e) => {
//       const src  = e.target!.result as string;
//       const seed = src.length + file.size;           // deterministic seed
//       setImageSrc(src);
//       setDetections([]);
//       setScanPct(0);
//       setScanStep("uploading");

//       const img = new Image();
//       img.onload = async () => {
//         imgRef.current = img;
//         await runPipeline(src, seed);
//       };
//       img.src = src;
//     };
//     reader.readAsDataURL(file);
//   };

//   const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
//     const f = e.target.files?.[0];
//     if (f) loadFile(f);
//     e.target.value = "";
//   };

//   const onDrop = (e: React.DragEvent) => {
//     e.preventDefault();
//     setDragOver(false);
//     const f = e.dataTransfer.files[0];
//     if (f) loadFile(f);
//   };

//   const reset = () => {
//     setImageSrc(null);
//     setDetections([]);
//     setScanStep("idle");
//     setScanPct(0);
//     setHovered(null);
//     imgRef.current = null;
//   };

//   const downloadResult = () => {
//     const canvas = canvasRef.current;
//     if (!canvas) return;
//     const a = document.createElement("a");
//     a.href     = canvas.toDataURL("image/png");
//     a.download = "infrascan_detection.png";
//     a.click();
//   };

//   // ── Canvas mouse hover ────────────────────────────────────────────
//   const onCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
//     const canvas = canvasRef.current;
//     if (!canvas) return;
//     const rect  = canvas.getBoundingClientRect();
//     const scaleX = canvas.width  / rect.width;
//     const scaleY = canvas.height / rect.height;
//     const mx = (e.clientX - rect.left) * scaleX;
//     const my = (e.clientY - rect.top)  * scaleY;

//     const hit = detections.find(d => {
//       const x  = d.x * canvas.width;
//       const y  = d.y * canvas.height;
//       const bw = d.w * canvas.width;
//       const bh = d.h * canvas.height;
//       return mx >= x && mx <= x + bw && my >= y && my <= y + bh;
//     });
//     setHovered(hit?.id ?? null);
//   };

//   // ── Derived ───────────────────────────────────────────────────────
//   const isScanning  = scanStep !== "idle" && scanStep !== "done";
//   const totalPct    = SCAN_STEPS.reduce((s, x) => s + x.ms, 0);
//   const severe   = detections.filter(d => d.severity === "severe").length;
//   const moderate = detections.filter(d => d.severity === "moderate").length;
//   const minor    = detections.filter(d => d.severity === "minor").length;

//   // ─────────────────────────────────────────────────────────────────
//   return (
//     <div className="min-h-screen bg-background pt-16">
//       <div className="container py-6">

//         {/* Header */}
//         <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
//           <div>
//             <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
//               <Scan className="w-5 h-5 text-primary" />
//               AI Pothole Detection
//             </h1>
//             <p className="text-sm text-muted-foreground mt-1">
//               Upload any road photo · YOLOv8 inference pipeline simulation
//             </p>
//           </div>
//           {imageSrc && (
//             <button onClick={reset} className="flex items-center gap-2 px-4 py-2 rounded-lg border border-border text-sm text-muted-foreground hover:text-foreground hover:border-primary/40 transition-all">
//               <RotateCcw className="w-4 h-4" />
//               New Image
//             </button>
//           )}
//         </div>

//         {/* Upload zone (shown when no image) */}
//         {!imageSrc && (
//           <div
//             onDrop={onDrop}
//             onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
//             onDragLeave={() => setDragOver(false)}
//             onClick={() => fileInputRef.current?.click()}
//             className={`relative cursor-pointer rounded-2xl border-2 border-dashed transition-all duration-300 flex flex-col items-center justify-center py-20 px-8 text-center
//               ${dragOver
//                 ? "border-primary bg-primary/10 glow-cyan"
//                 : "border-border bg-surface-1 hover:border-primary/50 hover:bg-surface-2"
//               }`}
//           >
//             <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={onFileChange} />

//             {/* Animated icon */}
//             <div className="relative mb-6">
//               <div className="w-20 h-20 rounded-2xl bg-primary/10 border border-primary/30 flex items-center justify-center">
//                 <Upload className={`w-9 h-9 text-primary transition-transform duration-300 ${dragOver ? "scale-110" : ""}`} />
//               </div>
//               <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
//                 <Cpu className="w-3 h-3 text-primary-foreground" />
//               </div>
//             </div>

//             <h2 className="text-lg font-semibold text-foreground mb-2">
//               {dragOver ? "Drop to analyze" : "Upload Road Image"}
//             </h2>
//             <p className="text-sm text-muted-foreground max-w-sm mb-4">
//               Drag & drop or click to select a photo. Supports JPG, PNG, WEBP.
//               The AI pipeline will detect potholes and overlay bounding boxes.
//             </p>

//             <div className="flex items-center gap-2 text-xs text-muted-foreground border border-border rounded-lg px-3 py-2">
//               <Camera className="w-3.5 h-3.5 text-primary" />
//               <span>Best results with road-level or drone perspective photos</span>
//             </div>

//             {/* Model badges */}
//             <div className="flex gap-2 mt-6">
//               {["YOLOv8", "EfficientDet", "NMS Filter"].map(m => (
//                 <span key={m} className="px-2.5 py-1 rounded-md border border-border bg-surface-2 text-xs font-mono text-muted-foreground">
//                   {m}
//                 </span>
//               ))}
//             </div>
//           </div>
//         )}

//         {/* Result view */}
//         {imageSrc && (
//           <div className="grid lg:grid-cols-3 gap-5">
//             {/* Canvas column */}
//             <div className="lg:col-span-2 flex flex-col gap-3">

//               {/* Toolbar */}
//               <div className="flex items-center gap-2 flex-wrap">
//                 {/* Toggle boxes */}
//                 <button
//                   onClick={() => setShowBoxes(b => !b)}
//                   className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${showBoxes ? "border-primary/50 bg-primary/10 text-primary" : "border-border text-muted-foreground hover:text-foreground"}`}
//                 >
//                   <ZoomIn className="w-3.5 h-3.5" />
//                   Bounding Boxes
//                 </button>
//                 <button
//                   onClick={() => setShowLabels(b => !b)}
//                   className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${showLabels ? "border-primary/50 bg-primary/10 text-primary" : "border-border text-muted-foreground hover:text-foreground"}`}
//                 >
//                   <Info className="w-3.5 h-3.5" />
//                   Labels
//                 </button>
//                 <div className="flex items-center gap-1 ml-auto">
//                   <button onClick={() => setZoom(z => Math.max(0.5, z - 0.25))} className="p-1.5 rounded-lg border border-border hover:border-primary/40 text-muted-foreground hover:text-primary transition-all">
//                     <ZoomOut className="w-3.5 h-3.5" />
//                   </button>
//                   <span className="text-xs font-mono text-muted-foreground px-1">{Math.round(zoom * 100)}%</span>
//                   <button onClick={() => setZoom(z => Math.min(2.5, z + 0.25))} className="p-1.5 rounded-lg border border-border hover:border-primary/40 text-muted-foreground hover:text-primary transition-all">
//                     <ZoomIn className="w-3.5 h-3.5" />
//                   </button>
//                   {scanStep === "done" && (
//                     <button onClick={downloadResult} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border hover:border-primary/40 text-xs font-medium text-muted-foreground hover:text-primary transition-all ml-1">
//                       <Download className="w-3.5 h-3.5" />
//                       Export
//                     </button>
//                   )}
//                 </div>
//               </div>

//               {/* Canvas wrapper */}
//               <div className="relative rounded-xl border border-border bg-surface-1 overflow-auto" style={{ maxHeight: 520 }}>
//                 {/* Scanning overlay */}
//                 {isScanning && (
//                   <div className="absolute inset-0 z-10 bg-background/60 backdrop-blur-sm flex flex-col items-center justify-center gap-4">
//                     {/* Animated scan ring */}
//                     <div className="relative w-16 h-16">
//                       <div className="absolute inset-0 rounded-full border-2 border-primary/20" />
//                       <div className="absolute inset-0 rounded-full border-t-2 border-primary animate-spin" />
//                       <Scan className="absolute inset-0 m-auto w-6 h-6 text-primary animate-pulse" />
//                     </div>
//                     <div className="text-center">
//                       <p className="text-sm font-mono text-primary mb-1">{scanLabel}</p>
//                       <p className="text-xs text-muted-foreground">{scanPct}% complete</p>
//                     </div>
//                     {/* Progress bar */}
//                     <div className="w-48 h-1.5 bg-surface-3 rounded-full overflow-hidden">
//                       <div
//                         className="h-full bg-primary rounded-full transition-all duration-300"
//                         style={{ width: `${scanPct}%` }}
//                       />
//                     </div>
//                     {/* Step indicators */}
//                     <div className="flex gap-1.5">
//                       {SCAN_STEPS.filter(s => s.step !== "done").map(({ step, label }) => {
//                         const done = SCAN_STEPS.findIndex(s => s.step === scanStep) >
//                                      SCAN_STEPS.findIndex(s => s.step === step);
//                         const active = step === scanStep;
//                         return (
//                           <div
//                             key={step}
//                             title={label}
//                             className={`w-2 h-2 rounded-full transition-all ${done ? "bg-primary" : active ? "bg-primary animate-pulse" : "bg-surface-3"}`}
//                           />
//                         );
//                       })}
//                     </div>
//                   </div>
//                 )}

//                 {/* The canvas */}
//                 <div style={{ transform: `scale(${zoom})`, transformOrigin: "top left", display: "inline-block" }}>
//                   <canvas
//                     ref={canvasRef}
//                     onMouseMove={onCanvasMouseMove}
//                     onMouseLeave={() => setHovered(null)}
//                     style={{ display: "block", maxWidth: "100%", cursor: hovered ? "crosshair" : "default" }}
//                   />
//                 </div>
//               </div>

//               {/* Source note */}
//               <p className="text-xs text-muted-foreground flex items-center gap-1.5">
//                 <Camera className="w-3 h-3" />
//                 Detection model: YOLOv8-InfraScan-v3 · NMS threshold: 0.45 · Confidence threshold: 0.70
//               </p>
//             </div>

//             {/* Results sidebar */}
//             <div className="flex flex-col gap-4">

//               {/* Summary card */}
//               <div className={`rounded-xl border p-4 transition-all duration-500 ${
//                 scanStep === "done"
//                   ? detections.some(d => d.severity === "severe")
//                     ? "border-severity-severe/30 bg-severity-severe/5"
//                     : "border-primary/30 bg-primary/5"
//                   : "border-border bg-surface-1"
//               }`}>
//                 {scanStep !== "done" ? (
//                   <div className="flex items-center gap-3 text-sm text-muted-foreground">
//                     <div className="w-4 h-4 rounded-full border-2 border-primary/40 border-t-primary animate-spin" />
//                     <span className="font-mono">{scanLabel || "Waiting for image…"}</span>
//                   </div>
//                 ) : (
//                   <>
//                     <div className="flex items-center justify-between mb-3">
//                       <h3 className="font-semibold text-foreground">Detection Summary</h3>
//                       <span className="text-xs font-mono text-primary border border-primary/30 px-2 py-0.5 rounded-full">
//                         {detections.length} found
//                       </span>
//                     </div>
//                     <div className="grid grid-cols-3 gap-2 mb-4">
//                       {[
//                         { label: "Severe",   count: severe,   color: "text-severity-severe",   bg: "bg-severity-severe/10" },
//                         { label: "Moderate", count: moderate, color: "text-severity-moderate", bg: "bg-severity-moderate/10" },
//                         { label: "Minor",    count: minor,    color: "text-severity-minor",    bg: "bg-severity-minor/10" },
//                       ].map(({ label, count, color, bg }) => (
//                         <div key={label} className={`rounded-lg ${bg} p-2.5 text-center`}>
//                           <div className={`text-2xl font-bold mono ${color}`}>{count}</div>
//                           <div className="text-[10px] text-muted-foreground mt-0.5">{label}</div>
//                         </div>
//                       ))}
//                     </div>
//                     <div className="text-xs text-muted-foreground space-y-1.5">
//                       <div className="flex justify-between">
//                         <span>Avg confidence</span>
//                         <span className="font-mono text-foreground">
//                           {detections.length
//                             ? `${(detections.reduce((s, d) => s + d.confidence, 0) / detections.length * 100).toFixed(1)}%`
//                             : "—"}
//                         </span>
//                       </div>
//                       <div className="flex justify-between">
//                         <span>Model</span>
//                         <span className="font-mono text-foreground">YOLOv8-v3</span>
//                       </div>
//                       <div className="flex justify-between">
//                         <span>Status</span>
//                         <span className="text-primary font-mono flex items-center gap-1">
//                           <CheckCircle className="w-3 h-3" />
//                           Complete
//                         </span>
//                       </div>
//                     </div>
//                   </>
//                 )}
//               </div>

//               {/* Detection list */}
//               {scanStep === "done" && (
//                 <div className="rounded-xl border border-border bg-surface-1 overflow-hidden">
//                   <div className="px-4 py-3 border-b border-border">
//                     <h3 className="text-sm font-semibold text-foreground">Detections</h3>
//                     <p className="text-[10px] text-muted-foreground mt-0.5">Hover to highlight on image</p>
//                   </div>
//                   <div className="divide-y divide-border/50">
//                     {detections.map(d => (
//                       <div
//                         key={d.id}
//                         onMouseEnter={() => setHovered(d.id)}
//                         onMouseLeave={() => setHovered(null)}
//                         className={`flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors ${hovered === d.id ? "bg-surface-2" : "hover:bg-surface-2/60"}`}
//                       >
//                         <div
//                           className="w-3 h-3 rounded-sm flex-shrink-0 border"
//                           style={{ backgroundColor: SEVERITY_COLOR[d.severity] + "33", borderColor: SEVERITY_COLOR[d.severity] }}
//                         />
//                         <div className="flex-1 min-w-0">
//                           <div className="flex items-center gap-2">
//                             <span className="text-xs font-semibold text-foreground">{d.label}</span>
//                             <span className="text-[10px] font-mono text-muted-foreground">{d.id}</span>
//                           </div>
//                           <div className="flex items-center gap-1.5 mt-0.5">
//                             <SeverityBadge severity={d.severity} />
//                             <span className="text-[10px] text-muted-foreground font-mono">
//                               {(d.confidence * 100).toFixed(0)}%
//                             </span>
//                           </div>
//                         </div>
//                         {d.severity === "severe" && (
//                           <AlertTriangle className="w-3.5 h-3.5 text-severity-severe flex-shrink-0" />
//                         )}
//                       </div>
//                     ))}
//                   </div>
//                 </div>
//               )}

//               {/* Tips */}
//               {scanStep === "done" && (
//                 <div className="rounded-xl border border-border bg-surface-1 p-4 text-xs text-muted-foreground space-y-2">
//                   <p className="font-semibold text-foreground text-sm flex items-center gap-1.5 mb-2">
//                     <Info className="w-3.5 h-3.5 text-primary" />
//                     Reading Results
//                   </p>
//                   <p>Corner brackets indicate detected damage zones. Hover list items to highlight individual detections.</p>
//                   <p>Toggle <span className="text-foreground font-medium">Bounding Boxes</span> or <span className="text-foreground font-medium">Labels</span> from the toolbar above the image.</p>
//                   <p>Use <span className="text-foreground font-medium">Export</span> to download the annotated image.</p>
//                 </div>
//               )}

//               {/* Try sample */}
//               {scanStep === "idle" && (
//                 <div className="rounded-xl border border-border bg-surface-1 p-4 text-xs text-muted-foreground">
//                   <p className="font-semibold text-foreground text-sm mb-2">Suggested Photos</p>
//                   <p>Try uploading any road photo — drone-view, street-level, or dash-cam footage works well for demonstration.</p>
//                 </div>
//               )}
//             </div>
//           </div>
//         )}
//       </div>
//     </div>
//   );
// }














import {
  useRef,
  useState,
  useEffect,
} from "react";

import {
  useNavigate,
} from "react-router-dom";

import {
  Upload,
  Scan,
  RotateCcw,
  Download,
  MapPin,
  CheckCircle,
  AlertTriangle,
  ShieldAlert,
  CircleAlert,
  CircleCheck,
  Camera as CameraIcon,
} from "lucide-react";

import {
  Camera,
  CameraResultType,
  CameraSource,
} from "@capacitor/camera";

import { Geolocation } from "@capacitor/geolocation";
import { BACKEND_URL, checkBackendHealth, fetchWithWakeupRetry, getAuthHeaders } from "@/lib/apiConfig";



// ============================================================
// TYPES
// ============================================================

type GPSLocation = {
  latitude: number;
  longitude: number;
  accuracy?: number | null;
  timestamp?: string | null;
  source?: "live" | "exif";
};

type GPSStatus = "active" | "loading" | "unavailable" | "permission_denied" | "disabled";


type Severity =
  | "minor"
  | "moderate"
  | "severe"
  | "none";


type Detection = {
  id: number;

  class_id: number;

  confidence: number;

  severity: Severity;

  bbox: {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  };

  area_ratio?: number;
};


type CrackDetectionInfo = {
  available: boolean;
  status: string;
  message: string;
  target_classes: string[];
  detections: Array<{
    class_id: number;
    class_name: string;
    confidence: number;
    bbox: { x1: number; y1: number; x2: number; y2: number };
  }>;
};

type DetectionResponse = {
  success: boolean;

  original_image?: string;

  result_image: string;

  image_filename?: string;

  inference_filename?: string;

  detection_count: number;

  has_pothole: boolean;

  overall_severity: Severity;

  detections: Detection[];

  crack_detection?: CrackDetectionInfo;
};


type AddPotholeResponse = {
  success?: boolean;

  duplicate?: boolean;

  message?: string;

  error?: string;

  pothole?: {
    id: string;

    latitude: number;

    longitude: number;

    severity: Severity;

    confidence: number;

    image_url?: string;

    result_image_url?: string;

    image_filename?: string;

    depth?: string;

    street?: string;

    reported?: string;
  };
};


// BACKEND_URL imported from @/lib/apiConfig


// ============================================================
// COMPONENT
// ============================================================

export default function Detect() {

  const navigate =
    useNavigate();


  // ==========================================================
  // IMAGE STATES
  // ==========================================================

  const [
    imageSrc,
    setImageSrc,
  ] = useState<string | null>(
    null
  );


  const [
    resultSrc,
    setResultSrc,
  ] = useState<string | null>(
    null
  );


  // ==========================================================
  // BACKEND ORIGINAL IMAGE URL
  //
  // This is different from imageSrc.
  //
  // imageSrc:
  //     Local browser preview using blob URL.
  //
  // originalImageUrl:
  //     URL returned by Flask and saved with the pothole.
  //
  // The map can therefore display the original uploaded image
  // even after leaving Detect.tsx.
  // ==========================================================

  const [
    originalImageUrl,
    setOriginalImageUrl,
  ] = useState<string | null>(
    null
  );


  // ==========================================================
  // LOADING STATES
  // ==========================================================

  const [
    loading,
    setLoading,
  ] = useState(false);


  const [
    addingToMap,
    setAddingToMap,
  ] = useState(false);

  // ==========================================================
  // MANUAL REPORT STATES
  // ==========================================================

  const [showManualReport, setShowManualReport] = useState(false);
  const [manualSeverity, setManualSeverity] = useState<Severity>("moderate");
  const [manualStreet, setManualStreet] = useState("");
  const [manualSubmitting, setManualSubmitting] = useState(false);
  const [manualStatusMessage, setManualStatusMessage] = useState<string | null>(null);

  const handleManualReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gpsLocation) {
      alert("GPS location is required for reporting a pothole. Please enable or refresh GPS.");
      return;
    }
    setManualSubmitting(true);
    setManualStatusMessage(null);
    try {
      const payload = {
        latitude: gpsLocation.latitude,
        longitude: gpsLocation.longitude,
        accuracy: gpsLocation.accuracy ?? null,
        timestamp: gpsLocation.timestamp || new Date().toISOString(),
        severity: manualSeverity,
        confidence: 0.90,
        street: manualStreet || "Manual User Report",
        source: "USER",
        reported: "User Report",
        image_url: originalImageUrl || undefined,
      };

      const res = await fetch(`${BACKEND_URL}/add-pothole`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify(payload),
      });

      const data: AddPotholeResponse = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || data.error || "Failed to submit report.");
      }

      const msg = data.duplicate
        ? `Observation recorded! Existing pothole updated (${data.pothole?.id}).`
        : `New pothole reported successfully (${data.pothole?.id}).`;

      setManualStatusMessage(msg);
      alert(msg);
      setShowManualReport(false);
      setManualStreet("");
    } catch (err: any) {
      alert(`Error submitting report: ${err.message || err.toString()}`);
    } finally {
      setManualSubmitting(false);
    }
  };


  // ==========================================================
  // GPS
  // ==========================================================

  const [
    gpsLocation,
    setGpsLocation,
  ] = useState<GPSLocation | null>(
    null
  );

  const [
    gpsStatus,
    setGpsStatus,
  ] = useState<GPSStatus>("loading");

  const [
    gpsErrorMessage,
    setGpsErrorMessage,
  ] = useState<string | null>(null);


  const fetchDeviceLocation = async (): Promise<GPSLocation | null> => {
    setGpsStatus("loading");
    setGpsErrorMessage(null);
    try {
      try {
        const permStatus = await Geolocation.checkPermissions();
        if (permStatus.location !== "granted") {
          const reqStatus = await Geolocation.requestPermissions();
          if (reqStatus.location !== "granted") {
            setGpsStatus("permission_denied");
            setGpsErrorMessage("Location permission was denied.");
            return null;
          }
        }
      } catch (pErr) {
        console.warn("Geolocation permission check warning:", pErr);
      }

      const position = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 30000,
      });

      if (position && position.coords) {
        const loc: GPSLocation = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy ?? null,
          timestamp: position.timestamp
            ? new Date(position.timestamp).toISOString()
            : new Date().toISOString(),
          source: "live",
        };
        setGpsLocation(loc);
        setGpsStatus("active");
        setGpsErrorMessage(null);
        return loc;
      }
    } catch (err: any) {
      console.warn("Capacitor Geolocation error, checking browser geolocation:", err);
      if ("geolocation" in navigator) {
        return new Promise<GPSLocation | null>((resolve) => {
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              const loc: GPSLocation = {
                latitude: pos.coords.latitude,
                longitude: pos.coords.longitude,
                accuracy: pos.coords.accuracy ?? null,
                timestamp: pos.timestamp
                  ? new Date(pos.timestamp).toISOString()
                  : new Date().toISOString(),
                source: "live",
              };
              setGpsLocation(loc);
              setGpsStatus("active");
              setGpsErrorMessage(null);
              resolve(loc);
            },
            (gErr) => {
              console.error("Browser Geolocation error:", gErr);
              let msg = "GPS unavailable.";
              if (gErr.code === gErr.PERMISSION_DENIED) {
                setGpsStatus("permission_denied");
                msg = "Location permission denied.";
              } else if (gErr.code === gErr.POSITION_UNAVAILABLE) {
                setGpsStatus("disabled");
                msg = "Location service disabled or unavailable.";
              } else {
                setGpsStatus("unavailable");
                msg = gErr.message || "Could not acquire location.";
              }
              setGpsErrorMessage(msg);
              resolve(null);
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
          );
        });
      } else {
        setGpsStatus("unavailable");
        setGpsErrorMessage("GPS is not supported on this device.");
      }
    }
    return null;
  };

  useEffect(() => {
    fetchDeviceLocation();
  }, []);


  // ==========================================================
  // MAP STATUS
  // ==========================================================

  const [
    addedToMap,
    setAddedToMap,
  ] = useState(false);


  // ==========================================================
  // ERROR
  // ==========================================================

  const [
    error,
    setError,
  ] = useState<string | null>(
    null
  );


  // ==========================================================
  // DETECTION RESULT
  // ==========================================================

  const [
    detectionResult,
    setDetectionResult,
  ] = useState<DetectionResponse | null>(
    null
  );


  // ==========================================================
  // FILE INPUT
  // ==========================================================

  const fileInputRef =
    useRef<HTMLInputElement>(
      null
    );


  // ==========================================================
  // TAKE PHOTO (NATIVE CAMERA)
  // ==========================================================

  const takePhoto = async () => {
    // Acquire / refresh live GPS when launching camera capture
    fetchDeviceLocation();
    try {
      const image = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.Uri,
        source: CameraSource.Camera,
      });

      if (!image || !image.webPath) {
        return;
      }

      const response = await fetch(image.webPath);
      const blob = await response.blob();

      const fileName = `camera_${Date.now()}.${image.format || "jpg"}`;
      const file = new File([blob], fileName, {
        type: `image/${image.format || "jpeg"}`,
      });

      await handleFile(file);
    } catch (err: any) {
      const message = err?.message || err?.toString() || "";

      if (
        message.includes("User cancelled") ||
        message.includes("cancelled") ||
        message.includes("canceled")
      ) {
        console.log("User cancelled camera photo capture.");
        return;
      }

      console.error("Camera capture error:", err);

      if (
        message.includes("permission") ||
        message.includes("Denied") ||
        message.includes("denied")
      ) {
        alert("Camera permission was denied. Please allow camera access in device settings to take photos.");
      } else {
        alert(`Camera error: ${message || "Failed to capture photo."}`);
      }
    }
  };


  // ==========================================================
  // EXTRACT GPS FROM IMAGE
  // ==========================================================


  const extractGPS = async (
    file: File
  ): Promise<GPSLocation | null> => {

    try {

      const arrayBuffer =
        await file.arrayBuffer();


      const view =
        new DataView(
          arrayBuffer
        );


      // ------------------------------------------------------
      // CHECK JPEG
      // ------------------------------------------------------

      if (
        view.byteLength < 4 ||
        view.getUint16(
          0,
          false
        ) !== 0xffd8
      ) {

        return null;

      }


      // ------------------------------------------------------
      // SEARCH JPEG SEGMENTS
      // ------------------------------------------------------

      let offset = 2;


      while (
        offset + 4 <=
        view.byteLength
      ) {

        if (
          view.getUint8(
            offset
          ) !== 0xff
        ) {

          offset++;

          continue;

        }


        const marker =
          view.getUint8(
            offset + 1
          );


        // Stop at Start of Scan

        if (
          marker === 0xda
        ) {

          break;

        }


        const length =
          view.getUint16(
            offset + 2,
            false
          );


        if (
          length < 2
        ) {

          break;

        }


        // ----------------------------------------------------
        // EXIF APP1
        // ----------------------------------------------------

        if (
          marker === 0xe1
        ) {

          const exifStart =
            offset + 4;


          if (
            exifStart + 6 <=
            view.byteLength
          ) {

            const exifHeader =
              String.fromCharCode(
                view.getUint8(
                  exifStart
                ),
                view.getUint8(
                  exifStart + 1
                ),
                view.getUint8(
                  exifStart + 2
                ),
                view.getUint8(
                  exifStart + 3
                )
              );


            if (
              exifHeader === "Exif"
            ) {

              return parseGPSFromEXIF(
                view,
                exifStart + 6
              );

            }

          }

        }


        offset +=
          2 + length;

      }


      return null;

    } catch (error) {

      console.error(
        "GPS extraction error:",
        error
      );


      return null;

    }

  };


  // ==========================================================
  // PARSE GPS FROM EXIF
  // ==========================================================

  const parseGPSFromEXIF = (
    view: DataView,
    tiffStart: number
  ): GPSLocation | null => {

    try {

      const byteOrder =
        String.fromCharCode(
          view.getUint8(
            tiffStart
          ),
          view.getUint8(
            tiffStart + 1
          )
        );


      if (
        byteOrder !== "II" &&
        byteOrder !== "MM"
      ) {

        return null;

      }


      const littleEndian =
        byteOrder === "II";


      const magic =
        view.getUint16(
          tiffStart + 2,
          littleEndian
        );


      if (
        magic !== 42
      ) {

        return null;

      }


      const ifdOffset =
        view.getUint32(
          tiffStart + 4,
          littleEndian
        );


      const ifdStart =
        tiffStart +
        ifdOffset;


      if (
        ifdStart + 2 >
        view.byteLength
      ) {

        return null;

      }


      const entryCount =
        view.getUint16(
          ifdStart,
          littleEndian
        );


      let gpsOffset:
        number | null = null;


      // ------------------------------------------------------
      // FIND GPS IFD
      // ------------------------------------------------------

      for (
        let i = 0;
        i < entryCount;
        i++
      ) {

        const entry =
          ifdStart +
          2 +
          i * 12;


        if (
          entry + 12 >
          view.byteLength
        ) {

          return null;

        }


        const tag =
          view.getUint16(
            entry,
            littleEndian
          );


        if (
          tag === 0x8825
        ) {

          gpsOffset =
            view.getUint32(
              entry + 8,
              littleEndian
            );


          break;

        }

      }


      if (
        gpsOffset === null
      ) {

        return null;

      }


      const gpsStart =
        tiffStart +
        gpsOffset;


      if (
        gpsStart + 2 >
        view.byteLength
      ) {

        return null;

      }


      const gpsEntryCount =
        view.getUint16(
          gpsStart,
          littleEndian
        );


      let latitude:
        number | null = null;


      let longitude:
        number | null = null;


      let latitudeRef =
        "N";


      let longitudeRef =
        "E";


      // ------------------------------------------------------
      // READ GPS ENTRIES
      // ------------------------------------------------------

      for (
        let i = 0;
        i < gpsEntryCount;
        i++
      ) {

        const entry =
          gpsStart +
          2 +
          i * 12;


        if (
          entry + 12 >
          view.byteLength
        ) {

          return null;

        }


        const tag =
          view.getUint16(
            entry,
            littleEndian
          );


        // ----------------------------------------------------
        // LATITUDE REFERENCE
        // ----------------------------------------------------

        if (
          tag === 0x0001
        ) {

          latitudeRef =
            String.fromCharCode(
              view.getUint8(
                entry + 8
              )
            );

        }


        // ----------------------------------------------------
        // LONGITUDE REFERENCE
        // ----------------------------------------------------

        else if (
          tag === 0x0003
        ) {

          longitudeRef =
            String.fromCharCode(
              view.getUint8(
                entry + 8
              )
            );

        }


        // ----------------------------------------------------
        // LATITUDE
        // ----------------------------------------------------

        else if (
          tag === 0x0002
        ) {

          const coordinateOffset =
            view.getUint32(
              entry + 8,
              littleEndian
            );


          latitude =
            readGPSCoordinate(
              view,
              tiffStart +
                coordinateOffset,
              littleEndian
            );

        }


        // ----------------------------------------------------
        // LONGITUDE
        // ----------------------------------------------------

        else if (
          tag === 0x0004
        ) {

          const coordinateOffset =
            view.getUint32(
              entry + 8,
              littleEndian
            );


          longitude =
            readGPSCoordinate(
              view,
              tiffStart +
                coordinateOffset,
              littleEndian
            );

        }

      }


      if (
        latitude === null ||
        longitude === null
      ) {

        return null;

      }


      // ------------------------------------------------------
      // APPLY GPS DIRECTIONS
      // ------------------------------------------------------

      if (
        latitudeRef === "S"
      ) {

        latitude =
          -latitude;

      }


      if (
        longitudeRef === "W"
      ) {

        longitude =
          -longitude;

      }


      return {
        latitude,
        longitude,
      };


    } catch (error) {

      console.error(
        "GPS parsing error:",
        error
      );


      return null;

    }

  };


  // ==========================================================
  // READ GPS COORDINATE
  // ==========================================================

  const readGPSCoordinate = (
    view: DataView,
    offset: number,
    littleEndian: boolean
  ): number => {

    const degrees =
      readRational(
        view,
        offset,
        littleEndian
      );


    const minutes =
      readRational(
        view,
        offset + 8,
        littleEndian
      );


    const seconds =
      readRational(
        view,
        offset + 16,
        littleEndian
      );


    return (
      degrees +
      minutes / 60 +
      seconds / 3600
    );

  };


  // ==========================================================
  // READ RATIONAL
  // ==========================================================

  const readRational = (
    view: DataView,
    offset: number,
    littleEndian: boolean
  ): number => {

    if (
      offset + 8 >
      view.byteLength
    ) {

      return 0;

    }


    const numerator =
      view.getUint32(
        offset,
        littleEndian
      );


    const denominator =
      view.getUint32(
        offset + 4,
        littleEndian
      );


    if (
      denominator === 0
    ) {

      return 0;

    }


    return (
      numerator /
      denominator
    );

  };


  // ==========================================================
  // HANDLE FILE
  // ==========================================================

  const handleFile = async (
    file: File
  ) => {

    // --------------------------------------------------------
    // CREATE IMAGE PREVIEW
    // --------------------------------------------------------

    const previewURL =
      URL.createObjectURL(
        file
      );


    setImageSrc(
      previewURL
    );


    // --------------------------------------------------------
    // RESET STATE
    // --------------------------------------------------------

    setLoading(true);

    setResultSrc(null);

    setOriginalImageUrl(null);

    setError(null);

    // --------------------------------------------------------
    // EXTRACT GPS (LIVE DEVICE FIRST, EXIF FALLBACK)
    // --------------------------------------------------------

    let activeLocation = gpsLocation;
    if (!activeLocation) {
      activeLocation = await fetchDeviceLocation();
    }

    if (!activeLocation) {
      const exifGps = await extractGPS(file);
      if (exifGps) {
        activeLocation = {
          latitude: exifGps.latitude,
          longitude: exifGps.longitude,
          accuracy: null,
          timestamp: new Date().toISOString(),
          source: "exif",
        };
        setGpsLocation(activeLocation);
        setGpsStatus("active");
        console.log("EXIF GPS metadata found:", activeLocation);
      } else {
        console.log("No live or EXIF GPS available.");
      }
    }


    // --------------------------------------------------------
    // CREATE FORM DATA
    // --------------------------------------------------------

    const formData =
      new FormData();


    formData.append(
      "image",
      file
    );


    // --------------------------------------------------------
    // SEND IMAGE TO BACKEND
    // --------------------------------------------------------

    try {
      let response: Response;
      try {
        response = await fetchWithWakeupRetry(
          `${BACKEND_URL}/detect`,
          {
            method: "POST",
            credentials: "include",
            headers: {
              ...getAuthHeaders(),
            },
            body: formData,
          }
        );
      } catch (netErr: any) {
        console.error("Detection network connection error:", netErr);
        const healthState = await checkBackendHealth();
        throw new Error(
          healthState.ok
            ? `The backend is reachable but detection failed. Please try again. (${netErr?.message || "Failed to fetch"})`
            : healthState.message
        );
      }


      const responseText =
        await response.text();


      let data:
        DetectionResponse & {
          error?: string;
        };


      // ------------------------------------------------------
      // PARSE RESPONSE
      // ------------------------------------------------------

      try {

        data =
          JSON.parse(
            responseText
          );

      } catch {

        console.error(
          "Invalid JSON response:",
          responseText
        );


        throw new Error(
          `Backend returned an invalid response (${response.status}). Please try again.`
        );

      }


      console.log(
        "Detection response:",
        data
      );


      // ------------------------------------------------------
      // CHECK RESPONSE
      // ------------------------------------------------------

      if (
        !response.ok ||
        !data.success
      ) {

        throw new Error(
          data.error ||
          "Detection failed."
        );

      }


      // ------------------------------------------------------
      // SAVE DETECTION RESULT
      // ------------------------------------------------------

      setDetectionResult(
        data
      );


      // ------------------------------------------------------
      // SAVE ORIGINAL IMAGE URL
      //
      // IMPORTANT:
      // Flask returns this URL from /detect.
      //
      // We need this URL when adding the pothole to the map.
      // ------------------------------------------------------

      if (
        data.original_image
      ) {

        setOriginalImageUrl(
          data.original_image
        );

      }


      // ------------------------------------------------------
      // SAVE RESULT IMAGE
      // ------------------------------------------------------

      if (
        data.result_image
      ) {

        const imageURL =
          data.result_image +
          "?t=" +
          Date.now();


        setResultSrc(
          imageURL
        );

      } else {

        throw new Error(
          "Backend did not return a result image."
        );

      }


    } catch (err) {

      console.error(
        "Detection error:",
        err
      );


      setError(
        err instanceof Error
          ? err.message
          : "Detection failed on the backend. Please try again."
      );

    } finally {

      setLoading(false);

    }

  };


  // ==========================================================
  // ADD POTHOLE TO MAP
  // ==========================================================

  const addPotholeToMap = async () => {

    // --------------------------------------------------------
    // CHECK GPS
    // --------------------------------------------------------

    if (
      !gpsLocation
    ) {

      alert(
        "GPS location is not available."
      );


      return;

    }


    // --------------------------------------------------------
    // CHECK DETECTION
    // --------------------------------------------------------

    if (
      !detectionResult ||
      !detectionResult.has_pothole
    ) {

      alert(
        "No pothole was detected in this image."
      );


      return;

    }


    // --------------------------------------------------------
    // CHECK RESULT IMAGE
    // --------------------------------------------------------

    if (
      !resultSrc
    ) {

      alert(
        "Detection result image is not available."
      );


      return;

    }


    setAddingToMap(
      true
    );


    try {

      // ------------------------------------------------------
      // GET HIGHEST CONFIDENCE
      // ------------------------------------------------------

      const highestConfidence =
        detectionResult.detections.length > 0
          ? Math.max(
              ...detectionResult.detections.map(
                detection =>
                  detection.confidence
              )
            )
          : 0;


      // ------------------------------------------------------
      // REMOVE CACHE PARAMETER FROM RESULT IMAGE
      // ------------------------------------------------------

      const cleanResultImageURL =
        resultSrc.split("?")[0];


      // ------------------------------------------------------
      // ORIGINAL IMAGE URL
      //
      // Prefer the URL returned by Flask.
      //
      // This is important because imageSrc is only a local
      // browser object URL and will not remain valid after
      // leaving this page.
      // ------------------------------------------------------

      const cleanOriginalImageURL =
        originalImageUrl
          ? originalImageUrl.split("?")[0]
          : null;


      // ------------------------------------------------------
      // CREATE PAYLOAD
      // ------------------------------------------------------

      const payload = {

        latitude:
          gpsLocation.latitude,

        longitude:
          gpsLocation.longitude,

        accuracy:
          gpsLocation.accuracy ?? null,

        timestamp:
          gpsLocation.timestamp || new Date().toISOString(),

        severity:
          detectionResult.overall_severity,

        confidence:
          highestConfidence,

        // Original uploaded image
        image_url:
          cleanOriginalImageURL,

        // YOLO result image
        result_image_url:
          cleanResultImageURL,

        // Original filename returned by backend
        image_filename:
          detectionResult.image_filename,

      };


      console.log(
        "Sending pothole to map:",
        payload
      );


      // ------------------------------------------------------
      // SEND TO BACKEND
      // ------------------------------------------------------

      const response =
        await fetch(
          `${BACKEND_URL}/add-pothole`,
          {
            method:
              "POST",

            credentials: "include",

            headers: {
              "Content-Type":
                "application/json",
              ...getAuthHeaders(),
            },

            body:
              JSON.stringify(
                payload
              ),
          }
        );


      // ------------------------------------------------------
      // READ RESPONSE
      // ------------------------------------------------------

      const responseText =
        await response.text();


      console.log(
        "Add pothole raw response:",
        responseText
      );


      let data:
        AddPotholeResponse;


      // ------------------------------------------------------
      // PARSE JSON
      // ------------------------------------------------------

      try {

        data =
          JSON.parse(
            responseText
          );

      } catch {

        throw new Error(
          `Backend returned an invalid response (${response.status}). Please try again.`
        );

      }


      // ------------------------------------------------------
      // CHECK SUCCESS
      // ------------------------------------------------------

      if (
        !response.ok ||
        !data.success
      ) {

        throw new Error(
          data.message ||
          data.error ||
          "Failed to add pothole."
        );

      }


      // ------------------------------------------------------
      // MAKE SURE BACKEND RETURNED POTHOLE
      // ------------------------------------------------------

      if (
        !data.pothole
      ) {

        throw new Error(
          "Pothole was added but backend did not return its location."
        );

      }


      // ------------------------------------------------------
      // SUCCESS
      // ------------------------------------------------------

      setAddedToMap(
        true
      );


      console.log(
        "Pothole successfully added:",
        data.pothole
      );


      // ------------------------------------------------------
      // REDIRECT TO POTHOLE MAP
      //
      // The map page will read:
      //
      // location.state.focusPothole
      //
      // and automatically zoom to this location.
      //
      // We also pass the complete pothole object so the map
      // can select/open the newly added pothole.
      // ------------------------------------------------------

      navigate(
        "/pothole-map",
        {
          state: {
            focusPothole: {
              id:
                data.pothole.id,

              latitude:
                data.pothole.latitude,

              longitude:
                data.pothole.longitude,

              severity:
                data.pothole.severity,

              confidence:
                data.pothole.confidence,

              reported:
                data.pothole.reported ||
                new Date().toISOString().split("T")[0],

              depth:
                data.pothole.depth ||
                "Not available",

              street:
                data.pothole.street ||
                "GPS detected location",

              image_url:
                data.pothole.image_url ||
                cleanOriginalImageURL ||
                undefined,

              result_image_url:
                data.pothole.result_image_url ||
                cleanResultImageURL ||
                undefined,

              image_filename:
                data.pothole.image_filename ||
                detectionResult.image_filename ||
                undefined,
            },
          },
        }
      );


    } catch (error) {

      console.error(
        "Add pothole error:",
        error
      );


      alert(
        error instanceof Error
          ? error.message
          : "Could not add pothole to map."
      );


    } finally {

      setAddingToMap(
        false
      );

    }

  };


  // ==========================================================
  // RESET
  // ==========================================================

  const reset = () => {

    // --------------------------------------------------------
    // RELEASE OBJECT URL
    // --------------------------------------------------------

    if (
      imageSrc
    ) {

      URL.revokeObjectURL(
        imageSrc
      );

    }


    // --------------------------------------------------------
    // RESET STATES
    // --------------------------------------------------------

    setImageSrc(null);

    setResultSrc(null);

    setOriginalImageUrl(null);

    setGpsLocation(null);

    setAddedToMap(false);

    setDetectionResult(null);

    setError(null);

    setLoading(false);

    setAddingToMap(false);


    // --------------------------------------------------------
    // RESET FILE INPUT
    // --------------------------------------------------------

    if (
      fileInputRef.current
    ) {

      fileInputRef.current.value =
        "";

    }

  };


  // ==========================================================
  // DOWNLOAD RESULT
  // ==========================================================

  const downloadImage = () => {

    if (
      !resultSrc
    ) {

      return;

    }


    const a =
      document.createElement(
        "a"
      );


    a.href =
      resultSrc;


    a.download =
      "infrascan_result.jpg";


    a.target =
      "_blank";


    document.body.appendChild(
      a
    );


    a.click();


    document.body.removeChild(
      a
    );

  };


  // ==========================================================
  // SEVERITY HELPERS
  // ==========================================================

  const getSeverityColor = (
    severity: Severity
  ) => {

    switch (
      severity
    ) {

      case "severe":

        return "text-red-400";


      case "moderate":

        return "text-yellow-400";


      case "minor":

        return "text-green-400";


      default:

        return "text-gray-400";

    }

  };


  const getSeverityBg = (
    severity: Severity
  ) => {

    switch (
      severity
    ) {

      case "severe":

        return "bg-red-500/10 border-red-500/30";


      case "moderate":

        return "bg-yellow-500/10 border-yellow-500/30";


      case "minor":

        return "bg-green-500/10 border-green-500/30";


      default:

        return "bg-gray-500/10 border-gray-500/30";

    }

  };


  const getSeverityIcon = (
    severity: Severity
  ) => {

    switch (
      severity
    ) {

      case "severe":

        return (
          <ShieldAlert
            size={17}
            className="text-red-400"
          />
        );


      case "moderate":

        return (
          <CircleAlert
            size={17}
            className="text-yellow-400"
          />
        );


      case "minor":

        return (
          <CircleCheck
            size={17}
            className="text-green-400"
          />
        );


      default:

        return null;

    }

  };


  // ==========================================================
  // SEVERITY COUNTS
  // ==========================================================

  const severityCounts = {

    severe:
      detectionResult?.detections.filter(
        detection =>
          detection.severity ===
          "severe"
      ).length ?? 0,


    moderate:
      detectionResult?.detections.filter(
        detection =>
          detection.severity ===
          "moderate"
      ).length ?? 0,


    minor:
      detectionResult?.detections.filter(
        detection =>
          detection.severity ===
          "minor"
      ).length ?? 0,

  };


  // ==========================================================
  // UI
  //
  // IMPORTANT:
  // UI BELOW IS KEPT THE SAME.
  // Only functionality was updated.
  // ==========================================================

  return (

    <div
      className="
        min-h-screen
        bg-black
        text-white
        px-4
        pt-24
        pb-6
        sm:px-6
        lg:px-8
      "
    >

      {/* ================================================== */}
      {/* PAGE HEADER */}
      {/* ================================================== */}

      <div
        className="
          max-w-7xl
          mx-auto
          mb-5
          flex
          flex-col
          sm:flex-row
          sm:items-center
          sm:justify-between
          gap-3
        "
      >

        <div>

          <h1
            className="
              text-2xl
              sm:text-3xl
              font-bold
              flex
              items-center
              gap-2
              text-cyan-400
            "
          >

            <Scan
              size={28}
            />

            INFRASCAN

          </h1>


          <p
            className="
              text-gray-500
              text-sm
              mt-1
            "
          >

            AI-powered road health analysis

          </p>

        </div>


        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowManualReport(true)}
            className="
              flex
              items-center
              justify-center
              gap-2
              px-3.5
              py-2
              rounded-lg
              bg-amber-500/20
              hover:bg-amber-500/30
              border
              border-amber-500/40
              text-amber-400
              font-semibold
              transition
              text-sm
              active:scale-95
            "
          >
            <MapPin size={17} />
            Report Pothole
          </button>

          {imageSrc && (
            <>
              <button
                onClick={takePhoto}
                className="
                  flex
                  items-center
                  justify-center
                  gap-2
                  px-3.5
                  py-2
                  rounded-lg
                  bg-cyan-500
                  hover:bg-cyan-400
                  text-black
                  font-semibold
                  transition
                  text-sm
                  shadow-md
                  shadow-cyan-500/20
                  active:scale-95
                "
              >
                <CameraIcon size={17} />
                Take Photo
              </button>

              <button
                onClick={() => fileInputRef.current?.click()}
                className="
                  flex
                  items-center
                  justify-center
                  gap-2
                  px-3.5
                  py-2
                  rounded-lg
                  border
                  border-gray-700
                  bg-gray-900
                  hover:bg-gray-800
                  hover:border-cyan-500
                  transition
                  text-sm
                  font-medium
                  text-gray-200
                  active:scale-95
                "
              >
                <Upload size={17} />
                Upload Image
              </button>
            </>
          )}
        </div>

      </div>


      {/* ================================================== */}
      {/* HIDDEN FILE INPUT */}
      {/* ================================================== */}

      <input
        type="file"
        accept="
          image/jpeg,
          image/jpg,
          image/png,
          image/webp
        "
        hidden
        ref={
          fileInputRef
        }
        onChange={(
          e
        ) => {

          const file =
            e.target.files?.[0];


          if (
            file
          ) {

            handleFile(
              file
            );

          }

        }}
      />


      {/* ================================================== */}
      {/* INITIAL UPLOAD SCREEN */}
      {/* ================================================== */}

      {!imageSrc && (
        <div
          className="
            max-w-xl
            mx-auto
            mt-16
            border-2
            border-dashed
            border-gray-800
            bg-gray-950
            p-8
            sm:p-12
            rounded-2xl
            text-center
          "
        >
          <div
            className="
              w-16
              h-16
              mx-auto
              mb-5
              rounded-full
              bg-cyan-500/10
              flex
              items-center
              justify-center
            "
          >
            <Scan
              size={30}
              className="
                text-cyan-400
              "
            />
          </div>

          <h2
            className="
              text-xl
              sm:text-2xl
              font-bold
              text-white
            "
          >
            Analyze Road Potholes
          </h2>

          <p
            className="
              text-gray-400
              text-sm
              mt-2
              max-w-md
              mx-auto
            "
          >
            Take a photo with your phone camera or upload an existing road image to run AI pothole detection.
          </p>

          <div
            className="
              mt-8
              flex
              flex-col
              sm:flex-row
              items-center
              justify-center
              gap-4
              w-full
            "
          >
            <button
              onClick={takePhoto}
              className="
                w-full
                sm:w-auto
                flex-1
                py-3.5
                px-6
                bg-cyan-500
                hover:bg-cyan-400
                text-black
                font-semibold
                rounded-xl
                flex
                items-center
                justify-center
                gap-2.5
                transition
                text-base
                shadow-lg
                shadow-cyan-500/20
                active:scale-[0.98]
                cursor-pointer
              "
            >
              <CameraIcon size={20} />
              Take Photo
            </button>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="
                w-full
                sm:w-auto
                flex-1
                py-3.5
                px-6
                bg-gray-900
                hover:bg-gray-800
                border
                border-gray-700
                hover:border-cyan-500/50
                text-white
                font-semibold
                rounded-xl
                flex
                items-center
                justify-center
                gap-2.5
                transition
                text-base
                active:scale-[0.98]
                cursor-pointer
              "
            >
              <Upload size={20} />
              Upload Image
            </button>
          </div>

          <p
            className="
              text-gray-600
              text-xs
              mt-6
            "
          >
            Supports JPG, JPEG, PNG or WEBP
          </p>
        </div>
      )}


      {/* ================================================== */}
      {/* MAIN DASHBOARD */}
      {/* ================================================== */}

      {imageSrc && (

        <div
          className="
            max-w-7xl
            mx-auto
          "
        >

          {/* ================================================= */}
          {/* ERROR */}
          {/* ================================================= */}

          {error && (

            <div
              className="
                mb-5
                bg-red-950/40
                border
                border-red-500/50
                rounded-xl
                p-4
                flex
                items-start
                gap-3
              "
            >

              <AlertTriangle
                className="
                  text-red-400
                  shrink-0
                "
                size={20}
              />


              <div>

                <p
                  className="
                    text-red-400
                    font-semibold
                  "
                >

                  Detection Error

                </p>


                <p
                  className="
                    text-red-300
                    text-sm
                    mt-1
                  "
                >

                  {error}

                </p>

              </div>

            </div>

          )}


          {/* ================================================= */}
          {/* LOADING */}
          {/* ================================================= */}

          {loading && (

            <div
              className="
                mb-5
                bg-gray-950
                border
                border-cyan-500/30
                rounded-xl
                p-4
                flex
                items-center
                justify-center
                gap-3
              "
            >

              <div
                className="
                  w-5
                  h-5
                  border-2
                  border-cyan-400
                  border-t-transparent
                  rounded-full
                  animate-spin
                "
              />


              <span
                className="
                  text-cyan-400
                  font-medium
                "
              >

                Analyzing road image...

              </span>

            </div>

          )}


          {/* ================================================= */}
          {/* TWO COLUMN DASHBOARD */}
          {/* ================================================= */}

          <div
            className="
              grid
              grid-cols-1
              xl:grid-cols-[minmax(0,1.05fr)_minmax(420px,0.95fr)]
              gap-5
              items-start
            "
          >

            {/* =============================================== */}
            {/* LEFT — IMAGE PANEL */}
            {/* =============================================== */}

            <div
              className="
                bg-gray-950
                border
                border-gray-800
                rounded-2xl
                p-4
              "
            >

              {/* ============================================= */}
              {/* ORIGINAL IMAGE */}
              {/* ============================================= */}

              <div>

                <div
                  className="
                    flex
                    items-center
                    justify-between
                    mb-2
                  "
                >

                  <h2
                    className="
                      text-sm
                      font-semibold
                      text-gray-300
                      uppercase
                      tracking-wider
                    "
                  >

                    Original Image

                  </h2>

                </div>


                <div
                  className="
                    h-[240px]
                    sm:h-[280px]
                    xl:h-[260px]
                    bg-black
                    rounded-xl
                    border
                    border-gray-800
                    overflow-hidden
                    flex
                    items-center
                    justify-center
                  "
                >

                  <img
                    src={imageSrc}
                    alt="Uploaded road"
                    className="
                      w-full
                      h-full
                      object-contain
                    "
                  />

                </div>

              </div>


              {/* ============================================= */}
              {/* DETECTED RESULT */}
              {/* ============================================= */}

              {resultSrc && (

                <div
                  className="
                    mt-4
                  "
                >

                  <div
                    className="
                      flex
                      items-center
                      justify-between
                      mb-2
                    "
                  >

                    <h2
                      className="
                        text-sm
                        font-semibold
                        text-green-400
                        uppercase
                        tracking-wider
                      "
                    >

                      Detection Result

                    </h2>


                    {detectionResult && (

                      <span
                        className="
                          text-xs
                          text-gray-500
                        "
                      >

                        {
                          detectionResult
                            .detection_count
                        }

                        {" "}

                        detection(s)

                      </span>

                    )}

                  </div>


                  <div
                    className="
                      h-[240px]
                      sm:h-[280px]
                      xl:h-[260px]
                      bg-black
                      rounded-xl
                      border
                      border-green-500/50
                      overflow-hidden
                      flex
                      items-center
                      justify-center
                    "
                  >

                    <img
                      src={resultSrc}
                      alt="Detection result"
                      className="
                        w-full
                        h-full
                        object-contain
                      "
                      onError={() => {

                        setError(
                          "The prediction image could not be loaded. Please retry the scan."
                        );

                      }}
                    />

                  </div>

                </div>

              )}

            </div>


            {/* =============================================== */}
            {/* RIGHT — ANALYTICS PANEL */}
            {/* =============================================== */}

            <div
              className="
                flex
                flex-col
                gap-4
              "
            >

              {detectionResult && (

                <>

                  {/* ========================================= */}
                  {/* SUMMARY HEADER */}
                  {/* ========================================= */}

                  <div
                    className="
                      bg-gray-950
                      border
                      border-gray-800
                      rounded-2xl
                      p-4
                    "
                  >

                    <div
                      className="
                        flex
                        items-center
                        justify-between
                        gap-4
                      "
                    >

                      <div>

                        <p
                          className="
                            text-gray-500
                            text-xs
                            uppercase
                            tracking-wider
                          "
                        >

                          Detection Summary

                        </p>


                        <h2
                          className="
                            text-2xl
                            font-bold
                            mt-1
                          "
                        >

                          {
                            detectionResult
                              .detection_count
                          }

                          {" "}

                          Potholes Detected

                        </h2>

                      </div>


                      {detectionResult.has_pothole && (

                        <div
                          className="
                            text-right
                          "
                        >

                          <p
                            className="
                              text-gray-500
                              text-xs
                            "
                          >

                            Overall Severity

                          </p>


                          <p
                            className={`
                              font-bold
                              text-lg
                              ${getSeverityColor(
                                detectionResult
                                  .overall_severity
                              )}
                            `}
                          >

                            {
                              detectionResult
                                .overall_severity
                                .toUpperCase()
                            }

                          </p>

                        </div>

                      )}

                    </div>


                    {/* ======================================= */}
                    {/* SEVERITY SUMMARY CARDS */}
                    {/* ======================================= */}

                    {detectionResult.has_pothole && (

                      <div
                        className="
                          grid
                          grid-cols-3
                          gap-2
                          mt-4
                        "
                      >

                        {/* SEVERE */}

                        <div
                          className="
                            bg-red-500/10
                            border
                            border-red-500/20
                            rounded-lg
                            p-3
                          "
                        >

                          <div
                            className="
                              flex
                              items-center
                              gap-1.5
                            "
                          >

                            <ShieldAlert
                              size={15}
                              className="
                                text-red-400
                              "
                            />


                            <span
                              className="
                                text-xs
                                text-gray-400
                              "
                            >

                              Severe

                            </span>

                          </div>


                          <p
                            className="
                              text-xl
                              font-bold
                              text-red-400
                              mt-1
                            "
                          >

                            {
                              severityCounts
                                .severe
                            }

                          </p>

                        </div>


                        {/* MODERATE */}

                        <div
                          className="
                            bg-yellow-500/10
                            border
                            border-yellow-500/20
                            rounded-lg
                            p-3
                          "
                        >

                          <div
                            className="
                              flex
                              items-center
                              gap-1.5
                            "
                          >

                            <CircleAlert
                              size={15}
                              className="
                                text-yellow-400
                              "
                            />


                            <span
                              className="
                                text-xs
                                text-gray-400
                              "
                            >

                              Moderate

                            </span>

                          </div>


                          <p
                            className="
                              text-xl
                              font-bold
                              text-yellow-400
                              mt-1
                            "
                          >

                            {
                              severityCounts
                                .moderate
                            }

                          </p>

                        </div>


                        {/* MINOR */}

                        <div
                          className="
                            bg-green-500/10
                            border
                            border-green-500/20
                            rounded-lg
                            p-3
                          "
                        >

                          <div
                            className="
                              flex
                              items-center
                              gap-1.5
                            "
                          >

                            <CircleCheck
                              size={15}
                              className="
                                text-green-400
                              "
                            />


                            <span
                              className="
                                text-xs
                                text-gray-400
                              "
                            >

                              Minor

                            </span>

                          </div>


                          <p
                            className="
                              text-xl
                              font-bold
                              text-green-400
                              mt-1
                            "
                          >

                            {
                              severityCounts
                                .minor
                            }

                          </p>

                        </div>

                      </div>

                    )}

                  </div>


                  {/* ========================================= */}
                  {/* DETECTION DETAILS */}
                  {/* ========================================= */}

                  {detectionResult.has_pothole && (

                    <div
                      className="
                        bg-gray-950
                        border
                        border-gray-800
                        rounded-2xl
                        p-4
                      "
                    >

                      <div
                        className="
                          flex
                          items-center
                          justify-between
                          mb-3
                        "
                      >

                        <h3
                          className="
                            text-sm
                            font-semibold
                            text-gray-300
                            uppercase
                            tracking-wider
                          "
                        >

                          Detection Details

                        </h3>


                        <span
                          className="
                            text-xs
                            text-gray-500
                          "
                        >

                          Confidence

                        </span>

                      </div>


                      {/* ===================================== */}
                      {/* COMPACT SCROLLABLE LIST */}
                      {/* ===================================== */}

                      <div
                        className="
                          max-h-[270px]
                          overflow-y-auto
                          pr-1
                          space-y-1.5
                          scrollbar-thin
                          scrollbar-thumb-gray-700
                          scrollbar-track-transparent
                        "
                      >

                        {detectionResult.detections.map(
                          (
                            detection
                          ) => (

                            <div
                              key={
                                detection.id
                              }
                              className={`
                                flex
                                items-center
                                justify-between
                                gap-3
                                px-3
                                py-2.5
                                rounded-lg
                                border
                                ${getSeverityBg(
                                  detection.severity
                                )}
                              `}
                            >

                              {/* LEFT */}

                              <div
                                className="
                                  flex
                                  items-center
                                  gap-2
                                  min-w-0
                                "
                              >

                                <span
                                  className="
                                    text-xs
                                    font-bold
                                    text-gray-500
                                    w-7
                                  "
                                >

                                  #

                                  {
                                    detection.id
                                  }

                                </span>


                                {
                                  getSeverityIcon(
                                    detection.severity
                                  )
                                }


                                <span
                                  className={`
                                    text-sm
                                    font-semibold
                                    ${getSeverityColor(
                                      detection.severity
                                    )}
                                  `}
                                >

                                  {
                                    detection
                                      .severity
                                      .charAt(0)
                                      .toUpperCase() +
                                    detection
                                      .severity
                                      .slice(1)
                                  }

                                </span>

                              </div>


                              {/* RIGHT */}

                              <span
                                className="
                                  text-sm
                                  font-medium
                                  text-gray-300
                                "
                              >

                                {
                                  (
                                    detection
                                      .confidence *
                                    100
                                  ).toFixed(1)
                                }

                                %

                              </span>

                            </div>

                          )
                        )}

                    </div>

                  </div>

                )}

                  {/* ========================================= */}
                  {/* CRACK / ROAD DAMAGE DETECTION CARD */}
                  {/* ========================================= */}

                  <div className="bg-gray-950 border border-gray-800 rounded-2xl p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <ShieldAlert size={18} className="text-cyan-400" />
                        <h3 className="text-xs font-semibold text-gray-300 uppercase tracking-wider">
                          Additional Damage / Crack Detection
                        </h3>
                      </div>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                        {detectionResult?.crack_detection?.available ? "ACTIVE" : "STANDBY"}
                      </span>
                    </div>

                    <p className="text-xs text-gray-400 leading-relaxed">
                      {detectionResult?.crack_detection?.message ||
                        "Crack detection architecture is prepared. A separate model file (road_damage_model.pt) trained on the RDD2022 dataset is required to activate live crack detection."}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-medium text-gray-500 mr-1">Target Classes:</span>
                      {(detectionResult?.crack_detection?.target_classes || [
                        "Longitudinal Crack",
                        "Transverse Crack",
                        "Alligator Crack"
                      ]).map((cls) => (
                        <span key={cls} className="text-[10px] font-mono px-2 py-0.5 rounded bg-gray-900 text-gray-300 border border-gray-800">
                          {cls}
                        </span>
                      ))}
                    </div>

                    {detectionResult?.crack_detection?.detections && detectionResult.crack_detection.detections.length > 0 && (
                      <div className="mt-3 space-y-1.5 border-t border-gray-800 pt-3">
                        {detectionResult.crack_detection.detections.map((crack, idx) => (
                          <div key={idx} className="flex items-center justify-between text-xs px-2.5 py-1.5 bg-gray-900 rounded border border-gray-800">
                            <span className="font-semibold text-cyan-300">{crack.class_name}</span>
                            <span className="font-mono text-gray-400">{(crack.confidence * 100).toFixed(1)}%</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>


                  {/* ========================================= */}
                  {/* NO POTHOLES */}
                  {/* ========================================= */}

                  {!detectionResult.has_pothole && (

                    <div
                      className="
                        bg-green-950/30
                        border
                        border-green-500/30
                        rounded-2xl
                        p-5
                        flex
                        items-center
                        gap-3
                      "
                    >

                      <CheckCircle
                        className="
                          text-green-400
                        "
                        size={24}
                      />


                      <div>

                        <p
                          className="
                            text-green-400
                            font-semibold
                          "
                        >

                          No Potholes Detected

                        </p>


                        <p
                          className="
                            text-gray-500
                            text-sm
                            mt-1
                          "
                        >

                          No road damage was detected
                          in this image.

                        </p>

                      </div>

                    </div>

                  )}

                </>

              )}


              {/* =============================================== */}
              {/* GPS STATUS */}
              {/* =============================================== */}

              <div
                className={`
                  rounded-2xl
                  border
                  p-4
                  ${
                    gpsLocation
                      ? "bg-green-950/20 border-green-500/30"
                      : "bg-yellow-950/20 border-yellow-500/30"
                  }
                `}
              >

                {gpsLocation ? (

                  <>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <CheckCircle size={19} className="text-green-400" />
                        <span className="font-semibold text-green-400">
                          GPS: Active
                        </span>
                      </div>
                      {gpsLocation.source && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-green-500/20 text-green-300 uppercase">
                          {gpsLocation.source === "live" ? "Live GPS" : "EXIF GPS"}
                        </span>
                      )}
                    </div>


                    <div className="grid grid-cols-2 gap-3 mt-3">

                      <div>

                        <p className="text-xs text-gray-500">
                          Lat
                        </p>


                        <p className="text-sm font-mono font-medium mt-0.5">

                          {
                            gpsLocation
                              .latitude
                              .toFixed(6)
                          }

                        </p>

                      </div>


                      <div>

                        <p className="text-xs text-gray-500">
                          Lng
                        </p>


                        <p className="text-sm font-mono font-medium mt-0.5">

                          {
                            gpsLocation
                              .longitude
                              .toFixed(6)
                          }

                        </p>

                      </div>

                    </div>

                    <div className="flex items-center justify-between mt-3 text-xs text-gray-400 border-t border-gray-800/80 pt-2">
                      <span>
                        Accuracy: {gpsLocation.accuracy != null ? `±${gpsLocation.accuracy.toFixed(1)} m` : "Standard"}
                      </span>
                      <button
                        onClick={fetchDeviceLocation}
                        className="text-[11px] text-cyan-400 hover:underline"
                      >
                        Refresh GPS
                      </button>
                    </div>

                  </>

                ) : (

                  <>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <AlertTriangle size={19} className="text-yellow-400" />
                        <span className="font-semibold text-yellow-400">
                          GPS: Unavailable
                        </span>
                      </div>

                      <button
                        onClick={fetchDeviceLocation}
                        className="text-xs px-2.5 py-1 rounded bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/30 transition"
                      >
                        Retry GPS
                      </button>
                    </div>


                    <p className="text-gray-500 text-xs mt-2">
                      {gpsErrorMessage || "Location permission or GPS is currently disabled. Detection works normally, but GPS tagging requires location access."}
                    </p>

                  </>

                )}

              </div>


              {/* =============================================== */}
              {/* ADD TO MAP */}
              {/* =============================================== */}

              <button
                onClick={
                  addPotholeToMap
                }
                disabled={
                  !gpsLocation ||
                  !detectionResult?.has_pothole ||
                  !resultSrc ||
                  addingToMap ||
                  addedToMap
                }
                className={`
                  w-full
                  flex
                  items-center
                  justify-center
                  gap-2
                  px-5
                  py-3
                  rounded-xl
                  font-semibold
                  transition
                  ${
                    !gpsLocation ||
                    !detectionResult?.has_pothole ||
                    !resultSrc ||
                    addingToMap ||
                    addedToMap

                      ? "bg-gray-800 text-gray-500 cursor-not-allowed"

                      : "bg-blue-600 hover:bg-blue-500 text-white"
                  }
                `}
              >

                {addedToMap ? (

                  <>

                    <CheckCircle
                      size={19}
                    />

                    Added to Map

                  </>

                ) : (

                  <>

                    <MapPin
                      size={19}
                    />

                    {
                      addingToMap
                        ? "Adding to Map..."
                        : "Add Pothole Location to Map"
                    }

                  </>

                )}

              </button>


              {/* =============================================== */}
              {/* DOWNLOAD + RESET */}
              {/* =============================================== */}

              <div
                className="
                  grid
                  grid-cols-2
                  gap-3
                "
              >

                <button
                  onClick={
                    downloadImage
                  }
                  disabled={
                    !resultSrc
                  }
                  className="
                    flex
                    items-center
                    justify-center
                    gap-2
                    px-4
                    py-3
                    rounded-xl
                    bg-green-500
                    hover:bg-green-600
                    disabled:bg-gray-800
                    disabled:text-gray-500
                    disabled:cursor-not-allowed
                    font-semibold
                    transition
                  "
                >

                  <Download
                    size={18}
                  />

                  Download

                </button>


                <button
                  onClick={
                    reset
                  }
                  className="
                    flex
                    items-center
                    justify-center
                    gap-2
                    px-4
                    py-3
                    rounded-xl
                    bg-red-500
                    hover:bg-red-600
                    font-semibold
                    transition
                  "
                >

                  <RotateCcw
                    size={18}
                  />

                  Reset

                </button>

              </div>

            </div>

          </div>

        </div>

      )}

      {/* ================================================== */}
      {/* MANUAL POTHOLE REPORT MODAL */}
      {/* ================================================== */}

      {showManualReport && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-gray-950 border border-gray-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-gray-800 pb-3">
              <h3 className="text-lg font-bold text-cyan-400 flex items-center gap-2">
                <MapPin size={20} />
                Report Pothole (Manual)
              </h3>
              <button
                type="button"
                onClick={() => setShowManualReport(false)}
                className="text-gray-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleManualReportSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">
                  GPS Location
                </label>
                {gpsLocation ? (
                  <div className="p-2.5 rounded-lg bg-gray-900 border border-gray-800 text-xs font-mono text-green-400 flex items-center justify-between">
                    <span>{gpsLocation.latitude.toFixed(6)}, {gpsLocation.longitude.toFixed(6)}</span>
                    <span className="text-[10px] text-gray-500 uppercase">{gpsLocation.source || "Live"} GPS</span>
                  </div>
                ) : (
                  <div className="p-2.5 rounded-lg bg-yellow-950/30 border border-yellow-500/30 text-xs text-yellow-400 flex items-center justify-between">
                    <span>GPS not yet acquired</span>
                    <button type="button" onClick={fetchDeviceLocation} className="text-[10px] underline">
                      Refresh GPS
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1.5">
                  Severity Level
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["minor", "moderate", "severe"] as Severity[]).map((sev) => (
                    <button
                      type="button"
                      key={sev}
                      onClick={() => setManualSeverity(sev)}
                      className={`py-2 px-3 rounded-lg text-xs font-semibold uppercase tracking-wider border transition ${
                        manualSeverity === sev
                          ? sev === "severe"
                            ? "bg-red-500/20 border-red-500 text-red-400"
                            : sev === "moderate"
                            ? "bg-yellow-500/20 border-yellow-500 text-yellow-400"
                            : "bg-green-500/20 border-green-500 text-green-400"
                          : "bg-gray-900 border-gray-800 text-gray-400 hover:border-gray-700"
                      }`}
                    >
                      {sev}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">
                  Street Address / Location Landmark
                </label>
                <input
                  type="text"
                  value={manualStreet}
                  onChange={(e) => setManualStreet(e.target.value)}
                  placeholder="e.g. Near Dadar Station West"
                  className="w-full px-3 py-2 rounded-lg bg-gray-900 border border-gray-800 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <p className="text-[11px] text-gray-500 italic">
                Duplicate Protection: If another pothole exists within 20m of this location, your report will be added as a verified observation to the existing record.
              </p>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowManualReport(false)}
                  className="px-4 py-2 rounded-lg text-xs text-gray-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!gpsLocation || manualSubmitting}
                  className="px-5 py-2 rounded-lg text-xs font-semibold bg-cyan-500 hover:bg-cyan-400 text-black disabled:opacity-50"
                >
                  {manualSubmitting ? "Submitting..." : "Submit Pothole Report"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}