import React, { useState } from 'react';
import { Check, Trash2, Edit2, X, Calendar, FileText, ChevronDown, ChevronRight, Plus, CheckCircle2, Circle, GripVertical } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Todo, SubTask } from '../types';
import { format } from 'date-fns';

interface TodoItemProps {
  todo: Todo;
  onToggle: (id: number) => void;
  onDelete: (id: number) => void;
  onEdit: (id: number, newText: string) => void;
  onToggleSubTask: (todoId: number, subTaskId: number) => void;
  onAddSubTask: (todoId: number, text: string) => void;
  onDeleteSubTask: (todoId: number, subTaskId: number) => void;
  onContextMenu: (e: React.MouseEvent, todo: Todo, triggerEdit: () => void) => void;
  isSelected: boolean;
  onSelect: () => void;
}

export const TodoItem: React.FC<TodoItemProps> = ({ 
  todo, 
  onToggle, 
  onDelete, 
  onEdit, 
  onToggleSubTask,
  onAddSubTask,
  onDeleteSubTask,
  onContextMenu,
  isSelected,
  onSelect
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(todo.text);
  const [isExpanded, setIsExpanded] = useState(false);
  const [newSubTaskText, setNewSubTaskText] = useState('');

  const handleEditSubmit = () => {
    if (editText.trim() && editText !== todo.text) {
      onEdit(todo.id, editText.trim());
    }
    setIsEditing(false);
  };

  const handleAddSubTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (newSubTaskText.trim()) {
      onAddSubTask(todo.id, newSubTaskText.trim());
      setNewSubTaskText('');
    }
  };

  const priorityColors = {
    low: 'bg-blue-500',
    medium: 'bg-yellow-500',
    high: 'bg-red-500',
  };

  const getDueDateInfo = () => {
    if (!todo.dueDate) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(todo.dueDate);
    due.setHours(0, 0, 0, 0);

    const diffTime = due.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return { status: 'overdue', label: `Overdue by ${Math.abs(diffDays)}d` };
    if (diffDays === 0) return { status: 'today', label: 'Due Today' };
    if (diffDays === 1) return { status: 'tomorrow', label: 'Due Tomorrow' };
    if (diffDays <= 7) return { status: 'soon', label: `${diffDays} days left` };
    return { status: 'upcoming', label: format(due, 'MMM d') };
  };

  const dueDateInfo = getDueDateInfo();
  const completedSubTasks = todo.subTasks?.filter(st => st.completed).length || 0;
  const totalSubTasks = todo.subTasks?.length || 0;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20 }}
      onContextMenu={(e) => onContextMenu(e, todo, () => setIsEditing(true))}
      className={`group relative flex flex-col transition-all cursor-default select-none overflow-hidden ${
        isSelected
          ? 'bg-blue-800 dark:bg-blue-900 border-blue-600 dark:border-blue-800 shadow-lg'
          : `bg-white dark:bg-gray-900 ${
              dueDateInfo?.status === 'overdue' && !todo.completed
                ? 'border-red-500/50 dark:border-red-900/50'
                : 'border-gray-200 dark:border-gray-800'
            } rounded-2xl hover:border-gray-300 dark:hover:border-gray-700 hover:shadow-sm`
      } ${!isSelected ? 'rounded-2xl' : 'rounded-2xl'}`}
    >
      {/* Priority Indicator Line */}
      <div className={`absolute left-0 top-0 bottom-0 w-1 ${priorityColors[todo.priority]}`} />

      <div className="flex items-center gap-4 p-4 w-full">
        <div className="flex items-center gap-2">
          <div className={`cursor-grab active:cursor-grabbing transition-colors ${
            isSelected ? 'text-blue-200' : 'text-gray-400 dark:text-gray-700 hover:text-gray-600'
          }`}>
            <GripVertical size={16} />
          </div>
          <button
            onClick={() => onToggle(todo.id)}
            className={`flex-shrink-0 w-6 h-6 rounded-full border-2 transition-all flex items-center justify-center ${
              todo.completed
                ? 'bg-green-500 border-green-500 text-white'
                : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
            }`}
          >
            {todo.completed && <Check size={14} strokeWidth={3} />}
          </button>
        </div>

        <div 
          className="flex-1 min-w-0 cursor-pointer"
          onClick={() => onToggle(todo.id)}
        >
          {isEditing ? (
            <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
              <input
                autoFocus
                type="text"
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleEditSubmit()}
                className="w-full bg-gray-50 dark:bg-gray-800 border-none focus:ring-0 p-0 text-gray-900 dark:text-white"
              />
              <button onClick={handleEditSubmit} className="text-green-600 hover:text-green-700">
                <Check size={18} />
              </button>
              <button onClick={() => setIsEditing(false)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>
          ) : (
            <div className="flex flex-col">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
                <div
                  className={`text-base transition-all break-words flex-1 min-w-0 ${
                    isSelected
                      ? 'text-white'
                      : todo.completed
                      ? 'text-gray-400 dark:text-gray-600 line-through'
                      : 'text-gray-900 dark:text-gray-200'
                  }`}
                >
                  {todo.text}
                </div>
                {todo.dueDate && (
                  <div className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                    dueDateInfo?.status === 'overdue' ? 'bg-red-100 text-red-600 dark:bg-red-900/30 animate-pulse' :
                    dueDateInfo?.status === 'today' ? 'bg-orange-100 text-orange-600 dark:bg-orange-900/30' :
                    dueDateInfo?.status === 'tomorrow' ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30' :
                    dueDateInfo?.status === 'soon' ? 'bg-green-100 text-green-600 dark:bg-green-900/30' :
                    'bg-gray-100 text-gray-500 dark:bg-gray-800'
                  }`}>
                    <Calendar size={10} />
                    {dueDateInfo?.label}
                    {todo.dueTime && (
                      <span className="ml-1 border-l border-current pl-1 opacity-70">
                        {(() => {
                          const [hours, minutes] = todo.dueTime.split(':');
                          const h = parseInt(hours);
                          const ampm = h >= 12 ? 'PM' : 'AM';
                          const displayH = h % 12 || 12;
                          return `${displayH}:${minutes} ${ampm}`;
                        })()}
                      </span>
                    )}
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3 mt-1">
                <span className={`text-[10px] uppercase tracking-widest font-bold ${
                  isSelected ? 'text-blue-100' : 'text-gray-400 dark:text-gray-600'
                }`}>
                  {todo.priority} priority
                </span>
                {totalSubTasks > 0 && (
                  <span className={`text-[10px] uppercase tracking-widest font-bold flex items-center gap-1 ${
                    isSelected ? 'text-blue-100' : 'text-gray-400 dark:text-gray-600'
                  }`}>
                    <CheckCircle2 size={10} />
                    {completedSubTasks}/{totalSubTasks} subtasks
                  </span>
                )}
                {(todo.notes || totalSubTasks > 0) && (
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsExpanded(!isExpanded);
                    }}
                    className={`text-[11px] uppercase tracking-widest font-bold flex items-center gap-1 px-2 py-1 rounded-lg transition-colors ${
                      isSelected ? 'text-white hover:bg-white/10' : 'text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20'
                    }`}
                  >
                    {isExpanded ? 'Hide' : 'Show'} Details
                    {isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        <div className={`flex items-center gap-1 transition-all duration-200 ${
          isSelected 
            ? 'opacity-100' 
            : 'opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto'
        }`}>
          {!isEditing && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsEditing(true);
              }}
              className={`p-2 rounded-lg transition-colors ${
                isSelected 
                  ? 'text-blue-100 hover:text-white hover:bg-blue-500' 
                  : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              <Edit2 size={16} />
            </button>
          )}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(todo.id);
            }}
            className={`p-2 rounded-lg transition-colors ${
              isSelected
                ? 'text-blue-100 hover:text-red-200 hover:bg-red-500/20'
                : 'text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20'
            }`}
          >
            <Trash2 size={16} />
          </button>
          
          {/* Custom Selection Box */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onSelect();
            }}
            className={`ml-2 w-5 h-5 rounded-md border-2 transition-all duration-300 flex items-center justify-center ${
              isSelected 
                ? `border-white bg-white text-blue-800` 
                : `border-blue-500 bg-transparent group-hover:border-${todo.completed ? 'green' : 'blue'}-500 group-hover:bg-${todo.completed ? 'green' : 'blue'}-500/5`
            }`}
          >
            {isSelected && <Check size={12} strokeWidth={4} />}
          </button>
        </div>
      </div>

      {/* Expanded Details Section */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="w-full bg-gray-50/50 dark:bg-gray-800/30 border-t border-gray-100 dark:border-gray-800/50 px-6 sm:px-12 py-6 overflow-hidden"
          >
            {todo.notes && (
              <div className="mb-6 last:mb-0">
                <h4 className="text-[10px] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-500 flex items-center gap-1.5 mb-3">
                  <FileText size={12} />
                  Notes
                </h4>
                <div className="bg-white/50 dark:bg-gray-900/50 rounded-xl p-4 border border-gray-100 dark:border-gray-800/50">
                  <p className="text-sm text-gray-800 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
                    {todo.notes}
                  </p>
                </div>
              </div>
            )}

            {(todo.subTasks && todo.subTasks.length > 0) && (
              <div className="space-y-4">
                <h4 className="text-[10px] font-bold uppercase tracking-widest text-gray-500 dark:text-gray-500 flex items-center gap-1.5 mb-3">
                  <CheckCircle2 size={12} />
                  Subtasks
                </h4>
                
                <div className="space-y-2">
                  {todo.subTasks.map((st) => (
                    <div key={st.id} className="flex items-center justify-between group/sub bg-white/30 dark:bg-gray-900/30 p-2 rounded-lg border border-transparent hover:border-gray-100 dark:hover:border-gray-800 transition-all">
                      <button
                        onClick={() => onToggleSubTask(todo.id, st.id)}
                        className={`flex items-center gap-3 text-sm transition-colors ${
                          isSelected 
                            ? 'text-white hover:text-blue-100' 
                            : 'text-gray-800 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                        }`}
                      >
                        {st.completed ? (
                          <CheckCircle2 size={14} className={isSelected ? 'text-blue-200' : 'text-green-500'} />
                        ) : (
                          <Circle size={14} className={isSelected ? 'text-blue-300' : 'text-gray-300 dark:text-gray-700'} />
                        )}
                        <span className={st.completed ? 'line-through opacity-50' : ''}>
                          {st.text}
                        </span>
                      </button>
                      <button
                        onClick={() => onDeleteSubTask(todo.id, st.id)}
                        className={`opacity-0 group-hover/sub:opacity-100 p-1 transition-all ${
                          isSelected ? 'text-blue-200 hover:text-white' : 'text-gray-400 hover:text-red-500'
                        }`}
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleAddSubTask} className="flex items-center gap-2 mt-4 bg-white/50 dark:bg-gray-900/50 p-2 rounded-xl border border-gray-100 dark:border-gray-800/50">
                  <input
                    type="text"
                    value={newSubTaskText}
                    onChange={(e) => setNewSubTaskText(e.target.value)}
                    placeholder="Add a subtask..."
                    className="flex-1 bg-transparent border-none py-1 text-sm outline-none focus:ring-0 dark:text-white placeholder:text-gray-400"
                  />
                  <button
                    type="submit"
                    disabled={!newSubTaskText.trim()}
                    className="p-1.5 bg-blue-500 text-white rounded-lg disabled:opacity-20 transition-all hover:scale-105 active:scale-95"
                  >
                    <Plus size={14} />
                  </button>
                </form>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
