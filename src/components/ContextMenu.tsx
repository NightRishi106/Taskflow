import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Edit2, Check, Trash2, Flag, ChevronRight } from 'lucide-react';
import { PriorityType } from '../types';

interface ContextMenuProps {
  x: number;
  y: number;
  onClose: () => void;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
  onPriorityChange: (priority: PriorityType) => void;
  isCompleted: boolean;
  currentPriority: PriorityType;
}

export const ContextMenu: React.FC<ContextMenuProps> = ({
  x,
  y,
  onClose,
  onEdit,
  onToggle,
  onDelete,
  onPriorityChange,
  isCompleted,
  currentPriority,
}) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const [showPrioritySubmenu, setShowPrioritySubmenu] = useState(false);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    const handleScroll = () => onClose();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  // Adjust position if menu goes off screen
  const menuWidth = 160;
  const menuHeight = 180;
  const adjustedX = Math.min(x, window.innerWidth - menuWidth - 10);
  const adjustedY = Math.min(y, window.innerHeight - menuHeight - 10);

  // Submenu position logic
  const submenuOnLeft = adjustedX + menuWidth + 128 > window.innerWidth;

  const priorities: { label: string; value: PriorityType; color: string }[] = [
    { label: 'Low', value: 'low', color: 'text-blue-500' },
    { label: 'Medium', value: 'medium', color: 'text-yellow-500' },
    { label: 'High', value: 'high', color: 'text-red-500' },
  ];

  return (
    <motion.div
      ref={menuRef}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.1 }}
      style={{ top: adjustedY, left: adjustedX }}
      className="absolute z-50 w-40 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl shadow-xl py-1"
    >
      <button
        onClick={() => {
          onEdit();
          onClose();
        }}
        className="w-full flex items-center gap-3 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
      >
        <Edit2 size={14} className="text-gray-400 dark:text-gray-500" />
        <span>Edit</span>
      </button>

      <div 
        className="relative"
        onMouseEnter={() => setShowPrioritySubmenu(true)}
        onMouseLeave={() => setShowPrioritySubmenu(false)}
      >
        <button
          className="w-full flex items-center justify-between px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
        >
          <div className="flex items-center gap-3">
            <Flag size={14} className="text-gray-400 dark:text-gray-500" />
            <span>Priority</span>
          </div>
          <ChevronRight size={14} className="text-gray-400" />
        </button>

        <AnimatePresence>
          {showPrioritySubmenu && (
            <motion.div
              initial={{ opacity: 0, x: submenuOnLeft ? 5 : -5 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: submenuOnLeft ? 5 : -5 }}
              className={`absolute ${submenuOnLeft ? 'right-full mr-1' : 'left-full ml-1'} top-0 w-32 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl shadow-xl py-1`}
            >
              {priorities.map((p) => (
                <button
                  key={p.value}
                  onClick={() => {
                    onPriorityChange(p.value);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${p.color.replace('text', 'bg')}`} />
                    <span>{p.label}</span>
                  </div>
                  {currentPriority === p.value && <Check size={12} className="text-blue-500" />}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <button
        onClick={() => {
          onToggle();
          onClose();
        }}
        className="w-full flex items-center gap-3 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
      >
        <Check size={14} className={isCompleted ? 'text-green-500' : 'text-gray-400 dark:text-gray-500'} />
        <span>{isCompleted ? 'Mark Active' : 'Mark Done'}</span>
      </button>

      <div className="h-px bg-gray-100 dark:bg-gray-800 my-1" />
      
      <button
        onClick={() => {
          onDelete();
          onClose();
        }}
        className="w-full flex items-center gap-3 px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
      >
        <Trash2 size={14} />
        <span>Delete</span>
      </button>
    </motion.div>
  );
};
