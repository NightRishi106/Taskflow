import React, { useState, useRef } from 'react';
import { Plus, Flag, Calendar as CalendarIcon, FileText, ChevronDown, ChevronUp } from 'lucide-react';
import { PriorityType } from '../types';
import { Calendar } from './Calendar';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';

interface TodoInputProps {
  onAdd: (text: string, priority: PriorityType, dueDate?: string, dueTime?: string, notes?: string) => void;
}

export const TodoInput: React.FC<TodoInputProps> = ({ onAdd }) => {
  const [text, setText] = useState('');
  const [priority, setPriority] = useState<PriorityType | null>(null);
  const [dueDate, setDueDate] = useState('');
  const [dueTime, setDueTime] = useState('');
  const [notes, setNotes] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const calendarRef = useRef<HTMLDivElement>(null);
  const calendarButtonRef = useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        calendarRef.current && 
        !calendarRef.current.contains(target) &&
        calendarButtonRef.current &&
        !calendarButtonRef.current.contains(target)
      ) {
        setShowCalendar(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const MAX_CHARS = 100;

  const handleTextChange = (val: string) => {
    const newText = val.slice(0, MAX_CHARS);
    setText(newText);
    
    // Smart Date Detection
    const lowerText = newText.toLowerCase();
    if (lowerText.includes(' today')) {
      setDueDate(new Date().toISOString().split('T')[0]);
    } else if (lowerText.includes(' tomorrow')) {
      setDueDate(new Date(Date.now() + 86400000).toISOString().split('T')[0]);
    } else if (lowerText.includes(' next week')) {
      setDueDate(new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim() && text.length <= MAX_CHARS) {
      onAdd(text.trim(), priority || 'medium', dueDate || undefined, dueTime || undefined, notes.trim() || undefined);
      setText('');
      setPriority(null);
      setDueDate('');
      setDueTime('');
      setNotes('');
      setShowMore(false);
    }
  };

  const priorityColors = {
    low: 'text-blue-500 bg-blue-50 dark:bg-blue-950/30',
    medium: 'text-yellow-500 bg-yellow-50 dark:bg-yellow-950/30',
    high: 'text-red-500 bg-red-50 dark:bg-red-950/30',
  };

  const showPriority = isFocused || text.length > 0 || priority !== null || showMore || dueDate !== '' || dueTime !== '' || notes !== '' || showCalendar;

  return (
    <form 
      ref={formRef}
      onSubmit={handleSubmit} 
      className="space-y-3 relative z-30"
      onBlur={(e) => {
        if (!formRef.current?.contains(e.relatedTarget as Node)) {
          setTimeout(() => setIsFocused(false), 200);
        }
      }}
    >
      <div className="relative group">
        <input
          type="text"
          value={text}
          onFocus={() => setIsFocused(true)}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder="What needs to be done?"
          className="w-full px-6 py-5 bg-white dark:bg-gray-900 border-2 border-gray-100 dark:border-transparent focus:border-blue-500/20 focus:ring-8 focus:ring-blue-500/5 rounded-[2rem] outline-none transition-all dark:text-white placeholder:text-gray-500 dark:placeholder:text-gray-600 text-lg shadow-sm pr-20"
        />
        <div className="absolute right-16 top-1/2 -translate-y-1/2 flex items-center gap-2">
          <span className={`text-[10px] font-mono font-bold ${text.length >= MAX_CHARS ? 'text-red-500' : 'text-gray-400'}`}>
            {text.length}/{MAX_CHARS}
          </span>
        </div>
        <button
          type="submit"
          disabled={!text.trim() || text.length > MAX_CHARS}
          className="absolute right-3 top-1/2 -translate-y-1/2 p-3 bg-black dark:bg-white text-white dark:text-black rounded-2xl hover:scale-105 active:scale-95 transition-all disabled:opacity-20 disabled:scale-100 disabled:cursor-not-allowed shadow-lg"
        >
          <Plus size={24} />
        </button>
      </div>

      <div 
        className={`flex flex-col gap-4 px-2 transition-all duration-500 ease-in-out ${
          showPriority 
            ? 'opacity-100 max-h-[1000px] py-4 pointer-events-auto' 
            : 'opacity-0 max-h-0 py-0 pointer-events-none overflow-hidden'
        }`}
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 px-2">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 w-full sm:w-auto">
            <span className="text-[10px] font-bold uppercase tracking-widest text-gray-900 dark:text-gray-600 flex items-center gap-1.5">
              <Flag size={12} />
              Set Priority
            </span>
            <div className="flex flex-wrap bg-gray-100 dark:bg-gray-800/80 backdrop-blur-md p-1 rounded-2xl border border-gray-300 dark:border-gray-700/50 shadow-sm w-full sm:w-auto">
              {(['low', 'medium', 'high'] as PriorityType[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriority(p)}
                  className={`flex-1 sm:flex-none min-w-[70px] sm:min-w-0 px-3 sm:px-4 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all duration-300 ${
                    priority === p
                      ? 'bg-white dark:bg-gray-700 ' + priorityColors[p].split(' ')[0] + ' shadow-md scale-105'
                      : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-white/50 dark:hover:bg-gray-700/50'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowMore(!showMore)}
            className="text-[10px] font-bold uppercase tracking-widest text-gray-900 hover:text-blue-600 dark:text-gray-600 dark:hover:text-gray-400 flex items-center gap-1 transition-colors self-end sm:self-auto"
          >
            {showMore ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            {showMore ? 'Less' : 'More'} Options
          </button>
        </div>

        {showMore && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-gray-900 dark:text-gray-600 flex items-center gap-1.5">
                <CalendarIcon size={12} />
                Due Date
              </label>
              <div className="flex flex-col gap-2 relative">
                <button
                  ref={calendarButtonRef}
                  type="button"
                  onClick={() => setShowCalendar(!showCalendar)}
                  className={`w-full px-4 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl outline-none focus:border-blue-500/50 transition-all text-sm dark:text-white flex items-center justify-between group/cal ${
                    dueDate ? 'border-blue-500/30' : ''
                  }`}
                >
                  <span className={dueDate ? 'text-gray-900 dark:text-white font-medium' : 'text-gray-500 dark:text-gray-600'}>
                    {dueDate ? `${format(new Date(dueDate), 'PPP')}${dueTime ? ` at ${dueTime}` : ''}` : 'Select a date & time...'}
                  </span>
                  <CalendarIcon size={14} className="text-gray-500 group-hover/cal:text-blue-500 transition-colors" />
                </button>

                <div className="flex gap-2">
                  {[
                    { label: 'Today', value: new Date().toISOString().split('T')[0] },
                    { label: 'Tomorrow', value: new Date(Date.now() + 86400000).toISOString().split('T')[0] },
                    { label: 'Next Week', value: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0] },
                  ].map((d) => (
                    <button
                      key={d.label}
                      type="button"
                      onClick={() => setDueDate(d.value)}
                      className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all ${
                        dueDate === d.value
                          ? 'bg-blue-500 text-white shadow-md'
                          : 'bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-600 hover:text-gray-600 dark:hover:text-gray-400'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                  {dueDate && (
                    <button
                      type="button"
                      onClick={() => {
                        setDueDate('');
                        setDueTime('');
                      }}
                      className="px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-widest text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <AnimatePresence>
                  {showCalendar && (
                    <motion.div
                      ref={calendarRef}
                      initial={{ opacity: 0, scale: 0.95, y: 10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: 10 }}
                      className="relative sm:absolute sm:top-full sm:left-0 z-50 mt-2 w-full sm:w-max"
                    >
                      <Calendar 
                        selectedDate={dueDate} 
                        selectedTime={dueTime}
                        onSelect={(date) => {
                          setDueDate(date);
                        }} 
                        onTimeSelect={(time) => {
                          setDueTime(time);
                        }}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-gray-900 dark:text-gray-600 flex items-center gap-1.5">
                <FileText size={12} />
                Notes
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add some details..."
                rows={1}
                className="w-full px-4 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl outline-none focus:border-blue-500/50 transition-all text-sm dark:text-white placeholder:text-gray-500 dark:placeholder:text-gray-600 resize-none"
              />
            </div>
          </div>
        )}
      </div>
    </form>
  );
};
