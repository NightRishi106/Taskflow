import React, { useState, useRef, useEffect } from 'react';
import { FilterType } from '../types';
import { ChevronDown, ArrowUpDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export type SortType = 'priority' | 'dueDate' | 'createdAt';

interface FilterBarProps {
  currentFilter: FilterType;
  onFilterChange: (filter: FilterType) => void;
  currentSort: SortType;
  onSortChange: (sort: SortType) => void;
  activeCount: number;
  onClearCompleted: () => void;
  hasCompleted: boolean;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  currentFilter,
  onFilterChange,
  currentSort,
  onSortChange,
  activeCount,
  onClearCompleted,
  hasCompleted,
}) => {
  const [isSortOpen, setIsSortOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(event.target as Node)) {
        setIsSortOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filters: { label: string; value: FilterType }[] = [
    { label: 'All', value: 'all' },
    { label: 'Active', value: 'active' },
    { label: 'Completed', value: 'completed' },
  ];

  const sorts: { label: string; value: SortType }[] = [
    { label: 'Priority', value: 'priority' },
    { label: 'Deadline', value: 'dueDate' },
    { label: 'Recent', value: 'createdAt' },
  ];

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-6 w-full px-4 py-2 text-sm">
      <div className="flex items-center gap-2 text-gray-700 dark:text-gray-500 font-medium">
        <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
        {activeCount} {activeCount === 1 ? 'task' : 'tasks'} remaining
      </div>

      <div className="flex bg-gray-100 dark:bg-gray-800/80 backdrop-blur-md p-1 rounded-2xl border border-gray-300 dark:border-gray-700/50 shadow-sm">
        {filters.map((f) => (
          <button
            key={f.value}
            onClick={() => onFilterChange(f.value)}
            className={`px-3 sm:px-6 py-2 rounded-xl transition-all duration-300 font-medium text-xs sm:text-sm ${
              currentFilter === f.value
                ? 'bg-white dark:bg-gray-700 text-black dark:text-white shadow-md scale-105'
                : 'text-gray-700 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-white/50 dark:hover:bg-gray-700/50'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="relative" ref={sortRef}>
        <div className="flex items-center gap-3">
          <span className="text-[10px] font-bold uppercase tracking-widest text-gray-900 dark:text-gray-600">Sort by:</span>
          <button
            onClick={() => setIsSortOpen(!isSortOpen)}
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-800/80 backdrop-blur-md rounded-2xl border border-gray-300 dark:border-gray-700/50 shadow-sm text-xs font-bold uppercase tracking-widest text-gray-900 dark:text-gray-200 hover:text-blue-500 transition-all active:scale-95"
          >
            <ArrowUpDown size={14} className="text-blue-500" />
            {sorts.find(s => s.value === currentSort)?.label}
            <ChevronDown size={14} className={`transition-transform duration-300 ${isSortOpen ? 'rotate-180' : ''}`} />
          </button>
        </div>

        <AnimatePresence>
          {isSortOpen && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 5, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="absolute right-0 top-full z-50 min-w-[160px] bg-white/90 dark:bg-gray-900/90 backdrop-blur-xl p-2 rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-2xl flex flex-col gap-1"
            >
              {sorts.map((s) => (
                <button
                  key={s.value}
                  onClick={() => {
                    onSortChange(s.value);
                    setIsSortOpen(false);
                  }}
                  className={`w-full text-left px-4 py-2.5 rounded-xl transition-all duration-200 text-xs font-bold uppercase tracking-widest flex items-center justify-between ${
                    currentSort === s.value
                      ? 'bg-blue-500 text-white shadow-lg'
                      : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-100'
                  }`}
                >
                  {s.label}
                  {currentSort === s.value && <motion.div layoutId="sort-active" className="w-1.5 h-1.5 rounded-full bg-white" />}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <button
        onClick={onClearCompleted}
        disabled={!hasCompleted}
        className={`px-4 py-2 rounded-xl transition-all duration-300 font-medium ${
          hasCompleted 
            ? 'text-gray-700 dark:text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30' 
            : 'text-gray-400 dark:text-gray-700 cursor-not-allowed opacity-50'
        }`}
      >
        Clear completed
      </button>
    </div>
  );
};
