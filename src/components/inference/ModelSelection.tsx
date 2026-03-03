'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Brain, Code, Copy, Download, Info, Loader2, Paperclip, PowerOff, RefreshCw, X } from 'lucide-react';
import { useState } from 'react';
import type { LoadedModel } from '@/hooks/useInference';

interface InferenceModelOption {
  id: string;
  name?: string;
  display_name?: string;
  session_id?: string;
  rois_trained?: string[];
  has_motion?: boolean;
  has_anomaly?: boolean;
}

interface InferenceModelDropdownProps {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  models: InferenceModelOption[];
  selectedModel: string;
  onSelectModel: (modelId: string) => void;
  selectedModelInfo: InferenceModelOption | undefined;
  isModelLoaded: boolean;
  loadedModelInfo: LoadedModel | undefined;
  modelLoading: boolean;
  onRefreshModels: () => void;
  onLoadModel: () => void;
  onUnloadModel: () => void;
  addTerminalLog?: (message: string) => void;
}

export default function InferenceModelDropdown({
  open,
  onToggle,
  onClose,
  models,
  selectedModel,
  onSelectModel,
  selectedModelInfo,
  isModelLoaded,
  loadedModelInfo,
  modelLoading,
  onRefreshModels,
  onLoadModel,
  onUnloadModel,
  addTerminalLog,
}: InferenceModelDropdownProps) {
  const [showDownloadPopup, setShowDownloadPopup] = useState(false);
  const [selectedModelForDownload, setSelectedModelForDownload] = useState<InferenceModelOption | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);

  const NEXT_PUBLIC_BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'localhost:8000';

  const terminalLog = (message: string) => {
    if (addTerminalLog) addTerminalLog(message);
  };

  const startModelDownload = async (modelToDownload?: InferenceModelOption | null) => {
    const model = modelToDownload ?? selectedModelForDownload;
    if (!model) return;

    try {
      setIsDownloading(true);
      terminalLog(`📥 Starting download for model: ${model.id}`);

      const protocol = window.location.protocol === 'https:' ? 'https:' : 'http:';
      const downloadUrl = `${protocol}//${NEXT_PUBLIC_BACKEND_URL}/api/inference/models/${model.id}/download`;

      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = `dime_model_${model.id}_${Date.now()}.zip`;
      document.body.appendChild(link);
      link.click();

      setTimeout(() => {
        document.body.removeChild(link);
        terminalLog(`✅ Download triggered for model: ${model.id}`);
        setDownloadProgress(100);
        setShowDownloadPopup(false);
        setIsDownloading(false);
      }, 1000);

      setTimeout(async () => {
        try {
          const response = await fetch(downloadUrl, { method: 'HEAD' });
          if (!response.ok) {
            terminalLog(`⚠️ Server returned ${response.status} ${response.statusText}`);
          }
        } catch (fetchError) {
          console.error('Download check failed:', fetchError);
        }
      }, 2000);
    } catch (error) {
      console.error('Error downloading model:', error);
      setIsDownloading(false);
    }
  };

  const downloadModel = async (modelId: string, modelInfo?: InferenceModelOption) => {
    try {
      const model = modelInfo ?? models.find((m) => m.id === modelId) ?? null;
      if (!model) return;

      setIsDownloading(true);
      setDownloadProgress(0);
      setSelectedModelForDownload(model);
      setShowDownloadPopup(true);
      void startModelDownload(model);
    } catch (error) {
      console.error('Error preparing download:', error);
      terminalLog(`❌ Error preparing download: ${error}`);
      setIsDownloading(false);
    }
  };

  const codeSnippet = `import cv2
import dime_v2

# Initialize detector
detector = dime_v2.create_detector(
    model_path="models",
    threshold=0.5,
)

# Process a single frame
frame = cv2.imread("test.png")
result = detector.process_frame(frame)

print(f"Anomaly score: {result['anomaly_score']:.3f}")
print(f"Processing time: {result['processing_time_ms']:.1f}ms")

coords = [list(map(int, a["bbox"])) for a in result["anomaly_areas"]]
print("Coordinates:", coords)

# Clean up when done
detector.cleanup()`;

  return (
    <div className="relative inline-block">
      <button
        onClick={onToggle}
        className={`p-2 rounded-lg transition-all duration-200 relative group ${open ? 'bg-white/10 text-blue-400' : 'text-neutral-400 hover:bg-white/5 hover:text-white'
          }`}
        title="Model Selection"
      >
        <Brain className="w-4 h-4" />
      </button>

      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={onClose} />
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="absolute right-0 top-full mt-2 w-72 bg-[#16181D] border border-white/10 rounded-xl shadow-2xl overflow-hidden z-50"
            >
              <div className="px-3 py-2 border-b border-white/10 flex items-center justify-between">
                <span className="text-sm font-semibold text-white">Model Selection</span>
                <button
                  onClick={onRefreshModels}
                  disabled={modelLoading}
                  className="p-1.5 rounded hover:bg-white/10 text-neutral-400 hover:text-white disabled:opacity-50"
                  title="Refresh Models"
                >
                  {modelLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                </button>
              </div>

              <div className="p-3 space-y-3">
                <div>
                  <label className="text-xs text-neutral-400 mb-1 block">Select Model</label>
                  <select
                    value={selectedModel}
                    onChange={(e) => {
                      onSelectModel(e.target.value);
                      onClose();
                    }}
                    className="w-full p-2 rounded-md text-xs bg-neutral-900 border border-white/10 text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="">Choose a trained model</option>
                    {models.map((model) => (
                      <option key={model.id} value={model.id}>
                        {model.display_name}
                      </option>
                    ))}
                  </select>
                  <div className="text-xs text-neutral-500 mt-1">
                    {models.length} trained model{models.length !== 1 ? 's' : ''} available
                  </div>
                </div>

                {selectedModelInfo && (
                  <div className="p-2 rounded-md border border-white/10 bg-black/20 space-y-1">
                    <div className="text-[11px] text-white font-medium truncate">
                      {selectedModelInfo.display_name || selectedModelInfo.name || selectedModelInfo.id}
                    </div>
                    <div className="text-[10px] text-neutral-400">
                      Trained on: {selectedModelInfo.session_id || 'unknown'}
                    </div>
                    <div className="text-[10px] text-neutral-400">
                      ROIs: {selectedModelInfo.rois_trained?.length || 0}
                    </div>
                    {loadedModelInfo?.is_dummy && (
                      <div className="text-[10px] text-yellow-400">Dummy mode active</div>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      onLoadModel();
                      onClose();
                    }}
                    disabled={!selectedModel || modelLoading}
                    className="flex-1 py-2.5 rounded bg-green-600/90 hover:bg-green-600 disabled:bg-neutral-700 disabled:cursor-not-allowed text-xs font-medium"
                  >
                    <Paperclip className="w-3 h-3 inline mr-1" />
                    Load Model
                  </button>


                </div>


                <div className="mt-3 flex space-x-2">
                  <button
                    onClick={() => downloadModel(selectedModel, selectedModelInfo)}
                    disabled={!selectedModelInfo}
                    className="flex-1 py-2 bg-purple-600 hover:bg-purple-700 rounded text-sm flex items-center justify-center disabled:bg-neutral-700 disabled:cursor-not-allowed"
                    title="Download Model"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Download Model
                  </button>
                </div>
                <div className="text-[11px] text-neutral-400 flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${isModelLoaded ? 'bg-green-500' : 'bg-yellow-500'}`} />
                  {isModelLoaded ? 'Model loaded' : 'Model not loaded'}
                </div>
              </div>

              {showDownloadPopup && selectedModelForDownload && (
                <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
                  <div className="bg-neutral-900 rounded-xl border border-neutral-800 max-w-2xl w-full max-h-[90vh] overflow-hidden">
                    <div className="p-6">
                      <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center">
                          <Download className="w-6 h-6 mr-3 text-purple-400" />
                          <h2 className="text-xl font-bold">Download Model</h2>
                        </div>
                        <button
                          onClick={() => {
                            setShowDownloadPopup(false);
                            setSelectedModelForDownload(null);
                            setIsDownloading(false);
                          }}
                          className="p-2 hover:bg-neutral-800 rounded"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>

                      <div className="space-y-6">
                        <div className="bg-neutral-800/50 p-4 rounded-lg">
                          <div className="flex space-x-3 pt-4 border-t border-neutral-800">
                            <button
                              onClick={() => void startModelDownload()}
                              className="flex-1 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 rounded-lg text-sm font-medium flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <Download className="w-4 h-4 mr-2" />
                              Download Model (.zip)
                            </button>
                            <a href="/dime_v2-2.2.0-py3-none-any.whl" download className="flex-1">
                              <button
                                className="w-full py-3 bg-gradient-to-r from-purple-600 to-pink-600
                                hover:from-purple-700 hover:to-pink-700 rounded-lg
                                text-sm font-medium flex items-center justify-center
                                disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                <Download className="w-4 h-4 mr-2" />
                                Download Library
                              </button>
                            </a>
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(codeSnippet);
                                terminalLog('✅ Code copied to clipboard');
                              }}
                              className="px-6 py-3 bg-neutral-800 hover:bg-neutral-700 rounded-lg text-sm font-medium flex items-center"
                            >
                              <Copy className="w-4 h-4 mr-2" />
                              Copy Code
                            </button>
                          </div>
                        </div>

                        <div>
                          <h3 className="text-lg font-bold mb-3 flex items-center">
                            <Code className="w-5 h-5 mr-2 text-blue-400" />
                            Usage Instructions
                          </h3>
                          <div className="bg-black rounded-lg p-4 font-mono text-sm overflow-x-auto">
                            <pre className="whitespace-pre-wrap text-green-400">{codeSnippet}</pre>
                          </div>
                        </div>

                        {isDownloading && (
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span>{downloadProgress}%</span>
                            </div>
                            <div className="w-full bg-neutral-800 rounded-full h-2" />
                          </div>
                        )}

                        <div className="text-xs text-neutral-500">
                          <div className="flex items-start">
                            <Info className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
