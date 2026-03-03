import React from 'react';
import { Bug, Play, Database, AlertCircle } from 'lucide-react';
import { Modal } from '../ui/Modal';

interface DebugControlProps {
  isOpen: boolean;
  onClose: () => void;
  onTestCapture: () => void;
  onCheckDatasets: () => void;
  lastSaveStatus: string;
}

export const DebugControl: React.FC<DebugControlProps> = ({
  isOpen,
  onClose,
  onTestCapture,
  onCheckDatasets,
  lastSaveStatus,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Debug Tools"
      icon={<Bug className="w-6 h-6 text-yellow-400" />}
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1  gap-2">
          <button
            onClick={onTestCapture}
            className="flex items-center justify-center gap-3 p-3 bg-white/5 hover:bg-white/10 rounded-lg border border-white/5 transition-all group"
          >
            <Play className="w-4 h-4 text-blue-400 group-hover:scale-110 transition-transform" />
            <span className="font-medium">Test Capture Frame</span>
          </button>
          <button
            onClick={onCheckDatasets}
            className="flex items-center justify-center gap-3 p-3 bg-white/5 hover:bg-white/10 rounded-lg border border-white/5 transition-all group"
          >
            <Database className="w-4 h-4 text-purple-400 group-hover:scale-110 transition-transform" />
            <span className="font-medium">Check Datasets</span>
          </button>
        </div>

        {lastSaveStatus && (
          <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-2xl flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-blue-400 mt-0.5" />
            <div className="text-sm text-blue-100 font-mono">
              {lastSaveStatus}
            </div>
          </div>
        )}

        {/* <div className="space-y-3">
          <h3 className="text-xs font-bold text-neutral-500 uppercase tracking-wider">System Diagnostics</h3>
          <div className="space-y-2">
            {[
              { label: 'Backend API', status: 'Online', color: 'text-green-400' },
              { label: 'OAK-D Hardware', status: 'Connected', color: 'text-green-400' },
              { label: 'Storage Buffer', status: '1.4GB Available', color: 'text-blue-400' },
            ].map((item, i) => (
              <div key={i} className="flex items-center justify-between text-sm py-2 border-b border-white/5 last:border-0">
                <span className="text-neutral-400">{item.label}</span>
                <span className={`font-medium ${item.color}`}>{item.status}</span>
              </div>
            ))}
          </div>
        </div> */}
      </div>
    </Modal>
  );
};
