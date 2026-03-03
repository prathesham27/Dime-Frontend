'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Activity, Loader2, Play, Upload, Zap } from 'lucide-react';
import { ChangeEvent, Dispatch, SetStateAction } from 'react';
import { InferenceInputSource } from '@/hooks/useInference';

interface InferenceControlsDropdownProps {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  activeTab: 'live' | 'batch';
  setActiveTab: (tab: 'live' | 'batch') => void;
  inputSource: InferenceInputSource;
  videoFile: File | null;
  isRealtime: boolean;
  setIsRealtime: Dispatch<SetStateAction<boolean>>;
  selectedModel: string;
  isOakStreaming: boolean;
  modelLoading: boolean;
  connectionError: boolean;
  isProcessing: boolean;
  backendVideoStatus: 'idle' | 'uploaded' | 'processing' | 'completed' | 'error';
  backendVideoProgress: number;
  backendVideoMessage: string;
  uploadedJobId: string;
  onToggleRealtimeInference: () => void;
  onProcessSingleFrame: () => void;
  onUploadVideoForBackend: () => void;
  onStartUploadedVideoInference: () => void;
  onCancelBackendVideo: () => void;
  batchFiles: File[];
  isBatchProcessing: boolean;
  onBatchFilesSelected: (event: ChangeEvent<HTMLInputElement>) => void;
  onProcessBatch: () => void;
}

