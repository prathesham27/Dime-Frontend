import { ChangeEvent, RefObject, useCallback, useEffect, useMemo, useRef, useState } from 'react';

export type InferenceInputSource = 'upload' | 'camera' | 'oak' | 'remote';

export interface InferenceStats {
  totalFrames: number;
  avgTime: number;
  anomalies: number;
  lastInferenceTime: number;
  totalAnomalies: number;
}

export interface AdvancedSettings {
  threshold: number;
  tileRows: number;
  tileCols: number;
  parallelTiles: boolean;
  skipFrames: number;
}

export interface LoadedModel {
  model_id: string;
  name: string;
  loaded_at: string;
  is_dummy: boolean;
  has_multi_roi: boolean;
}

export interface BackendVideoProcessingState {
  jobId: string;
  isProcessing: boolean;
  progress: number;
  currentFrame: number;
  totalFrames: number;
  totalAnomalies: number;
  status: 'idle' | 'uploaded' | 'processing' | 'completed' | 'error';
  message: string;
  websocket: WebSocket | null;
}

interface UploadedVideoInfo {
  jobId: string;
  fileName: string;
  fileSize: string;
  uploadedAt: string;
}

export interface InferenceModel {
  id: string;
  name?: string;
  display_name?: string;
  session_id?: string;
  rois_trained?: string[];
  has_motion?: boolean;
  has_anomaly?: boolean;
  [key: string]: unknown;
}

export interface InferencePrediction {
  is_anomaly?: boolean;
  [key: string]: unknown;
}

export interface BatchResult {
  success: boolean;
  file_name: string;
  inference_time?: number;
  anomalies?: number;
  error?: string;
}

interface UseInferenceOptions {
  backendUrl: string;
  inputSource: InferenceInputSource;
  isOakStreaming: boolean;
  remoteCameraActive: boolean;
  remoteCameraFrame: string | null;
  selectedROI: string | null;
  videoDimensions: { width: number; height: number };
  videoRef: RefObject<HTMLVideoElement | null>;
  oakStreamRef: RefObject<HTMLImageElement | null>;
  getVideoFile: () => File | null;
  onInputSourceChange: (source: InferenceInputSource) => void;
  onVideoLoaded: (file: File, url: string) => void;
  addTerminalLog: (message: string) => void;
}

const defaultAdvancedSettings: AdvancedSettings = {
  threshold: 0.5,
  tileRows: 2,
  tileCols: 2,
  parallelTiles: true,
  skipFrames: 0,
};

const initialBackendState: BackendVideoProcessingState = {
  jobId: '',
  isProcessing: false,
  progress: 0,
  currentFrame: 0,
  totalFrames: 0,
  totalAnomalies: 0,
  status: 'idle',
  message: '',
  websocket: null,
};

const toApiBase = (backendUrl: string) =>
  backendUrl.startsWith('http://') || backendUrl.startsWith('https://')
    ? backendUrl
    : `https://${backendUrl}`;

const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Invalid file result'));
        return;
      }
      resolve(result.split(',')[1] || '');
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

