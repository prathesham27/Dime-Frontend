import React from 'react';
import { AnimatePresence, motion } from "framer-motion";

interface DropdownItem {
  description?: string;
  label: string;
  icon?: React.ReactNode;
  action: () => void;
  active?: boolean;
}

interface DropdownProps {
  id: string;
  title: string;
  icon: React.ReactNode;
  items: DropdownItem[];
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
}

export const Dropdown: React.FC<DropdownProps> = ({
  title,
  items,
  icon,
  isOpen,
  onToggle,
  onClose,
}) => {
  return (
    <div className="relative">
      <button
        onClick={onToggle}
        className={`p-2 rounded-lg transition-all duration-200 relative group ${isOpen ? 'bg-white/10 text-blue-400' : 'text-neutral-400 hover:bg-white/5 hover:text-white'
          }`}
      >
        {icon}

      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={onClose} />
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="absolute right-0 top-full mt-2 w-48 bg-[#16181D] border border-white/10 rounded-xl shadow-2xl overflow-hidden z-50"
            >
              <div className="px-3 py-2 border-b border-white/10">
                <span className="text-sm font-semibold text-white">{title}</span>
              </div>

              <div className="p-1.5 space-y-0.5">
                {items.map((item, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      item.action();
                      onClose();
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs transition-colors ${item.active ? 'bg-blue-500/10 text-blue-400' : 'text-neutral-400 hover:bg-white/5 hover:text-white'
                      }`}

                  >
                    {/* {title} */}
                    {item.icon}

                    <span className="font-medium">{item.label}</span>
                    {/* <div className="flex flex-col text-left">
                      <span className="font-medium">{item.label}</span>
                      {item.description && (
                        <span className="text-[11px] text-neutral-500">{item.description}</span>
                      )}
                    </div> */}


                  </button>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};
