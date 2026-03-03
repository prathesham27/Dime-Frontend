import React from 'react';
import { Settings2, Clock, Activity } from 'lucide-react';
import { Modal } from '../ui/Modal';

interface RecordingSettingsProps {
  isOpen: boolean;
  onClose: () => void;
  frameRate: number;
  setFrameRate: (rate: number) => void;
  duration: number;
  setDuration: (duration: number) => void;
}

export const RecordingSettings: React.FC<RecordingSettingsProps> = ({
  isOpen,
  onClose,
  frameRate,
  setFrameRate,
  duration,
  setDuration,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Recording Settings"
      icon={<Settings2 className="w-6 h-6 text-blue-400" />}
    >
      <div className="space-y-2">
        {/* Summary Info */}
        <div className="p-4 bg-white/5 rounded-lg border border-white/5 space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-neutral-500">Total Frames</span>
            <span className="text-white font-mono font-bold">{frameRate * duration}</span>
          </div>

        </div>
        {/* Frame Rate Slider */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-400" />
              <span className="text-sm font-medium text-neutral-300">Frame Rate: <span className="text-md font-semibold text-white font-mono">{frameRate}</span> FPS</span>
            </div>

          </div>

          <input
            type="range"
            min="1"
            max="60"
            value={frameRate}
            onChange={(e) => setFrameRate(parseInt(e.target.value))}
            className="w-full h-1.5 bg-white/10 rounded-full appearance-none cursor-pointer accent-blue-500"
          />
          <div className="flex justify-between text-[10px] text-neutral-500 font-mono">
            <span>1 FPS</span>
            <span>60 FPS</span>
          </div>
        </div>

        {/* Duration Slider */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-purple-400" />
              <span className="text-sm font-medium text-neutral-300">Duration: <span className="text-md font-semibold text-white font-mono">{duration}</span> seconds</span>
            </div>

          </div>
          <input
            type="range"

            min="1"
            max="60"
            value={duration}
            onChange={(e) => setDuration(parseInt(e.target.value))}
            className="w-full h-1.5 bg-white/10 rounded-full appearance-none cursor-pointer accent-purple-500"
          />
          <div className="flex justify-between text-[10px] text-neutral-500 font-mono">
            <span>1s</span>
            <span>60s</span>
          </div>
        </div>


        <div className='flex justify-end'>

          <button
            onClick={onClose}
            className="text-[14px] gap-3 p-2 bg-white/5 hover:bg-white/10 rounded-lg border border-white/5 transition-all group"
          >
            Save Configuration
          </button>
        </div>
      </div>
    </Modal>
  );
};
