import React, { useEffect, useRef } from "react";

interface AudioVisualizerProps {
  isRecording: boolean;
}

export const AudioVisualizer: React.FC<AudioVisualizerProps> = ({ isRecording }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let phase = 0;

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      const width = canvas.width;
      const height = canvas.height;
      const centerY = height / 2;

      ctx.lineWidth = 2;

      // Draw three wave phases to create depth
      for (let j = 0; j < 3; j++) {
        ctx.beginPath();
        const waveColor = j === 0 
          ? "rgba(99, 102, 241, 0.8)"  // Indigo
          : j === 1 
            ? "rgba(236, 72, 153, 0.5)" // Pink
            : "rgba(129, 140, 248, 0.3)"; // Light Blue

        ctx.strokeStyle = waveColor;

        const amplitude = isRecording ? (15 - j * 3) : 2; // Flat line if not recording
        const frequency = isRecording ? (0.015 + j * 0.005) : 0.01;
        const speed = isRecording ? (0.12 - j * 0.02) : 0.01;

        for (let x = 0; x < width; x++) {
          const y = centerY + Math.sin(x * frequency + phase) * amplitude * Math.sin(x * 0.005);
          if (x === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
      }

      phase += isRecording ? 0.08 : 0.01;
      animationRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isRecording]);

  return (
    <div className="flex flex-col items-center justify-center space-y-2 py-4">
      <canvas 
        ref={canvasRef} 
        width={350} 
        height={80} 
        className="bg-indigo-950/20 rounded-2xl border border-indigo-500/10 shadow-inner"
      />
      {isRecording && (
        <span className="text-[10px] font-semibold text-pink-400 tracking-widest uppercase animate-pulse">
          Listening... Speak Clearly
        </span>
      )}
    </div>
  );
};
