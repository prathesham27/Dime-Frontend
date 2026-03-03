import React from 'react';
import { Camera, Upload, Wifi, Cpu, Monitor } from 'lucide-react';
import { Dropdown } from '../ui/Dropdown';


interface InputSourceProps {
  currentSource: string;
  onSourceChange: (source: 'upload' | 'camera' | 'oak' | 'remote') => void;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
}

export const InputSource: React.FC<InputSourceProps> = ({
  currentSource,
  onSourceChange,
  isOpen,
  onToggle,
  onClose,
  fileInputRef,
}) => {
  const items = [
    {
      label: 'Upload Video',

      icon: <Upload className="w-4 h-4" />,
      action: () => {
        onSourceChange('upload');
        fileInputRef.current?.click();
      },
      active: currentSource === 'upload',
    },
    {
      label: 'Live Camera',
      icon: <Camera className="w-4 h-4" />,

      action: () => onSourceChange('camera'),
      active: currentSource === 'camera',
    },
    {
      label: 'Neuron Camera',
      icon: <Cpu className="w-4 h-4" />,
      action: () => onSourceChange('oak'),
      active: currentSource === 'oak',
    },
    {
      label: 'Remote Camera',
      icon: <Wifi className="w-4 h-4" />,
      action: () => onSourceChange('remote'),
      active: currentSource === 'remote',
    },

  ];

  return (
    <Dropdown
      id="source"
      title="Input Source"
      icon={<Monitor className="w-4 h-4" />}
      items={items}
      isOpen={isOpen}
      onToggle={onToggle}
      onClose={onClose}

    />
  );
};
