import React from 'react';
import { Target, MousePointer, Square, Hexagon, Trash2 } from 'lucide-react';
import { Dropdown } from '../ui/Dropdown';

interface RoiControlProps {
  currentTool: 'select' | 'rectangle' | 'polygon';
  onToolChange: (tool: 'select' | 'rectangle' | 'polygon') => void;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  onClearAll: () => void;
}

export const RoiControl: React.FC<RoiControlProps> = ({
  currentTool,
  onToolChange,
  isOpen,
  onToggle,
  onClose,
  onClearAll,
}) => {
  const items = [
    {
      label: 'Select Tool',
      icon: <MousePointer className="w-4 h-4" />,
      action: () => onToolChange('select'),
      active: currentTool === 'select',
    },
    {
      label: 'Rectangle Tool',
      icon: <Square className="w-4 h-4" />,
      action: () => onToolChange('rectangle'),
      active: currentTool === 'rectangle',
    },
    {
      label: 'Polygon Tool',
      icon: <Hexagon className="w-4 h-4" />,
      action: () => onToolChange('polygon'),
      active: currentTool === 'polygon',
    },
    {
      label: 'Clear All ROIs',
      icon: <Trash2 className="w-4 h-4 text-red-400" />,
      action: onClearAll,
    },
  ];

  return (
    <Dropdown
      id="roi"
      title="ROI Tools"
      icon={<Target className="w-4 h-4" />}
      items={items}
      isOpen={isOpen}
      onToggle={onToggle}
      onClose={onClose}
    />
  );
};
