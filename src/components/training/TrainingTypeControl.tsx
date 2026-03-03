import React from 'react';
import { Layers, Bug, Workflow, Crosshair } from 'lucide-react';
import { Dropdown } from '../ui/Dropdown';

interface TrainingTypeControlProps {
  trainingTypes: {
    anomaly: boolean;
    sequential: boolean;
    motion: boolean;
  };
  onToggleType: (type: 'anomaly' | 'sequential' | 'motion') => void;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
}

export const TrainingTypeControl: React.FC<TrainingTypeControlProps> = ({
  trainingTypes,
  onToggleType,
  isOpen,
  onToggle,
  onClose,
}) => {
  const items = [
    {
      label: 'Anomaly Training',
      description: 'Detect anomalies in static images',
      icon: <Bug className={`w-4 h-4 ${trainingTypes.anomaly ? 'text-blue-400' : ''}`} />,
      action: () => onToggleType('anomaly'),
      active: trainingTypes.anomaly,
    },
    {
      label: 'Sequential Training',
      icon: <Workflow className={`w-4 h-4 ${trainingTypes.sequential ? 'text-purple-400' : ''}`} />,
      action: () => onToggleType('sequential'),
      active: trainingTypes.sequential,
    },
    {
      label: 'Motion Tracking',
      icon: <Crosshair className={`w-4 h-4 ${trainingTypes.motion ? 'text-green-400' : ''}`} />,
      action: () => onToggleType('motion'),
      active: trainingTypes.motion,
    },
  ];

  return (
    <Dropdown
      id="training-type"
      title="Training Types"
      icon={<Layers className="w-4 h-4" />}
      items={items}
      isOpen={isOpen}
      onToggle={onToggle}
      onClose={onClose}
    />
  );
};
