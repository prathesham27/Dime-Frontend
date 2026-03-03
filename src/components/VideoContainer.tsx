"use client";
import { useState } from "react";
import TrainingPage from "./Train";
import InferenceClientPage from "./Infer";


export default function VideoContainer() {
  const [mode, setMode] = useState<"training" | "inference">("training");

  // Shared state between Training and Inference
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string>("");
  const [processedFeed, setProcessedFeed] = useState<string | null>(null);

  return (
    <div className="w-full max-w-6xl mx-auto p-6 border rounded-lg shadow-md bg-neutral-900 text-white">
      {/* Mode Switch */}
      <div className="flex gap-4 mb-6">
        <button
          onClick={() => setMode("training")}
          className={`px-4 py-2 rounded ${mode === "training" ? "bg-blue-600 text-white" : "bg-gray-700"
            }`}
        >
          Training
        </button>
        <button
          onClick={() => setMode("inference")}
          className={`px-4 py-2 rounded ${mode === "inference" ? "bg-green-600 text-white" : "bg-gray-700"
            }`}
        >
          Inference
        </button>
      </div>

      {/* Render selected mode */}
      {mode === "training" && (
        <TrainingPage
          videoFile={videoFile}
          setVideoFile={setVideoFile}
          videoUrl={videoUrl}
          setVideoUrl={setVideoUrl}
          setProcessedFeed={setProcessedFeed}
          switchToInference={() => setMode("inference")}
        />
      )}

      {mode === "inference" && (
        <InferenceClientPage
          videoFile={videoFile}
          videoUrl={videoUrl}
          processedFeed={processedFeed}
        />
      )}
    </div>
  );
}