export function useInference({
  backendUrl,
  inputSource,
  isOakStreaming,
  remoteCameraActive,
  remoteCameraFrame,
  selectedROI,
  videoDimensions,
  videoRef,
  oakStreamRef,
  getVideoFile,
  onInputSourceChange,
  onVideoLoaded,
  addTerminalLog,
}: UseInferenceOptions) {
  const apiBase = useMemo(() => toApiBase(backendUrl), [backendUrl]);

  const [models, setModels] = useState<InferenceModel[]>([]);
  const [selectedModel, setSelectedModel] = useState<string>('');
  const [selectedModelType, setSelectedModelType] = useState<'motion' | 'anomaly' | ''>('');
  const [loadedModels, setLoadedModels] = useState<LoadedModel[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isRealtime, setIsRealtime] = useState(false);
  const [processedFrame, setProcessedFrame] = useState<string>('');
  const [inferenceStats, setInferenceStats] = useState<InferenceStats>({
    totalFrames: 0,
    avgTime: 0,
    anomalies: 0,
    lastInferenceTime: 0,
    totalAnomalies: 0,
  });
  const [predictions, setPredictions] = useState<InferencePrediction[]>([]);
  const [modelLoading, setModelLoading] = useState(false);
  const [connectionError, setConnectionError] = useState(false);
  const [advancedSettings, setAdvancedSettings] = useState<AdvancedSettings>(defaultAdvancedSettings);

  const [batchFiles, setBatchFiles] = useState<File[]>([]);
  const [batchResults, setBatchResults] = useState<BatchResult[]>([]);
  const [isBatchProcessing, setIsBatchProcessing] = useState(false);
  const [batchProcessingProgress, setBatchProcessingProgress] = useState(0);

  const [backendVideoProcessing, setBackendVideoProcessing] =
    useState<BackendVideoProcessingState>(initialBackendState);
  const [uploadedVideoInfo, setUploadedVideoInfo] = useState<UploadedVideoInfo | null>(null);
  const [unsupportedVideoFile, setUnsupportedVideoFile] = useState<File | null>(null);

  const inferenceIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const inferenceWebSocketRef = useRef<WebSocket | null>(null);
  const backendVideoWebSocketRef = useRef<WebSocket | null>(null);

  const selectedModelInfo = useMemo(
    () => models.find((m) => m.id === selectedModel),
    [models, selectedModel]
  );

  const isModelLoaded = useMemo(
    () => loadedModels.some((m) => m.model_id === selectedModel),
    [loadedModels, selectedModel]
  );

  const loadedModelInfo = useMemo(
    () => loadedModels.find((m) => m.model_id === selectedModel),
    [loadedModels, selectedModel]
  );

  const clearRealtimeHandles = useCallback(() => {
    if (inferenceIntervalRef.current) {
      clearInterval(inferenceIntervalRef.current);
      inferenceIntervalRef.current = null;
    }
    if (inferenceWebSocketRef.current) {
      inferenceWebSocketRef.current.close();
      inferenceWebSocketRef.current = null;
    }
  }, []);

  const fetchLoadedModels = useCallback(async () => {
    try {
      const response = await fetch(`${apiBase}/api/inference/models/loaded`);
      if (!response.ok) return;
      const data = await response.json();
      setLoadedModels(data.models || []);
    } catch {
      // keep silent; this is a best-effort refresh
    }
  }, [apiBase]);

  const loadModels = useCallback(async () => {
    try {
      setModelLoading(true);
      addTerminalLog('Loading available models...');
      const response = await fetch(`${apiBase}/api/inference/models`);
      if (!response.ok) {
        const error = await response.text();
        addTerminalLog(`❌ Failed to load models: ${error}`);
        return;
      }
      const data = await response.json();
      const nextModels = data.models || [];
      setModels(nextModels);
      if (nextModels.length > 0) {
        const first = nextModels[0];
        setSelectedModel(first.id);
        if (first.has_motion) setSelectedModelType('motion');
        else if (first.has_anomaly) setSelectedModelType('anomaly');
      }
      addTerminalLog(`✅ Loaded ${nextModels.length} trained models`);
      setConnectionError(false);
    } catch (error) {
      addTerminalLog(`❌ Error loading models: ${error}`);
      setConnectionError(true);
    } finally {
      setModelLoading(false);
    }
  }, [addTerminalLog, apiBase]);

  const loadSpecificModel = useCallback(
    async (modelId: string) => {
      try {
        setModelLoading(true);
        addTerminalLog(`Loading model: ${modelId}...`);
        const response = await fetch(`${apiBase}/api/inference/models/${modelId}/load`, {
          method: 'POST',
        });
        if (!response.ok) {
          const error = await response.text();
          addTerminalLog(`❌ Failed to load model: ${error}`);
          return false;
        }
        const data = await response.json();
        addTerminalLog(`✅ Model loaded: ${data.message}`);
        if (data.is_dummy) addTerminalLog('⚠ Using dummy inference (real model not available)');
        await fetchLoadedModels();
        return true;
      } catch (error) {
        addTerminalLog(`❌ Error loading model: ${error}`);
        setConnectionError(true);
        return false;
      } finally {
        setModelLoading(false);
      }
    },
    [addTerminalLog, apiBase, fetchLoadedModels]
  );

  const unloadModel = useCallback(
    async (modelId: string) => {
      try {
        const response = await fetch(`${apiBase}/api/inference/models/${modelId}/unload`, {
          method: 'POST',
        });
        if (!response.ok) return false;
        addTerminalLog(`✅ Model ${modelId} unloaded`);
        await fetchLoadedModels();
        return true;
      } catch (error) {
        addTerminalLog(`❌ Error unloading model: ${error}`);
        return false;
      }
    },
    [addTerminalLog, apiBase, fetchLoadedModels]
  );

  const captureCurrentFrameData = useCallback(async (): Promise<string | null> => {
    if (remoteCameraActive && remoteCameraFrame) {
      return remoteCameraFrame.startsWith('data:image')
        ? remoteCameraFrame
        : `data:image/jpeg;base64,${remoteCameraFrame}`;
    }

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    if (inputSource === 'oak' && isOakStreaming && oakStreamRef.current) {
      canvas.width = 1280;
      canvas.height = 720;
      ctx.drawImage(oakStreamRef.current, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', 0.8);
    }

    if (videoRef.current && videoRef.current.videoWidth > 0 && videoRef.current.videoHeight > 0) {
      canvas.width = 1280;
      canvas.height = 720;
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', 0.8);
    }

    canvas.width = videoDimensions.width;
    canvas.height = videoDimensions.height;
    return null;
  }, [
    inputSource,
    isOakStreaming,
    oakStreamRef,
    remoteCameraActive,
    remoteCameraFrame,
    videoDimensions.height,
    videoDimensions.width,
    videoRef,
  ]);

  const processFrame = useCallback(
    async (frameData?: string) => {
      if (!selectedModel) {
        addTerminalLog('❌ Please select a model first');
        return false;
      }

      const model = models.find((m) => m.id === selectedModel);
      if (!model) {
        addTerminalLog('❌ Selected model not found');
        return false;
      }

      if (!loadedModels.some((m) => m.model_id === selectedModel)) {
        addTerminalLog(`❌ Model ${selectedModel} is not loaded. Please click "Load Model" first.`);
        return false;
      }

      const base64Data = frameData || (await captureCurrentFrameData());
      if (!base64Data) {
        addTerminalLog('❌ No video source available');
        return false;
      }

      try {
        addTerminalLog('Sending frame for inference...');

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 30000);
        const response = await fetch(`${apiBase}/api/inference/process`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model_id: selectedModel,
            frame_data: base64Data,
            session_id: model.session_id,
            roi_id: selectedROI,
          }),
          signal: controller.signal,
        });
        clearTimeout(timeout);

        if (!response.ok) {
          const errorText = await response.text();
          addTerminalLog(`❌ Inference failed (${response.status}): ${errorText}`);
          return false;
        }

        const result = await response.json();
        setProcessedFrame(result.processed_frame || '');
        setPredictions(result.predictions || []);
        const newAnomalies =
          ((result.predictions as InferencePrediction[] | undefined)?.filter((p) => p.is_anomaly)
            .length ?? 0);
        setInferenceStats((prev) => ({
          ...prev,
          totalFrames: prev.totalFrames + 1,
          avgTime:
            (prev.avgTime * prev.totalFrames + (result.inference_time || 0)) /
            (prev.totalFrames + 1),
          anomalies: newAnomalies,
          lastInferenceTime: result.inference_time || 0,
          totalAnomalies: prev.totalAnomalies + newAnomalies,
        }));
        addTerminalLog(`✅ ${result.message || 'Frame processed'}`);
        setConnectionError(false);
        return true;
      } catch (error) {
        addTerminalLog(`❌ Inference error: ${error}`);
        setConnectionError(true);
        return false;
      }
    },
    [
      addTerminalLog,
      apiBase,
      captureCurrentFrameData,
      loadedModels,
      models,
      selectedModel,
      selectedROI,
    ]
  );

  const processFrameWithRetry = useCallback(
    async (frameData?: string, retries = 2) => {
      for (let i = 0; i < retries; i += 1) {
        try {
          const success = await processFrame(frameData);
          if (success) return true;
        } catch {
          // retry on next iteration
        }
        if (i < retries - 1) {
          addTerminalLog(`⚠ Retry ${i + 1}/${retries} after error...`);
          await new Promise((resolve) => setTimeout(resolve, 1000 * (i + 1)));
        }
      }
      return false;
    },
    [addTerminalLog, processFrame]
  );

  const connectInferenceWebSocket = useCallback(() => {
    if (!selectedModel || typeof window === 'undefined') return;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${backendUrl}/api/inference/ws/${selectedModel}`);
    ws.onopen = () => addTerminalLog('✅ Connected to inference WebSocket');
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type !== 'result') return;
        setProcessedFrame(data.processed_frame || '');
        setPredictions(data.predictions || []);
        const newAnomalies =
          ((data.predictions as InferencePrediction[] | undefined)?.filter((p) => p.is_anomaly)
            .length ?? 0);
        setInferenceStats((prev) => ({
          ...prev,
          totalFrames: prev.totalFrames + 1,
          avgTime:
            (prev.avgTime * prev.totalFrames + (data.inference_time || 0)) / (prev.totalFrames + 1),
          lastInferenceTime: data.inference_time || 0,
          anomalies: newAnomalies,
          totalAnomalies: prev.totalAnomalies + newAnomalies,
        }));
      } catch {
        // ignore malformed payloads
      }
    };
    ws.onerror = (error) => addTerminalLog(`❌ WebSocket error: ${error}`);
    ws.onclose = () => addTerminalLog('WebSocket disconnected');
    inferenceWebSocketRef.current = ws;
  }, [addTerminalLog, backendUrl, selectedModel]);

  const fetchLatestProcessedFrame = useCallback(
    async (jobId: string) => {
      try {
        const response = await fetch(`${apiBase}/api/inference/video-job/${jobId}/latest-frame`);
        if (!response.ok) return;
        const result = await response.json();
        if (!result.success || !result.processed_frame) return;
        setProcessedFrame(result.processed_frame);
        setInferenceStats((prev) => ({
          ...prev,
          totalFrames: result.current_frame || prev.totalFrames,
          anomalies: result.anomalies || 0,
          totalAnomalies: prev.totalAnomalies + (result.anomalies || 0),
        }));
      } catch {
        // best-effort polling
      }
    },
    [apiBase]
  );

  const connectToVideoWebSocket = useCallback(
    (jobId: string) => {
      if (typeof window === 'undefined') return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${backendUrl}/api/inference/video-stream/${jobId}`);
      ws.onopen = () => addTerminalLog('✅ Connected to video processing WebSocket');
      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'frame' && data.processed_frame) {
            setProcessedFrame(data.processed_frame);
            const frameAnomalies = data.anomalies || 0;
            setInferenceStats((prev) => ({
              ...prev,
              totalFrames: prev.totalFrames + 1,
              avgTime:
                (prev.avgTime * prev.totalFrames + (data.inference_time || 0)) / (prev.totalFrames + 1),
              lastInferenceTime: data.inference_time || 0,
              anomalies: frameAnomalies,
              totalAnomalies: prev.totalAnomalies + frameAnomalies,
            }));
          } else if (data.type === 'progress') {
            setBackendVideoProcessing((prev) => ({
              ...prev,
              progress: data.progress || 0,
              currentFrame: data.current_frame || prev.currentFrame,
              totalFrames: data.total_frames || prev.totalFrames,
              totalAnomalies: data.total_anomalies || prev.totalAnomalies,
              message: data.message || prev.message,
            }));
            fetchLatestProcessedFrame(jobId);
          } else if (data.type === 'completed') {
            addTerminalLog('🎉 Video processing completed!');
            setBackendVideoProcessing((prev) => ({
              ...prev,
              isProcessing: false,
              status: 'completed',
              progress: 100,
              message: data.message || 'Completed',
            }));
            setIsProcessing(false);
          } else if (data.type === 'error') {
            addTerminalLog(`❌ Video processing error: ${data.message}`);
            setBackendVideoProcessing((prev) => ({
              ...prev,
              isProcessing: false,
              status: 'error',
              message: data.message || 'Processing failed',
            }));
            setIsProcessing(false);
          }
        } catch {
          // ignore invalid payloads
        }
      };
      ws.onerror = () => addTerminalLog('❌ WebSocket connection error');
      ws.onclose = () => addTerminalLog('🔌 WebSocket disconnected');
      backendVideoWebSocketRef.current = ws;
      setBackendVideoProcessing((prev) => ({ ...prev, websocket: ws }));
    },
    [addTerminalLog, backendUrl, fetchLatestProcessedFrame]
  );

  const processVideoOnBackend = useCallback(
    async (file: File, startInference = false) => {
      if (!selectedModel) {
        addTerminalLog('❌ Please select a model first');
        return null;
      }
      try {
        addTerminalLog(`📤 Uploading video to backend: ${file.name}`);
        const formData = new FormData();
        formData.append('model_id', selectedModel);
        formData.append('video', file);
        formData.append('session_id', selectedModelInfo?.session_id || '');
        formData.append('video_name', file.name);
        formData.append('start_inference', String(startInference));

        const response = await fetch(`${apiBase}/api/inference/upload-video-only`, {
          method: 'POST',
          body: formData,
        });
        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(errorText);
        }
        const result = await response.json();
        if (startInference) {
          setBackendVideoProcessing((prev) => ({
            ...prev,
            jobId: result.job_id,
            isProcessing: true,
            status: 'processing',
            message: result.message || 'Inference started',
          }));
          connectToVideoWebSocket(result.job_id);
          addTerminalLog(`✅ Video uploaded and inference started: ${result.job_id}`);
        } else {
          setUnsupportedVideoFile(file);
          setUploadedVideoInfo({
            jobId: result.job_id,
            fileName: file.name,
            fileSize: `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
            uploadedAt: new Date().toLocaleTimeString(),
          });
          setBackendVideoProcessing((prev) => ({
            ...prev,
            jobId: result.job_id,
            status: 'idle',
            message: 'Video uploaded. Ready to start inference.',
            isProcessing: false,
          }));
          addTerminalLog(`✅ Video uploaded successfully. Job ID: ${result.job_id}`);
        }
        return result.job_id as string;
      } catch (error) {
        addTerminalLog(`❌ Error: ${error}`);
        setBackendVideoProcessing((prev) => ({
          ...prev,
          status: 'error',
          isProcessing: false,
          message: `Error: ${error}`,
        }));
        return null;
      }
    },
    [addTerminalLog, apiBase, connectToVideoWebSocket, selectedModel, selectedModelInfo?.session_id]
  );

  const startInferenceOnUploadedVideo = useCallback(async () => {
    const jobId = backendVideoProcessing.jobId || uploadedVideoInfo?.jobId;
    if (!jobId || !selectedModel) {
      addTerminalLog('❌ No video uploaded or model selected');
      return false;
    }
    try {
      addTerminalLog('🚀 Starting inference on uploaded video...');
      setIsProcessing(true);
      const response = await fetch(`${apiBase}/api/inference/start-video-inference/${jobId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model_id: selectedModel,
          session_id: selectedModelInfo?.session_id || '',
          threshold: advancedSettings.threshold,
          tile_rows: advancedSettings.tileRows,
          tile_cols: advancedSettings.tileCols,
          parallel_tiles: advancedSettings.parallelTiles,
          skip_frames: advancedSettings.skipFrames,
        }),
      });
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText);
      }
      setBackendVideoProcessing((prev) => ({
        ...prev,
        jobId,
        isProcessing: true,
        status: 'processing',
        message: 'Inference started. Processing frames...',
      }));
      setUploadedVideoInfo(null);
      setUnsupportedVideoFile(null);
      connectToVideoWebSocket(jobId);
      addTerminalLog('✅ Inference started successfully');
      return true;
    } catch (error) {
      setIsProcessing(false);
      addTerminalLog(`❌ Error: ${error}`);
      return false;
    }
  }, [
    addTerminalLog,
    advancedSettings.parallelTiles,
    advancedSettings.skipFrames,
    advancedSettings.threshold,
    advancedSettings.tileCols,
    advancedSettings.tileRows,
    apiBase,
    backendVideoProcessing.jobId,
    connectToVideoWebSocket,
    selectedModel,
    selectedModelInfo?.session_id,
    uploadedVideoInfo?.jobId,
  ]);

  const cancelBackendVideoProcessing = useCallback(async () => {
    if (backendVideoProcessing.jobId) {
      try {
        await fetch(`${apiBase}/api/inference/video-job/${backendVideoProcessing.jobId}`, {
          method: 'DELETE',
        });
        addTerminalLog('⏹️ Backend video processing cancelled');
      } catch {
        // ignored
      }
    }
    setBackendVideoProcessing(initialBackendState);
    setUploadedVideoInfo(null);
    setUnsupportedVideoFile(null);
    setIsProcessing(false);
  }, [addTerminalLog, apiBase, backendVideoProcessing.jobId]);

  const stopInference = useCallback(async () => {
    clearRealtimeHandles();
    if (backendVideoWebSocketRef.current) {
      backendVideoWebSocketRef.current.close();
      backendVideoWebSocketRef.current = null;
    }
    if (backendVideoProcessing.isProcessing) {
      await cancelBackendVideoProcessing();
    }
    setIsProcessing(false);
    addTerminalLog('⏹️ Stopped inference processing');
  }, [addTerminalLog, backendVideoProcessing.isProcessing, cancelBackendVideoProcessing, clearRealtimeHandles]);

  const toggleRealtimeInference = useCallback(async () => {
    if (isProcessing) {
      await stopInference();
      return;
    }

    if (!selectedModel) {
      addTerminalLog('❌ Please select a model first');
      return;
    }

    setIsProcessing(true);
    const videoFile = getVideoFile();

    if (videoFile && !isRealtime) {
      if (
        backendVideoProcessing.status === 'uploaded' &&
        (backendVideoProcessing.jobId || uploadedVideoInfo?.jobId)
      ) {
        const started = await startInferenceOnUploadedVideo();
        if (!started) setIsProcessing(false);
        return;
      }
      addTerminalLog('🚀 Starting backend video processing...');
      const jobId = await processVideoOnBackend(videoFile, true);
      if (!jobId) setIsProcessing(false);
      return;
    }

    if (videoFile && isRealtime) {
      addTerminalLog('🎬 Starting real-time video processing...');
      if (videoRef.current) {
        await videoRef.current.play().catch(() => undefined);
      }
      inferenceIntervalRef.current = setInterval(() => {
        if (!videoRef.current || videoRef.current.paused || videoRef.current.ended) {
          if (inferenceIntervalRef.current) {
            clearInterval(inferenceIntervalRef.current);
            inferenceIntervalRef.current = null;
          }
          setIsProcessing(false);
          return;
        }
        processFrameWithRetry();
      }, 1000 / 30);
      return;
    }

    if (isRealtime && (inputSource === 'camera' || inputSource === 'oak' || inputSource === 'remote')) {
      if (inputSource === 'oak' && isOakStreaming) {
        connectInferenceWebSocket();
      } else {
        inferenceIntervalRef.current = setInterval(() => {
          processFrameWithRetry();
        }, 500);
      }
      addTerminalLog('Started real-time inference');
      return;
    }

    await processFrameWithRetry();
    setIsProcessing(false);
  }, [
    addTerminalLog,
    connectInferenceWebSocket,
    getVideoFile,
    inputSource,
    isOakStreaming,
    isProcessing,
    isRealtime,
    processFrameWithRetry,
    processVideoOnBackend,
    selectedModel,
    startInferenceOnUploadedVideo,
    stopInference,
    backendVideoProcessing.status,
    backendVideoProcessing.jobId,
    uploadedVideoInfo?.jobId,
    videoRef,
  ]);

  const processBatch = useCallback(async () => {
    if (!selectedModel || batchFiles.length === 0) {
      addTerminalLog('❌ Please select a model and upload files');
      return;
    }
    const model = models.find((m) => m.id === selectedModel);
    if (!model) {
      addTerminalLog('❌ Selected model not found');
      return;
    }

    setIsBatchProcessing(true);
    setBatchProcessingProgress(0);
    const results: BatchResult[] = [];

    for (let i = 0; i < batchFiles.length; i += 1) {
      const file = batchFiles[i];
      addTerminalLog(`Processing file ${i + 1}/${batchFiles.length}: ${file.name}`);
      try {
        const base64Data = await fileToBase64(file);
        const response = await fetch(`${apiBase}/api/inference/process`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model_id: selectedModel,
            frame_data: `data:image/jpeg;base64,${base64Data}`,
            session_id: model.session_id,
            roi_id: selectedROI,
          }),
        });
        if (!response.ok) {
          const errorText = await response.text();
          results.push({ success: false, error: errorText, file_name: file.name });
        } else {
          const result = await response.json();
          setProcessedFrame(result.processed_frame || '');
          const newAnomalies =
            ((result.predictions as InferencePrediction[] | undefined)?.filter((p) => p.is_anomaly)
              .length ?? 0);
          setInferenceStats((prev) => ({
            ...prev,
            totalFrames: prev.totalFrames + 1,
            avgTime:
              (prev.avgTime * prev.totalFrames + (result.inference_time || 0)) /
              (prev.totalFrames + 1),
            anomalies: newAnomalies,
            lastInferenceTime: result.inference_time || 0,
            totalAnomalies: prev.totalAnomalies + newAnomalies,
          }));
          setPredictions(result.predictions || []);
          results.push({
            success: true,
            inference_time: result.inference_time,
            anomalies: newAnomalies,
            file_name: file.name,
          });
        }
      } catch (error) {
        results.push({ success: false, error: String(error), file_name: file.name });
      }
      setBatchProcessingProgress(((i + 1) / batchFiles.length) * 100);
    }

    setBatchResults(results);
    setIsBatchProcessing(false);
    addTerminalLog(
      `Batch processing completed. Processed ${results.filter((r) => r.success).length} of ${batchFiles.length} files.`
    );
  }, [addTerminalLog, apiBase, batchFiles, models, selectedModel, selectedROI]);

  const handleBatchFileUpload = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(event.target.files || []);
      setBatchFiles(files);
      addTerminalLog(`✅ Selected ${files.length} files for batch processing`);
    },
    [addTerminalLog]
  );

  const canBrowserPlayVideo = useCallback((file: File): Promise<boolean> => {
    return new Promise((resolve) => {
      const video = document.createElement('video');
      const url = URL.createObjectURL(file);
      video.oncanplay = () => {
        URL.revokeObjectURL(url);
        resolve(true);
      };
      video.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(false);
      };
      video.src = url;
      setTimeout(() => {
        URL.revokeObjectURL(url);
        resolve(false);
      }, 3000);
    });
  }, []);

  const handleInferenceVideoUpload = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      addTerminalLog(`📤 Uploading video: ${file.name}`);
      if (!file.type.startsWith('video/') && !file.name.match(/\.(mp4|avi|mov|mkv|webm|flv|wmv)$/i)) {
        addTerminalLog('❌ Please upload a valid video file');
        return;
      }

      const url = URL.createObjectURL(file);
      onVideoLoaded(file, url);
      onInputSourceChange('upload');

      const canPlay = await canBrowserPlayVideo(file);
      if (canPlay) {
        if (isRealtime) {
          addTerminalLog(`✅ Video uploaded for real-time processing: ${file.name}`);
        } else {
          addTerminalLog(`✅ Video uploaded. Use "Upload for Backend Processing" to start server pipeline.`);
          setUnsupportedVideoFile(file);
          setBackendVideoProcessing((prev) => ({
            ...prev,
            status: 'uploaded',
            message: 'Video selected. Ready for backend upload.',
          }));
        }
      } else {
        addTerminalLog('⚠️ Video format not supported by browser. Using backend processing...');
        setUnsupportedVideoFile(file);
        await processVideoOnBackend(file, false);
      }
    },
    [
      addTerminalLog,
      canBrowserPlayVideo,
      isRealtime,
      onInputSourceChange,
      onVideoLoaded,
      processVideoOnBackend,
    ]
  );

  // Poll latest frame while backend processing is active
  useEffect(() => {
    if (!backendVideoProcessing.isProcessing || backendVideoProcessing.status !== 'processing') return;
    const pollId = setInterval(() => {
      if (backendVideoProcessing.jobId) fetchLatestProcessedFrame(backendVideoProcessing.jobId);
    }, 500);
    return () => clearInterval(pollId);
  }, [
    backendVideoProcessing.isProcessing,
    backendVideoProcessing.jobId,
    backendVideoProcessing.status,
    fetchLatestProcessedFrame,
  ]);

  // Cleanup all resources
  useEffect(() => {
    return () => {
      if (inferenceIntervalRef.current) clearInterval(inferenceIntervalRef.current);
      if (inferenceWebSocketRef.current) inferenceWebSocketRef.current.close();
      if (backendVideoWebSocketRef.current) backendVideoWebSocketRef.current.close();
    };
  }, []);

  return {
    models,
    selectedModel,
    setSelectedModel,
    selectedModelType,
    setSelectedModelType,
    loadedModels,
    isModelLoaded,
    loadedModelInfo,
    selectedModelInfo,
    modelLoading,
    connectionError,
    isProcessing,
    isRealtime,
    setIsRealtime,
    processedFrame,
    setProcessedFrame,
    inferenceStats,
    predictions,
    advancedSettings,
    setAdvancedSettings,
    batchFiles,
    batchResults,
    isBatchProcessing,
    batchProcessingProgress,
    backendVideoProcessing,
    uploadedVideoInfo,
    unsupportedVideoFile,
    loadModels,
    fetchLoadedModels,
    loadSpecificModel,
    unloadModel,
    processFrameWithRetry,
    toggleRealtimeInference,
    stopInference,
    processBatch,
    handleBatchFileUpload,
    processVideoOnBackend,
    startInferenceOnUploadedVideo,
    cancelBackendVideoProcessing,
    handleInferenceVideoUpload,
  };
}