export default function InferenceControlsDropdown({
  open,
  onToggle,
  onClose,
  activeTab,
  setActiveTab,
  inputSource,
  videoFile,
  isRealtime,
  setIsRealtime,
  selectedModel,
  isOakStreaming,
  modelLoading,
  connectionError,
  isProcessing,
  backendVideoStatus,
  backendVideoProgress,
  backendVideoMessage,
  uploadedJobId,
  onToggleRealtimeInference,
  onProcessSingleFrame,
  onUploadVideoForBackend,
  onStartUploadedVideoInference,
  onCancelBackendVideo,
  batchFiles,
  isBatchProcessing,
  onBatchFilesSelected,
  onProcessBatch,
}: InferenceControlsDropdownProps) {
  const isLiveDisabled =
    !selectedModel || (inputSource === 'oak' && !isOakStreaming) || modelLoading || connectionError;

  return (
    <div className="relative inline-block">
      <button
        onClick={onToggle}
        className={`p-2 rounded-lg transition-all duration-200 relative group ${open ? 'bg-white/10 text-blue-400' : 'text-neutral-400 hover:bg-white/5 hover:text-white'
          }`}
        title="Inference Controls"
      >
        <Zap className="w-4 h-4" />
      </button>

      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={onClose} />
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="absolute right-0 top-full mt-2 w-72 bg-[#16181D] border border-white/10 rounded-xl shadow-2xl overflow-hidden z-50"
            >
              <div className="px-3 py-2 border-b border-white/10">
                <span className="text-sm font-semibold text-white">Inference Controls</span>
              </div>

              <div className="p-3 space-y-3">

                {videoFile && inputSource === 'upload' && (
                  <div className="p-2 rounded-md bg-neutral-800/50 border border-white/10">
                    <div className="flex items-center justify-between border-b border-white/10 pb-2">
                      <span className="text-xs text-neutral-300">Video Processing Options</span>
                    </div>

                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs text-neutral-300">Real-time Processing</span>
                      <button
                        onClick={() => setIsRealtime((prev) => !prev)}
                        className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors ${isRealtime ? 'bg-green-500' : 'bg-blue-500'
                          }`}
                        type="button"
                      >
                        <span
                          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition ${isRealtime ? 'translate-x-5.5' : 'translate-x-1'
                            }`}
                        />
                      </button>

                    </div>

                    {!isRealtime && (
                      <button
                        onClick={() => {
                          onUploadVideoForBackend();
                          onClose();
                        }}
                        className="mt-2 w-full py-1.5 rounded-md bg-blue-600 hover:bg-blue-700 text-xs font-medium"
                      >
                        <Upload className="w-3 h-3 inline mr-1" />
                        Upload for Backend
                      </button>
                    )}

                    {!isRealtime && backendVideoStatus === 'uploaded' && !!uploadedJobId && (
                      <div className="mt-2 p-2 rounded-md bg-black/30 border border-white/10 space-y-2">
                        <div className="text-[11px] text-neutral-300">
                          Uploaded Job: <span className="font-mono">{uploadedJobId}</span>
                        </div>
                        <button
                          onClick={onStartUploadedVideoInference}
                          className="w-full py-1.5 rounded-md bg-green-600 hover:bg-green-700 text-xs font-medium"
                        >
                          <Play className="w-3 h-3 inline mr-1" />
                          Start Uploaded Inference
                        </button>
                        <button
                          onClick={onCancelBackendVideo}
                          className="w-full py-1.5 rounded-md bg-neutral-700 hover:bg-neutral-600 text-xs font-medium"
                        >
                          Clear Uploaded Job
                        </button>
                      </div>
                    )}

                    {!isRealtime && backendVideoStatus === 'processing' && (
                      <div className="mt-2 p-2 rounded-md bg-black/30 border border-white/10">
                        <div className="flex items-center justify-between text-[11px] text-neutral-300">
                          <span>Backend Processing</span>
                          <span>{backendVideoProgress.toFixed(0)}%</span>
                        </div>
                        <div className="mt-1 h-1.5 rounded bg-neutral-700 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-blue-500 to-purple-500"
                            style={{ width: `${Math.max(0, Math.min(100, backendVideoProgress))}%` }}
                          />
                        </div>
                        {backendVideoMessage && (
                          <div className="mt-1 text-[10px] text-neutral-500">{backendVideoMessage}</div>
                        )}
                        <button
                          onClick={onCancelBackendVideo}
                          className="mt-2 w-full py-1.5 rounded-md bg-red-600 hover:bg-red-700 text-xs font-medium"
                        >
                          Stop Backend Processing
                        </button>
                      </div>
                    )}

                    {isRealtime && (
                      <div className="mt-2 p-2 rounded-md bg-green-500/10 border border-green-500/20">
                        <p className="text-xs text-green-500">
                          <strong>Real-time mode:</strong> Video will process frame-by-frame as it plays.
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'live' ? (
                  <div className="space-y-2">
                    <button
                      onClick={onToggleRealtimeInference}
                      disabled={isLiveDisabled}
                      className={`w-full py-2 rounded-md text-sm font-medium transition-colors ${isProcessing
                        ? 'bg-red-600 hover:bg-red-700'
                        : isLiveDisabled
                          ? 'bg-neutral-800 text-neutral-500 cursor-not-allowed'
                          : 'bg-[#171717] border border-[#2a2a2a] shadow-[0_4px_6px_-1px_rgba(0,0,0,0.4),0_2px_4px_-1px_rgba(0,0,0,0.3)] hover:bg-[#222] active:translate-y-[1px]'
                        }`}
                    >
                      {isProcessing ? (
                        <>
                          <span className="inline-block w-2 h-2 bg-white rounded-full mr-2 animate-pulse" />
                          Stop Inference
                        </>
                      ) : (
                        <>
                          <Play className="w-3 h-3 inline mr-1" />
                          Start Live Inference
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => {
                        onProcessSingleFrame();
                        onClose();
                      }}
                      disabled={!selectedModel || isProcessing || modelLoading || connectionError}
                      className="w-full py-2 rounded-md bg-blue-600 hover:bg-blue-700 text-xs font-medium disabled:bg-neutral-700 disabled:cursor-not-allowed"
                    >
                      Process Single Frame
                    </button>
                  </div>
                ) : (
                  <>
                    <div>
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={(event) => {
                          onBatchFilesSelected(event);
                          onClose();
                        }}
                        className="hidden"
                        id="inference-batch-upload"
                      />
                      <label
                        htmlFor="inference-batch-upload"
                        className="block w-full py-2 rounded-md bg-blue-600 hover:bg-blue-700 text-xs font-medium text-center cursor-pointer"
                      >
                        <Upload className="w-3 h-3 inline mr-1" />
                        Select Batch Files
                      </label>
                      {batchFiles.length > 0 && (
                        <div className="mt-2 text-[11px] text-neutral-400">
                          {batchFiles.length} file{batchFiles.length === 1 ? '' : 's'} selected
                        </div>
                      )}
                    </div>

                    <button
                      onClick={() => {
                        onProcessBatch();
                        onClose();
                      }}
                      disabled={!selectedModel || batchFiles.length === 0 || isBatchProcessing || modelLoading}
                      className={`w-full py-2 rounded-md text-xs font-medium transition-colors ${isBatchProcessing
                        ? 'bg-yellow-600 cursor-wait'
                        : !selectedModel || batchFiles.length === 0 || modelLoading
                          ? 'bg-neutral-700 cursor-not-allowed'
                          : 'bg-purple-600 hover:bg-purple-700'
                        }`}
                    >
                      {isBatchProcessing ? (
                        <>
                          <Loader2 className="w-3 h-3 inline mr-1 animate-spin" />
                          Processing Batch...
                        </>
                      ) : (
                        <>
                          <Activity className="w-3 h-3 inline mr-1" />
                          Start Batch Inference
                        </>
                      )}
                    </button>
                  </>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>


    </div>

  );
}
