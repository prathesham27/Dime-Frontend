import React from 'react';
import { AnimatePresence, motion } from "framer-motion";
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, icon, children }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            className="relative bg-[#14161B] border border-white/5 rounded-xl shadow-xl w-full max-w-sm p-5 z-50"
          >

            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-white">
                {title}
              </h2>

              <button
                onClick={onClose}
                className="p-1.5 hover:bg-white/5 rounded-lg transition-colors text-neutral-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {children}

          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
