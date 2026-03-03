'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Settings2 } from 'lucide-react';
import { Dispatch, SetStateAction } from 'react';
import { AdvancedSettings } from '@/hooks/useInference';

interface InferenceAdvancedSettingsDropdownProps {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  advancedSettings: AdvancedSettings;
  setAdvancedSettings: Dispatch<SetStateAction<AdvancedSettings>>;
}

export default function InferenceAdvancedSettingsDropdown({
  open,
  onToggle,
  onClose,
  advancedSettings,
  setAdvancedSettings,
}: InferenceAdvancedSettingsDropdownProps) {
  return (
    <div className="relative inline-block">
      <button
        onClick={onToggle}
        className={`p-2 rounded-lg transition-all duration-200 relative group ${
          open ? 'bg-white/10 text-blue-400' : 'text-neutral-400 hover:bg-white/5 hover:text-white'
        }`}
        title="Advanced Settings"
      >
        <Settings2 className="w-4 h-4" />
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
              <div className="px-3 py-2 border-b border-white/10">
                <span className="text-sm font-semibold text-white">Advanced Settings</span>
              </div>

              <div className="p-3 space-y-3">
                <div className="space-y-1">
                  <label className="text-xs text-neutral-400">Threshold: {advancedSettings.threshold.toFixed(2)}</label>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={advancedSettings.threshold}
                    onChange={(e) => {
                      setAdvancedSettings((prev) => ({ ...prev, threshold: parseFloat(e.target.value) }));
                      onClose();
                    }}
                    className="w-full accent-blue-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-xs text-neutral-400">Tile Rows</label>
                    <input
                      type="number"
                      min={1}
                      max={8}
                      value={advancedSettings.tileRows}
                      onChange={(e) => {
                        setAdvancedSettings((prev) => ({ ...prev, tileRows: Number(e.target.value) || 1 }));
                        onClose();
                      }}
                      className="w-full p-1.5 rounded bg-neutral-900 border border-white/10 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-neutral-400">Tile Cols</label>
                    <input
                      type="number"
                      min={1}
                      max={8}
                      value={advancedSettings.tileCols}
                      onChange={(e) => {
                        setAdvancedSettings((prev) => ({ ...prev, tileCols: Number(e.target.value) || 1 }));
                        onClose();
                      }}
                      className="w-full p-1.5 rounded bg-neutral-900 border border-white/10 text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-neutral-400">Skip Frames</label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={advancedSettings.skipFrames}
                    onChange={(e) => {
                      setAdvancedSettings((prev) => ({ ...prev, skipFrames: Number(e.target.value) || 0 }));
                      onClose();
                    }}
                    className="w-full p-1.5 rounded bg-neutral-900 border border-white/10 text-xs"
                  />
                </div>

                <label className="flex items-center justify-between p-2 rounded-md border border-white/10 bg-black/20">
                  <span className="text-xs text-neutral-300">Parallel Tiles</span>
                  <button
                    onClick={() => {
                      setAdvancedSettings((prev) => ({ ...prev, parallelTiles: !prev.parallelTiles }));
                      onClose();
                    }}
                    className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors ${
                      advancedSettings.parallelTiles ? 'bg-green-500' : 'bg-neutral-700'
                    }`}
                    type="button"
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition ${
                        advancedSettings.parallelTiles ? 'translate-x-5.5' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </label>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
