'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Activity,
  Settings,
  Maximize2,
  Play,
  Pause,
  Upload,
  SkipBack,
  SkipForward,
  Volume2,
  Monitor,
  Wifi,
  Bug,
  Settings2,
  X,
  Smartphone,
  QrCode,
  Terminal,
  Copy,
  Trash2,
  CheckCircle,
  XCircle,
  Activity as ActivityIcon,
  Check,
  AlertTriangle,
  Brain,
  Target,
  Video,
  Clock,
  Camera,
  HelpCircle
} from 'lucide-react';
import { AnimatePresence, motion } from "framer-motion";
import { QRCodeCanvas } from 'qrcode.react';

// Components
import { InputSource } from '../../components/training/InputSource';
import { TrainingTypeControl } from '../../components/training/TrainingTypeControl';
import { RoiControl } from '../../components/training/RoiControl';
import { DebugControl } from '../../components/training/DebugControl';
import { RecordingSettings } from '../../components/training/RecordingSettings';
import Header from '@/components/Header';

// Types
interface Point { x: number; y: number; }
type TrainingType = 'anomaly' | 'sequential' | 'motion';
interface ROI {
  id: string;
  type: 'rectangle' | 'polygon';
  points: Point[];
  label: string;
  color: string;
  training: TrainingType[];
}
interface RemoteCameraSession {
  sessionId: string;
  connected: boolean;
  lastFrameTime: number;
  frameCount: number;
  deviceInfo?: string;
}

