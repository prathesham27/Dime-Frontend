import {
  CheckCircle,
  XCircle,
  Maximize2,
  Activity,
  Video,
  InfoIcon,
  HelpCircle,
  X,
  AlertTriangle,
  Check
} from 'lucide-react';
import { motion, AnimatePresence } from "framer-motion";
import { useState } from 'react';
// import { InputSourceControl } from './trainingcontrols/InputSource';
// import { TrainingTypeControl } from './trainingcontrols/TrainingTypes';

// import WorkspaceToolbar from './Training/InputSource';
interface ContainerProps {
  isMobile: boolean;
  isOakStreaming: boolean;
  inputSource: "upload" | "camera" | "oak" | "remote";
  currentCameraStream: MediaStream | null;
  remoteCameraStatus: "disconnected" | "connecting" | "connected";
  isPlaying: boolean;
  videoFile: File | null;
  videoDimensions: {
    width: number;
    height: number;
  };
  handleInputSourceChange: (newSource: 'upload' | 'camera' | 'oak' | 'remote') => void;
}

const Modal = ({ isOpen, onClose, title, children }: { isOpen: boolean, onClose: () => void, title: string, children: React.ReactNode }) => (
  <AnimatePresence>
    {isOpen && (
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative bg-[#16181D] border border-white/10 rounded-2xl shadow-2xl  w-full max-w-lg shadow-2xl overflow-hidden"
        >
          <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between">
            <h3 className="text-lg font-bold text-white tracking-tight">{title}</h3>
            <button onClick={onClose} className="text-zinc-500 hover:text-white transition-colors">
              <X size={20} />
            </button>
          </div>
          <div className="p-6">
            {children}
          </div>
        </motion.div>
      </div>

    )}
  </AnimatePresence>
);
export default function MainContainer({ isMobile, isOakStreaming, currentCameraStream, remoteCameraStatus, videoDimensions, videoFile, isPlaying }: ContainerProps) {
  const [showInstructions, setShowInstructions] = useState(false);
  // const [backendExtractionMode, setBackendExtractionMode] = useState(true);
  const getStatusColor = () => {
    switch (inputSource) {
      case 'oak':
        return isOakStreaming ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]" : "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]";
      case 'camera':
        return currentCameraStream ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]" : "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]";
      case 'remote':
        if (remoteCameraStatus === 'connected') return "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]";
        if (remoteCameraStatus === 'connecting') return "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]";
        return "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]";
      case 'upload':
        return isPlaying ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]" : "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]";
      default:
        return "bg-neutral-500";
    }
  };
  const [inputSource, setInputSource] = useState('upload');
  const [trainingType, setTrainingType] = useState('anomaly');
  const [roiTool, setRoiTool] = useState('select');

  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  const toggleDropdown = (id: string) => setOpenDropdown(openDropdown === id ? null : id);
  const closeDropdowns = () => setOpenDropdown(null);
  return (
    <div className={`grid ${isMobile ? 'col-span-1' : ''}`}>
      <div className="w-full px-4 sm:px-6 pb-10">
        {/* Layout Container */}
        <div className="flex flex-col lg:flex-row gap-6">
          <div className="flex-1">
            <div className="w-full aspect-video bg-[#0A0B0D] rounded-2xl overflow-hidden flex flex-col relative border border-white/10 shadow-2xl group">
              <div className="h-12 sm:h-14 bg-[#16181D]/80 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between border-b border-white/5 z-10">

                <div className="flex items-center gap-3 sm:gap-3 min-w-0">
                  <div className="relative flex items-center justify-center">
                    <div className={`w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full ${getStatusColor()}`} />
                    <div className={`absolute w-3 h-3 sm:w-4 sm:h-4 rounded-full opacity-20 ${getStatusColor()}`} />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs sm:text-sm font-semibold text-neutral-100 truncate">
                        {inputSource === 'upload' ? 'Upload Video' :
                          inputSource === 'camera' ? `Live Camera` :
                            inputSource === 'oak' ? 'OAK Camera' :
                              inputSource === 'remote' ? `Remote Camera` : 'Upload Video'}
                        {/* {backendExtractionMode && ' (Backend Processing)'} */}
                      </span>

                      <div className="hidden sm:flex items-center gap-1.5 px-2 py-0.5 bg-white/5 rounded-md border border-white/5">
                        <span className="text-[10px] font-mono text-neutral-400">
                          {videoDimensions.width}×{videoDimensions.height}
                          {/* {backendExtractionMode && ' • Backend Mode'} */}
                        </span>

                      </div>
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      {inputSource === "remote" ? (
                        <div className="flex items-center gap-1.5">
                          {remoteCameraStatus === "connected" ? (
                            <span className="text-[10px] font-medium text-emerald-400 flex items-center gap-1">
                              <CheckCircle className="w-3 h-3" />
                              Connected
                            </span>
                          ) : (
                            <span className="text-[10px] font-medium text-red-400 flex items-center gap-1">
                              <XCircle className="w-3 h-3" />
                              Disconnected
                            </span>
                          )}

                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-medium text-neutral-500 flex items-center gap-1">
                            {inputSource === "upload" && videoFile ? videoFile.name : null}
                          </span>

                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Controls */}
                <div className="flex items-center gap-2 sm:gap-3">
                  {/* <InputSourceControl
                    currentSource={inputSource}
                    onSourceChange={setInputSource}
                    isOpen={openDropdown === 'source'}
                    onToggle={() => toggleDropdown('source')}
                    onClose={closeDropdowns}

                  /> */}
                  {/* <TrainingTypeControl
                    currentType={trainingType}
                    onTypeChange={setTrainingType}
                    isOpen={openDropdown === 'type'}
                    onToggle={() => toggleDropdown('type')}
                    onClose={closeDropdowns}
                  /> */}

                  <button onClick={() => setShowInstructions(true)} className="p-2 bg-white/10 rounded-lg transition-colors text-neutral-400 hover:text-white position-relative">
                    <HelpCircle className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* ================= VIDEO CONTENT ================= */}
              <div className="flex-1 flex items-center justify-center bg-gradient-to-b from-[#1C1E24] to-[#0A0B0D] relative overflow-hidden">

                <div className="absolute inset-0 opacity-[0.03] pointer-events-none"
                  style={{
                    backgroundImage:
                      "radial-gradient(#fff 1px, transparent 1px)",
                    backgroundSize: "40px 40px",
                  }}
                />

                <div className="flex flex-col items-center gap-4 text-neutral-600">
                  <div className="w-16 sm:w-20 h-16 sm:h-20 rounded-full border-2 border-dashed border-neutral-800 flex items-center justify-center">
                    <Video className="w-6 sm:w-8 h-6 sm:h-8 opacity-20" />
                  </div>

                  <div className="text-center">
                    <p className="text-xs sm:text-sm font-medium text-neutral-500">
                      Awaiting Video Stream
                    </p>
                    <p className="text-[10px] opacity-50 font-mono mt-1">
                      ID: {Math.random().toString(36).substr(2, 9).toUpperCase()}
                    </p>
                  </div>
                </div>
              </div>

              {/* ================= FOOTER ================= */}
              <div className="h-10 sm:h-12  bg-[#16181D]/40 backdrop-blur-sm border-t border-white/5 flex items-center px-4 sm:px-6 justify-between opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <button
                  // onClick={() => setIsPlaying(!isPlaying)}
                  className="text-[10px] sm:text-xs font-bold text-neutral-400 hover:text-white transition-colors"
                >
                  {isPlaying ? "PAUSE" : "RESUME"}
                </button>

                <div className="text-[10px] font-mono text-neutral-500">
                  REC: 00:04:12:09
                </div>
              </div>
              <Modal
                isOpen={showInstructions}
                onClose={() => setShowInstructions(false)}
                title="Instructions & Troubleshooting"
              >
                <div className="space-y-4 text-sm text-zinc-400">
                  <ul className="space-y-3 list-decimal list-inside">
                    <li>Select a trained model from the dropdown (auto-loads on selection)</li>
                    <li>For live inference: Choose input source (upload, camera, or Neuron camera)</li>
                    <li>For batch inference: Upload multiple images</li>
                    <li>Toggle real-time processing for live feeds (uses WebSocket for Neuron)</li>
                    <li>View original feed (left) vs processed feed (right)</li>
                  </ul>
                  <div className="grid grid-cols-1 gap-2 pt-4 border-t border-white/5">
                    <div className="flex items-center gap-3">
                      <div className="w-4 h-4 rounded border border-blue-500 flex items-center justify-center text-blue-500"><Check size={10} /></div>
                      <span>Blue border indicates active processing</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-4 h-4 rounded border border-red-500 flex items-center justify-center text-red-500"><Check size={10} /></div>
                      <span>Red annotations indicate detected anomalies</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-4 h-4 rounded border border-zinc-500 flex items-center justify-center text-zinc-500"><Check size={10} /></div>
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
              </Modal>
            </div>
          </div>

        </div>
      </div>
    </div>


  );
}
