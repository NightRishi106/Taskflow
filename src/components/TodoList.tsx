import React, { useState, useRef } from 'react';
import { AnimatePresence, Reorder } from 'motion/react';
import { TodoItem } from './TodoItem';
import { ContextMenu } from './ContextMenu';
import { Todo, PriorityType } from '../types';

interface TodoListProps {
  todos: Todo[];
  onToggle: (id: number) => void;
  onDelete: (id: number) => void;
  onEdit: (id: number, newText: string) => void;
  onPriorityChange: (id: number, priority: PriorityType) => void;
  onToggleSubTask: (todoId: number, subTaskId: number) => void;
  onAddSubTask: (todoId: number, text: string) => void;
  onDeleteSubTask: (todoId: number, subTaskId: number) => void;
  onReorder: (newTodos: Todo[]) => void;
  selectedIds: number[];
  onSelect: (id: number) => void;
}

interface ContextMenuState {
  x: number;
  y: number;
  todo: Todo;
  triggerEdit: () => void;
}

export const TodoList: React.FC<TodoListProps> = ({ 
  todos, 
  onToggle, 
  onDelete, 
  onEdit, 
  onPriorityChange,
  onToggleSubTask,
  onAddSubTask,
  onDeleteSubTask,
  onReorder,
  selectedIds,
  onSelect
}) => {
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleContextMenu = (e: React.MouseEvent, todo: Todo, triggerEdit: () => void) => {
    e.preventDefault();
    if (!containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    setContextMenu({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      todo,
      triggerEdit,
    });
  };

  if (todos.length === 0) {
    return (
      <div className="py-12 text-center">
        <p className="text-gray-400">No tasks found. Time to relax!</p>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <Reorder.Group 
        axis="y" 
        values={todos} 
        onReorder={onReorder}
        className="space-y-3"
      >
        <AnimatePresence mode="popLayout">
          {todos.map((todo) => (
            <Reorder.Item
              key={todo.id}
              value={todo}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="relative"
            >
              <TodoItem
                todo={todo}
                onToggle={onToggle}
                onDelete={onDelete}
                onEdit={onEdit}
                onToggleSubTask={onToggleSubTask}
                onAddSubTask={onAddSubTask}
                onDeleteSubTask={onDeleteSubTask}
                onContextMenu={handleContextMenu}
                isSelected={selectedIds.includes(todo.id)}
                onSelect={() => onSelect(todo.id)}
              />
            </Reorder.Item>
          ))}
        </AnimatePresence>
      </Reorder.Group>

      <AnimatePresence>
        {contextMenu && (
          <ContextMenu
            x={contextMenu.x}
            y={contextMenu.y}
            isCompleted={contextMenu.todo.completed}
            currentPriority={contextMenu.todo.priority}
            onClose={() => setContextMenu(null)}
            onEdit={contextMenu.triggerEdit}
            onToggle={() => onToggle(contextMenu.todo.id)}
            onDelete={() => onDelete(contextMenu.todo.id)}
            onPriorityChange={(priority) => onPriorityChange(contextMenu.todo.id, priority)}
          />
        )}
      </AnimatePresence>
    </div>
  );
};