export default function TrainingPage() {
  const [showInstructions, setShowInstructions] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);
  const [activeMobileTab, setActiveMobileTab] = useState<'input' | 'roi' | 'settings' | 'training'>('input');
  // --- State Management ---
  const [inputSource, setInputSource] = useState<'upload' | 'camera' | 'oak' | 'remote'>('upload');
  const [trainingTypes, setTrainingTypes] = useState({ anomaly: true, sequential: false, motion: false });
  const [roiTool, setRoiTool] = useState<'select' | 'rectangle' | 'polygon'>('select');

  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [hoveredROI, setHoveredROI] = useState<string | null>(null);
  const [editingROI, setEditingROI] = useState<string | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [remainingTime, setRemainingTime] = useState(0);
  const [captureCount, setCaptureCount] = useState(0);

  const [rois, setRois] = useState<ROI[]>([]);
  const [currentROI, setCurrentROI] = useState<ROI | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [selectedROI, setSelectedROI] = useState<string | null>(null);
  const [pendingROI, setPendingROI] = useState<ROI | null>(null);
  const [showRoiTypeModal, setShowRoiTypeModal] = useState(false);

  const [frameRate, setFrameRate] = useState(30);
  const [recordingDuration, setRecordingDuration] = useState(1);
  const [sessionName, setSessionName] = useState(`session_${Date.now()}`);

  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [showTerminal, setShowTerminal] = useState(false);
  const [terminalLogs, setTerminalLogs] = useState<string[]>([]);

  const [videoDimensions, setVideoDimensions] = useState({ width: 1280, height: 720 });
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [lastSaveStatus, setLastSaveStatus] = useState('');
  const [backendConnected, setBackendConnected] = useState(false);
  const [recordingProgress, setRecordingProgress] = useState(0);
  // OAK & Remote Camera States
  const [isOakStreaming, setIsOakStreaming] = useState(false);
  const [remoteCameraStatus, setRemoteCameraStatus] = useState<'disconnected' | 'connecting' | 'connected'>('disconnected');
  const [remoteCameraFrame, setRemoteCameraFrame] = useState<string | null>(null);
  const [remoteCameraSession, setRemoteCameraSession] = useState<RemoteCameraSession | null>(null);
  const [showQRCode, setShowQRCode] = useState(false);

  // --- Refs ---
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const captureCanvasRef = useRef<HTMLCanvasElement>(null);
  const drawingContextRef = useRef<CanvasRenderingContext2D | null>(null);
  const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);

  const NEXT_PUBLIC_BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'localhost:8000';
  const roiColors = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#6366f1', '#06b6d4', '#f97316'];

  // --- Helpers ---
  const addTerminalLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setTerminalLogs(prev => [...prev, `[${timestamp}] ${message}`]);
  };

  const toggleDropdown = (id: string) => setOpenDropdown(openDropdown === id ? null : id);
  const closeDropdowns = () => setOpenDropdown(null);

  // --- Canvas Logic ---
  const updateCanvasDimensions = useCallback(() => {
    if (!containerRef.current || !canvasRef.current) return;
    const container = containerRef.current;
    const canvas = canvasRef.current;
    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;
    const aspectRatio = videoDimensions.width / videoDimensions.height;

    let width = containerWidth;
    let height = containerWidth / aspectRatio;
    if (height > containerHeight) {
      height = containerHeight;
      width = containerHeight * aspectRatio;
    }

    const newScale = Math.min(width / videoDimensions.width, height / videoDimensions.height);
    setScale(newScale);
    setOffset({
      x: (containerWidth - videoDimensions.width * newScale) / 2,
      y: (containerHeight - videoDimensions.height * newScale) / 2
    });
    canvas.width = containerWidth;
    canvas.height = containerHeight;
  }, [videoDimensions]);

  const drawCanvas = useCallback(() => {
    if (!canvasRef.current || !drawingContextRef.current) return;
    const ctx = drawingContextRef.current;
    ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);

    // Draw ROIs
    rois.forEach((roi, index) => {
      const isHovered = roi.id === hoveredROI;
      const isSelected = roi.id === selectedROI;
      const color = roiColors[index % roiColors.length];

      ctx.strokeStyle = color;
      ctx.lineWidth = (isSelected || isHovered) ? 4 : 2;

      if (roi.type === 'rectangle' && roi.points.length === 2) {
        const [p1, p2] = roi.points;
        const x = Math.min(p1.x, p2.x) * scale + offset.x;
        const y = Math.min(p1.y, p2.y) * scale + offset.y;
        const w = Math.abs(p2.x - p1.x) * scale;
        const h = Math.abs(p2.y - p1.y) * scale;

        ctx.fillStyle = isHovered ? `${color}60` : `${color}30`;
        ctx.fillRect(x, y, w, h);
        ctx.strokeRect(x, y, w, h);

        // Label background
        ctx.fillStyle = color;
        const label = roi.label || `ROI ${index + 1}`;
        const labelWidth = ctx.measureText(label).width + 10;
        ctx.fillRect(x, y - 20, labelWidth, 20);

        ctx.fillStyle = 'white';
        ctx.font = 'bold 12px Inter';
        ctx.fillText(label, x + 5, y - 6);
      } else if (roi.type === 'polygon' && roi.points.length >= 3) {
        ctx.beginPath();
        ctx.moveTo(roi.points[0].x * scale + offset.x, roi.points[0].y * scale + offset.y);
        roi.points.forEach(p => ctx.lineTo(p.x * scale + offset.x, p.y * scale + offset.y));
        ctx.closePath();
        ctx.fillStyle = isHovered ? `${color}60` : `${color}30`;
        ctx.fill();
        ctx.stroke();
      }
    });

    // Draw Current Drawing
    if (isDrawing && currentROI) {
      const color = roiColors[rois.length % roiColors.length];
      ctx.strokeStyle = color;
      ctx.setLineDash([5, 3]);
      if (currentROI.type === 'rectangle' && currentROI.points.length === 2) {
        const [p1, p2] = currentROI.points;
        ctx.strokeRect(
          Math.min(p1.x, p2.x) * scale + offset.x,
          Math.min(p1.y, p2.y) * scale + offset.y,
          Math.abs(p2.x - p1.x) * scale,
          Math.abs(p2.y - p1.y) * scale
        );
      } else if (currentROI.type === 'polygon' && currentROI.points.length > 0) {
        ctx.beginPath();
        ctx.moveTo(currentROI.points[0].x * scale + offset.x, currentROI.points[0].y * scale + offset.y);
        currentROI.points.forEach(p => ctx.lineTo(p.x * scale + offset.x, p.y * scale + offset.y));
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }
  }, [rois, currentROI, isDrawing, selectedROI, scale, offset, videoDimensions]);

  useEffect(() => {
    if (canvasRef.current) {
      drawingContextRef.current = canvasRef.current.getContext('2d');
    }
    updateCanvasDimensions();
    window.addEventListener('resize', updateCanvasDimensions);
    return () => window.removeEventListener('resize', updateCanvasDimensions);
  }, [updateCanvasDimensions]);

  useEffect(() => { drawCanvas(); }, [drawCanvas]);

  // --- Interaction Logic ---
  const getVideoCoords = (clientX: number, clientY: number): Point => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return {
      x: (clientX - rect.left - offset.x) / scale,
      y: (clientY - rect.top - offset.y) / scale
    };
  };

  const handleCanvasClick = (e: React.MouseEvent) => {
    const coords = getVideoCoords(e.clientX, e.clientY);
    if (roiTool === 'rectangle') {
      if (!isDrawing) {
        setCurrentROI({ id: `roi_${Date.now()}`, type: 'rectangle', points: [coords, coords], label: `ROI ${rois.length + 1}`, color: '', training: [] });
        setIsDrawing(true);
      } else {
        const finalROI = { ...currentROI!, points: [currentROI!.points[0], coords] };
        setPendingROI(finalROI);
        setShowRoiTypeModal(true);
        setIsDrawing(false);
        setCurrentROI(null);
      }
    } else if (roiTool === 'polygon') {
      if (!isDrawing) {
        setCurrentROI({ id: `roi_${Date.now()}`, type: 'polygon', points: [coords], label: `ROI ${rois.length + 1}`, color: '', training: [] });
        setIsDrawing(true);
      } else {
        const points = [...currentROI!.points, coords];
        if (points.length > 3) {
          const dist = Math.sqrt(Math.pow(points[0].x - coords.x, 2) + Math.pow(points[0].y - coords.y, 2));
          if (dist < 20) {
            points.pop();
            setPendingROI({ ...currentROI!, points });
            setShowRoiTypeModal(true);
            setIsDrawing(false);
            setCurrentROI(null);
            return;
          }
        }
        setCurrentROI({ ...currentROI!, points });
      }
    }
  };

  const isPointInROI = (point: Point, roi: ROI): boolean => {
    if (roi.type === 'rectangle' && roi.points.length === 2) {
      const [p1, p2] = roi.points;
      const minX = Math.min(p1.x, p2.x);
      const maxX = Math.max(p1.x, p2.x);
      const minY = Math.min(p1.y, p2.y);
      const maxY = Math.max(p1.y, p2.y);
      return point.x >= minX && point.x <= maxX && point.y >= minY && point.y <= maxY;
    }
    // Simple polygon check could be added here if needed
    return false;
  };

  const handleCanvasMouseMove = (e: React.MouseEvent) => {
    const coords = getVideoCoords(e.clientX, e.clientY);

    // Hover detection
    let foundHover = null;
    for (let i = rois.length - 1; i >= 0; i--) {
      if (isPointInROI(coords, rois[i])) {
        foundHover = rois[i].id;
        break;
      }
    }
    setHoveredROI(foundHover);

    if (!isDrawing || !currentROI) return;
    if (currentROI.type === 'rectangle') {
      setCurrentROI({ ...currentROI, points: [currentROI.points[0], coords] });
    }
  };

  // --- Actions ---
  const handleSourceChange = (source: 'upload' | 'camera' | 'oak' | 'remote') => {
    setInputSource(source);
    addTerminalLog(`Input source changed to: ${source}`);
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setVideoUrl(url);
      addTerminalLog(`Video uploaded: ${file.name}`);
      if (videoRef.current) {
        videoRef.current.src = url;
      }
    }
  };

  const handleVideoMetadata = () => {
    if (videoRef.current) {
      setVideoDimensions({
        width: videoRef.current.videoWidth,
        height: videoRef.current.videoHeight
      });
      setDuration(videoRef.current.duration);
      updateCanvasDimensions();
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
      setProgress((videoRef.current.currentTime / videoRef.current.duration) * 100);
    }
  };

  const togglePlay = async () => {
    if (videoRef.current) {
      try {
        if (isPlaying) {
          videoRef.current.pause();
        } else {
          await videoRef.current.play();
        }
        setIsPlaying(!isPlaying);
      } catch (err) {
        addTerminalLog(`Playback error: ${err}`);
      }
    }
  };

  const skipBack = () => {
    if (videoRef.current) {
      videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 5);
    }
  };

  const skipForward = () => {
    if (videoRef.current) {
      videoRef.current.currentTime = Math.min(videoRef.current.duration, videoRef.current.currentTime + 5);
    }
  };

  const deleteROI = (id: string) => {
    setRois(prev => prev.filter(r => r.id !== id));
    addTerminalLog(`ROI deleted: ${id}`);
    if (selectedROI === id) setSelectedROI(null);
  };

  const updateROI = (id: string, updates: Partial<ROI>) => {
    setRois(prev => prev.map(r => r.id === id ? { ...r, ...updates } : r));
  };

  const handleToggleTrainingType = (type: 'anomaly' | 'sequential' | 'motion') => {
    setTrainingTypes(prev => ({ ...prev, [type]: !prev[type] }));
  };

  const handleClearAllRois = () => {
    setRois([]);
    addTerminalLog('All ROIs cleared');
  };

  const startTraining = async () => {
    addTerminalLog('Starting AI training session...');
    // Logic for training...
  };

  const toggleRecording = () => {
    if (isRecording) {
      setIsRecording(false);
      if (recordingIntervalRef.current) clearInterval(recordingIntervalRef.current);
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      addTerminalLog('Recording stopped');
    } else {
      setIsRecording(true);
      setRemainingTime(recordingDuration);
      setCaptureCount(0);
      addTerminalLog(`Recording started for ${recordingDuration}s`);

      const timer = setInterval(() => {
        setRemainingTime(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            setIsRecording(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      recordingTimerRef.current = timer;
    }
  };
  // Backend connection functions
  const checkBackendConnection = async () => {
    try {
      const response = await fetch(`https://${NEXT_PUBLIC_BACKEND_URL}/api/health`);

      if (response.ok) {
        const data = await response.json();
        if (data.status === 'ok') {
          setBackendConnected(true);
          addTerminalLog(`✓ Backend connected: ${data.service} v${data.version}`);
          return true;
        }
      }
    } catch (error) {
      console.error('Main backend connection failed:', error);
    }

    try {
      const response = await fetch(`https://${NEXT_PUBLIC_BACKEND_URL}/api/health/`);
      if (response.ok) {
        const data = await response.json();
        if (data.status === 'ok') {
          setBackendConnected(true);
          addTerminalLog(`✓ Backend connected: ${data.service} v${data.version}`);
          return true;
        }
      }
    } catch (error) {
      console.error('Main backend connection failed (with slash):', error);
    }

    setBackendConnected(false);
    addTerminalLog('❌ Backend connection failed');
    return false;
  };

  const checkOakCameraConnection = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/health');
      if (response.ok) {
        const data = await response.json();
        return data.camera_running ? 'streaming' : 'idle';
      }
    } catch (error) {
      addTerminalLog('❌ OAK camera backend connection failed');
      console.error('OAK camera backend connection failed:', error);
    }
    return 'error';
  };
  return (

    <div className="min-h-screen bg-[#0F1115] text-neutral-200 font-sans selection:bg-[#0f172a]/30">
      <div className=" mx-auto ">

        <Header
          isMobile={isMobile}
          showMobileSidebar={showMobileSidebar}
          setShowMobileSidebar={setShowMobileSidebar}
          checkBackendConnection={checkBackendConnection}
          checkOakCameraConnection={checkOakCameraConnection}
        />
        {/* Main Display Container */}
        <div className="flex flex-col ">

          {/* Main Frame Area */}
          <div className="  flex items-center justify-center gap-4 p-4">
            {/* Frame Display Area */}
            <div className="w-[70vw] h-[76vh]  bg-[#0A0B0D] rounded-xl flex flex-col relative border border-white/10 shadow-xl group overflow-visible">

              {/* Enhanced Video Header */}
              <div className="h-14 bg-[#16181D]/80 backdrop-blur-md px-6 flex items-center justify-between border-b border-white/5 z-20 rounded-t-xl">
                <div className="flex items-center gap-4">
                  <div className="relative flex items-center justify-center">
                    <div className="w-2.5 h-2.5 rounded-full bg-blue-400 shadow-[0_0_8px_rgba(56,189,248,0.6)]" />
                    <div className="absolute w-4 h-4 rounded-full  opacity-20 bg-blue-400" />
                  </div>

                  <div className="flex flex-col leading-tight">
                    <span className="text-sm font-semibold text-neutral-100 tracking-tight capitalize">
                      {inputSource} Source • {Object.entries(trainingTypes).filter(([_, v]) => v).map(([k]) => k).join(', ')} Mode
                    </span>
                    <span className="text-[10px] text-neutral-500 font-mono uppercase tracking-widest">
                      Active Tool: {roiTool}
                    </span>
                  </div>
                </div>

                {/* Controls Group */}
                <div className="flex items-center gap-1">
                  <InputSource
                    currentSource={inputSource}
                    onSourceChange={handleSourceChange}
                    isOpen={openDropdown === 'source'}
                    onToggle={() => toggleDropdown('source')}
                    onClose={closeDropdowns}
                    fileInputRef={fileInputRef}

                  />
                  <TrainingTypeControl
                    trainingTypes={trainingTypes}
                    onToggleType={handleToggleTrainingType}
                    isOpen={openDropdown === 'type'}
                    onToggle={() => toggleDropdown('type')}
                    onClose={closeDropdowns}
                  />
                  <RoiControl
                    currentTool={roiTool}
                    onToolChange={setRoiTool}
                    isOpen={openDropdown === 'roi'}
                    onToggle={() => toggleDropdown('roi')}
                    onClose={closeDropdowns}
                    onClearAll={handleClearAllRois}
                  />

                  <div className="w-px h-4 bg-white/10 mx-1" />

                  <button
                    onClick={() => setActiveModal('recording')}
                    className="p-2 rounded-lg text-neutral-400 hover:bg-white/5 hover:text-white transition-colors"
                  >
                    <Settings2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setActiveModal('debug')}
                    className="p-2 rounded-lg text-neutral-400 hover:bg-white/5 hover:text-white transition-colors"
                  >
                    <Bug className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setShowTerminal(!showTerminal)}
                    className={`p-2 rounded-lg transition-colors ${showTerminal ? 'text-blue-400 bg-white/5' : 'text-neutral-400 hover:bg-white/5'}`}
                  >
                    <Terminal className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => { setShowInstructions(!showInstructions) }}
                    className={`p-2 rounded-lg transition-colors ${showInstructions ? 'text-blue-400 bg-white/5' : 'text-neutral-400 hover:bg-white/5'}`}
                  >
                    <HelpCircle className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Video Content Placeholder */}
              <div
                ref={containerRef}
                className="flex-1 flex items-center justify-center bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-[#1C1E24] to-[#0A0B0D]   relative overflow-hidden"
              >
                {inputSource === 'upload' && videoUrl && (
                  <video
                    ref={videoRef}
                    src={videoUrl}
                    className=" w-full h-full object-contain"
                    autoPlay
                    muted
                    loop
                    playsInline
                    onLoadedMetadata={handleVideoMetadata}
                    onTimeUpdate={handleTimeUpdate}
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                  />
                )}

                <div className="absolute inset-0 opacity-[0.03] pointer-events-none"
                  style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '40px 40px' }} />

                {/* Canvas for ROI drawing */}
                <canvas
                  ref={canvasRef}
                  onMouseDown={handleCanvasClick}
                  onMouseMove={handleCanvasMouseMove}
                  className="absolute w-full h-full  inset-0 z-10 cursor-crosshair"
                />

                {(!videoUrl && inputSource === 'upload') && (
                  <div className="flex flex-col items-center gap-4 text-neutral-600">
                    <div className="w-20 h-20 rounded-full border-2 border-dashed border-neutral-800 flex items-center justify-center">
                      <Upload className="w-8 h-8 opacity-20" />
                    </div>
                    <div className="text-center">
                      <p className="text-sm font-medium text-neutral-500">Upload Video to Start</p>
                      <p className="text-xs opacity-50 font-mono mt-1 uppercase tracking-widest">Supports MP4, MOV, AVI</p>
                    </div>
                  </div>
                )}

                {/* ROI Hover Details Overlay */}
                <AnimatePresence>
                  {hoveredROI && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="absolute z-30 bg-[#16181D]/95 backdrop-blur-md border border-white/10 rounded-xl p-3 shadow-xl pointer-events-auto"
                      style={{
                        left: (rois.find(r => r.id === hoveredROI)?.points[0].x || 0) * scale + offset.x + 0,
                        top: (rois.find(r => r.id === hoveredROI)?.points[0].y || 0) * scale + offset.y + 0,
                      }}
                    >
                      {(() => {
                        const roi = rois.find(r => r.id === hoveredROI);
                        if (!roi) return null;
                        return (
                          <div className="space-y-3 min-w-[175px]">
                            <div className="flex items-center justify-between gap-1">
                              <input
                                type="text"
                                value={roi.label}
                                onChange={(e) => updateROI(roi.id, { label: e.target.value })}
                                className="bg-white/5 border border-white/10 rounded px-2 py-1 text-sm font-bold text-white focus:outline-none focus:border-blue-500 w-full"
                              />
                              <button
                                onClick={() => deleteROI(roi.id)}
                                className="p-1.5 hover:bg-red-500/20 text-neutral-400 hover:text-red-400 rounded-lg transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>

                            <div className="space-y-2">
                              <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest">Training Types</p>
                              <div className="flex flex-wrap gap-1">
                                {['anomaly', 'sequential', 'motion'].map(type => (
                                  <button
                                    key={type}
                                    onClick={() => {
                                      const newTraining = roi.training.includes(type as TrainingType)
                                        ? roi.training.filter(t => t !== type)
                                        : [...roi.training, type as TrainingType];
                                      updateROI(roi.id, { training: newTraining });
                                    }}
                                    className={`px-2 py-1 rounded text-[10px] font-bold transition-all ${roi.training.includes(type as TrainingType)
                                      ? 'bg-blue-500 text-white'
                                      : 'bg-white/5 text-neutral-500 hover:bg-white/10'
                                      }`}
                                  >
                                    {type}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div className="pt-2 border-t border-white/5 flex justify-between items-center">
                              <span className="text-[10px] font-mono text-neutral-500">
                                {roi.points.length} Points • {roi.type}
                              </span>
                            </div>
                          </div>
                        );
                      })()}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Playback Controls Bar */}
              <div className="h-16 bg-[#16181D]/90 backdrop-blur-md border-t border-white/5 flex flex-col px-6 justify-center gap-1 rounded-b-xl">


                <div className="flex items-center justify-between mt-1">
                  <div className="flex items-center gap-6">
                    <div className="flex items-center gap-4">
                      {inputSource !== 'oak' && inputSource !== 'camera' && inputSource !== 'remote' && (
                        <>
                          <button
                            onClick={skipBack}
                            className="text-neutral-400 hover:text-white transition-colors"
                          >
                            <SkipBack className="w-4 h-4" />
                          </button>
                          <button
                            onClick={togglePlay}
                            className="w-8 h-8 bg-white text-black rounded-full flex items-center justify-center hover:scale-105 transition-transform"
                          >
                            {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
                          </button>
                          <button
                            onClick={skipForward}
                            className="text-neutral-400 hover:text-white transition-colors"
                          >
                            <SkipForward className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      <div className="flex items-center gap-3 text-[10px] font-mono text-neutral-500">
                        {/* Start Time */}
                        <span>{new Date(currentTime * 1000).toISOString().substr(14, 5)}</span>

                        {/* Slider (only when upload + not mobile) */}
                        {inputSource === 'upload' && !isMobile && (
                          <div className="w-50">
                            <input
                              type="range"
                              min="0"
                              max="100"
                              value={recordingProgress}
                              onChange={(e) => {
                                const value = parseInt(e.target.value);
                                setRecordingProgress(value);
                                if (videoRef.current && videoRef.current.duration) {
                                  videoRef.current.currentTime = (value / 100) * videoRef.current.duration;
                                }
                              }}
                              className="slider w-full h-1 bg-neutral-700 rounded appearance-none"
                            />
                          </div>
                        )}

                        {/* End Time */}
                        <span>{new Date(duration * 1000).toISOString().substr(14, 5)}</span>
                      </div>



                      {inputSource === 'upload' && !isMobile && (
                        <span className="text-xs text-neutral-400">
                          {Math.round(recordingProgress)}%
                        </span>
                      )}
                    </div>

                  </div>

                  <div className="flex items-center gap-4">
                    <button
                      onClick={toggleRecording}
                      className={`text-[11px] gap-2 p-2 bg-white/5 hover:bg-white/10 rounded-lg border border-white/5 transition-all group ${isRecording ? 'bg-red-500 text-white animate-pulse' : 'bg-white/10 text-white hover:bg-white/20'}`}
                    >
                      {isRecording ? `STOP REC (${remainingTime}s)` : 'START RECORDING'}
                    </button>

                  </div>
                </div>
              </div>
            </div>

            <AnimatePresence>
              {showInstructions && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  className="w-[40vw] bg-[#0A0B0D] h-[76vh] border border-white/10 rounded-xl shadow-xl flex flex-col"
                >
                  {/* Header */}
                  <div className="px-6 py-3 bg-[#16181D] rounded-t-xl border-b border-white/5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <HelpCircle className="w-4 h-4 text-blue-400" />
                      <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                        Instructions & Troubleshooting
                      </span>
                    </div>
                  </div>

                  {/* Scrollable Content */}
                  <div className="flex-1 pl-10 p-5 overflow-y-auto  text-xs space-y-1 custom-scrollbar">
                    <div className="space-y-3 text-sm text-zinc-400">
                      <ul className="space-y-3 list-decimal list-inside ">
                        <li>Select a trained model from the dropdown (auto-loads on selection)</li>
                        <li>For live inference: Choose input source (upload, camera, or Neuron camera)</li>
                        <li>For batch inference: Upload multiple images</li>
                        <li>Toggle real-time processing for live feeds (uses WebSocket for Neuron)</li>
                        <li>View original feed (left) vs processed feed (right)</li>
                      </ul>

                      <div className="grid grid-cols-1 gap-2 pt-4 border-t border-white/5">
                        <div className="flex items-center gap-3">
                          <div className="w-4 h-4 rounded border border-blue-500 flex items-center justify-center text-blue-500">
                            <Check size={10} />
                          </div>
                          <span>Blue border indicates active processing</span>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="w-4 h-4 rounded border border-red-500 flex items-center justify-center text-red-500">
                            <Check size={10} />
                          </div>
                          <span>Red annotations indicate detected anomalies</span>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="w-4 h-4 rounded border border-zinc-500 flex items-center justify-center text-zinc-500">
                            <Check size={10} />
                          </div>
                          <span>Use terminal for detailed logs and debugging</span>
                        </div>

                        <div className="flex items-center gap-3">
                          <AlertTriangle size={16} className="text-yellow-500" />
                          <span>Yellow indicator means dummy inference (real model not available)</span>
                        </div>

                        <div className="flex items-center gap-3">
                          <X size={16} className="text-red-500" />
                          <span>If no image appears: Check debug tools and connection</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  {/* Footer */}
                  {/* <div className="px-6 py-3 bg-[#16181D] border-t border-white/5 rounded-b-xl flex items-center justify-between">
                    <span className="text-[10px] text-neutral-500 font-mono">
                      Need more info? View <span className="text-blue-400 font-semibold">System Logs</span> in the terminal.
                    </span>
                    <button
                      onClick={() => setShowTerminal(true)}
                      className="px-3 py-1 text-xs font-semibold rounded bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 transition-colors"
                    >
                      Open Terminal
                    </button>
                  </div> */}
                  <div className="px-6 py-2 bg-[#16181D] border-t border-white/5 rounded-b-xl flex items-center justify-between">
                    <span className="text-[10px] text-neutral-500 font-mono">

                    </span>
                    <button
                      onClick={() => { setShowInstructions(false) }}
                      className="px-2 py-1 text-xs font-semibold rounded bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 transition-colors"
                    >
                      Close
                    </button>
                  </div>

                </motion.div>
              )}
            </AnimatePresence>
            {/* Terminal View */}
            <AnimatePresence>
              {showTerminal && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  className="w-[40vw] bg-[#0A0B0D] h-[76vh] border border-white/10 rounded-xl shadow-xl flex flex-col overflow-hidden"
                >
                  {/* Header */}
                  <div className="px-6 py-3 bg-[#16181D] border-b border-white/5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Terminal className="w-4 h-4 text-blue-400" />
                      <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                        System Logs
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setTerminalLogs([])}
                        className="p-1.5 hover:bg-white/5 rounded text-neutral-500 hover:text-red-400 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(terminalLogs.join('\n'));
                          addTerminalLog('Logs copied to clipboard');
                        }}
                        className="p-1.5 hover:bg-white/5 rounded text-neutral-500 hover:text-blue-400 transition-colors"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Scrollable Logs */}
                  <div className="flex-1 p-6 overflow-y-auto font-mono text-xs space-y-1 custom-scrollbar">
                    {terminalLogs.map((log, i) => (
                      <div key={i} className="text-neutral-400">
                        <span className="text-blue-500/50 mr-2">›</span>
                        {log}
                      </div>
                    ))}
                    {terminalLogs.length === 0 && (
                      <div className="text-neutral-600 italic">No logs available...</div>
                    )}
                  </div>

                  {/* Footer */}
                  <div className="px-6 py-3 bg-[#16181D] border-t border-white/5 rounded-b-xl flex items-center justify-between">
                    <span className="text-[10px] text-neutral-500 font-mono">
                      Terminal ready • {terminalLogs.length} entries
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

          </div>
        </div>
      </div>

      {/* Modals */}
      <RecordingSettings
        isOpen={activeModal === 'recording'}
        onClose={() => setActiveModal(null)}
        frameRate={frameRate}
        setFrameRate={setFrameRate}
        duration={recordingDuration}
        setDuration={setRecordingDuration}
      />
      <DebugControl
        isOpen={activeModal === 'debug'}
        onClose={() => setActiveModal(null)}
        onTestCapture={() => addTerminalLog('Test capture initiated...')}
        onCheckDatasets={() => addTerminalLog('Checking datasets...')}
        lastSaveStatus={lastSaveStatus}
      />

      {/* ROI Type Selection Modal */}
      <AnimatePresence>
        {showRoiTypeModal && pendingROI && (
          <div className="fixed inset-0 z-40 flex items-center justify-center">

            {/* Softer Overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowRoiTypeModal(false)}
              className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
            />

            {/* Modal Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative bg-[#14161B] border border-white/5 rounded-xl shadow-xl w-full max-w-sm p-5 z-50"
            >
              {/* Header */}
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-base font-semibold text-white">
                  Select Training Type
                </h2>
              </div>

              {/* Training Options */}
              <div className="space-y-2">
                {[
                  {
                    type: "anomaly",
                    title: "Anomaly Training",
                    desc: "Detect anomalies in static images."
                  },
                  {
                    type: "sequential",
                    title: "Sequential Training",
                    desc: "Analyze temporal patterns."
                  },
                  {
                    type: "motion",
                    title: "Motion Tracking",
                    desc: "Track object movement."
                  }
                ].map(({ type, title, desc }) => (
                  <label
                    key={type}
                    className="flex items-center gap-3 p-2.5 rounded-lg border border-white/5 bg-white/[0.03] hover:bg-white/[0.06] transition-all cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      className="w-4 h-4 rounded border-white/10 bg-transparent text-blue-500 focus:ring-blue-500"
                      checked={pendingROI.training.includes(type as TrainingType)}
                      onChange={(e) => {
                        const newTraining = e.target.checked
                          ? [...pendingROI.training, type as TrainingType]
                          : pendingROI.training.filter(t => t !== type);
                        setPendingROI({ ...pendingROI, training: newTraining });
                      }}
                    />

                    <div>
                      <div className="text-sm font-semibold text-white">
                        {title}
                      </div>
                      <div className="text-[11px] text-neutral-400 leading-snug">
                        {desc}
                      </div>
                    </div>
                  </label>
                ))}
              </div>

              {/* Buttons */}
              <div className="flex gap-2 mt-6">
                <button
                  onClick={() => setShowRoiTypeModal(false)}
                  className="flex-1 py-2.5 text-sm rounded-lg bg-white/5 hover:bg-white/10 text-neutral-300 transition"
                >
                  Cancel
                </button>

                <button
                  onClick={() => {
                    setRois(prev => [
                      ...prev,
                      {
                        ...pendingROI,
                        color: roiColors[rois.length % roiColors.length]
                      }
                    ]);
                    addTerminalLog(
                      `ROI "${pendingROI.label}" created with ${pendingROI.training.join(', ')}`
                    );
                    setShowRoiTypeModal(false);
                    setPendingROI(null);
                  }}
                  className="flex-1 py-2.5 text-sm rounded-lg bg-blue-500 hover:bg-blue-600 text-white font-medium transition"
                >
                  Confirm
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept="video/*"
        onChange={handleVideoUpload}
      />
      {/* Global Footer Info */}
      <div className=" flex pt-2.5  bg-[#0F1115] border-t border-neutral-800/50 items-center justify-between px-2">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 text-neutral-500">
            <Target size={14} className="text-blue-500" />
            <span className="text-[10px] font-mono uppercase tracking-wider">ROIs:</span>
            <span className="text-[10px] font-mono text-neutral-300">{rois.length}</span>
          </div>
          <div className="flex items-center gap-2 text-neutral-500">
            <Video size={14} className="text-blue-500" />
            <span className="text-[10px] font-mono uppercase tracking-wider">FPS:</span>
            <span className="text-[10px] font-mono text-neutral-300">{frameRate}</span>
          </div>

          <div className="flex items-center gap-2 text-neutral-500">
            <Brain size={14} className="text-blue-500" />
            <span className="text-[10px] font-mono uppercase tracking-wider">Session:</span>
            <span className="text-[10px] font-mono text-neutral-300">{sessionName}</span>
          </div>
          <div className="flex items-center gap-2 text-neutral-500">
            <Clock size={14} className="text-cyan-500" />
            <span className="text-[10px] font-mono uppercase tracking-wider">Duration:</span>
            <span className="text-[10px] font-mono text-neutral-300">{recordingDuration}s</span>
          </div>
          <div className="flex items-center gap-2 text-neutral-500">
            <Camera size={14} className="text-yellow-500" />
            <span className="text-[10px] font-mono uppercase tracking-wider">Frames:</span>
            <span className="text-[10px] font-mono text-neutral-300">{captureCount}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-neutral-500">
          <span className="text-[10px] font-mono uppercase tracking-wider">Terminal:</span>

          <span className="text-[10px] font-mono text-neutral-300">{showTerminal ? 'ON' : 'OFF'}</span>

        </div>
      </div>


    </div >
  );
}
