import { useState, useEffect, useMemo, useCallback } from 'react';
import confetti from 'canvas-confetti';
import { Todo, FilterType, PriorityType, SubTask } from './types';
import { TodoInput } from './components/TodoInput';
import { TodoList } from './components/TodoList';
import { FilterBar, SortType } from './components/FilterBar';
import { Settings } from './components/Settings';
import { AuthModal } from './components/AuthModal';
import { CheckCircle2, Search, LayoutList, Undo2, X, LogIn, LogOut, User as UserIcon, Globe } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { auth, db, signInWithGoogle, signOut, handleFirestoreError, OperationType } from './firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, doc, onSnapshot, setDoc, updateDoc, deleteDoc, query, orderBy, writeBatch } from 'firebase/firestore';

const cleanObject = (obj: any) => {
  const cleaned = { ...obj };
  Object.keys(cleaned).forEach(key => {
    if (cleaned[key] === undefined) {
      delete cleaned[key];
    }
  });
  return cleaned;
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [todos, setTodos] = useState<Todo[]>([]);
  const [filter, setFilter] = useState<FilterType>('all');
  const [sortBy, setSortBy] = useState<SortType>('priority');
  const [searchQuery, setSearchQuery] = useState('');
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('tasks-flow-dark-mode');
    return saved === 'true';
  });
  const [lastDeleted, setLastDeleted] = useState<{ todo: Todo; index: number } | null>(null);
  const [showToast, setShowToast] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Firestore Sync
  useEffect(() => {
    if (!user) {
      setTodos([]);
      return;
    }

    const todosRef = collection(db, 'users', user.uid, 'todos');
    const q = query(todosRef, orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const todosData = snapshot.docs.map(doc => doc.data() as Todo);
      setTodos(todosData);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${user.uid}/todos`);
    });

    return () => unsubscribe();
  }, [user]);

  // Tab Title Badge
  useEffect(() => {
    const activeCount = todos.filter(t => !t.completed).length;
    document.title = activeCount > 0 ? `(${activeCount}) TaskFlow` : 'TaskFlow';
  }, [todos]);

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+Z to Undo
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        if (lastDeleted) {
          undoDelete();
        }
      }
      // Escape to clear search
      if (e.key === 'Escape') {
        setSearchQuery('');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lastDeleted]);

  useEffect(() => {
    localStorage.setItem('tasks-flow-dark-mode', String(darkMode));
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const addTodo = async (text: string, priority: PriorityType = 'medium', dueDate?: string, dueTime?: string, notes?: string) => {
    if (!user) {
      setIsAuthModalOpen(true);
      return;
    }
    
    const id = Date.now();
    const newTodo: Todo = {
      id,
      text,
      completed: false,
      createdAt: new Date().toISOString(),
      priority,
      subTasks: [],
    };

    if (dueDate) newTodo.dueDate = dueDate;
    if (dueTime) newTodo.dueTime = dueTime;
    if (notes) newTodo.notes = notes;

    const path = `users/${user.uid}/todos/${id}`;
    try {
      await setDoc(doc(db, path), cleanObject(newTodo));
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const toggleTodo = async (id: number) => {
    if (!user) return;
    const todo = todos.find(t => t.id === id);
    if (!todo) return;

    const path = `users/${user.uid}/todos/${id}`;
    try {
      await updateDoc(doc(db, path), { completed: !todo.completed });
      
      if (!todo.completed) {
        const allDone = todos.every(t => t.id === id ? !todo.completed : t.completed);
        if (allDone && todos.length > 0) {
          confetti({
            particleCount: 150,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444']
          });
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const deleteTodo = async (id: number) => {
    if (!user) return;
    const index = todos.findIndex(t => t.id === id);
    if (index !== -1) {
      setLastDeleted({ todo: todos[index], index });
      setShowToast(true);
      
      const path = `users/${user.uid}/todos/${id}`;
      try {
        await deleteDoc(doc(db, path));
        setTimeout(() => setShowToast(false), 5000);
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    }
  };

  const undoDelete = async () => {
    if (lastDeleted && user) {
      const path = `users/${user.uid}/todos/${lastDeleted.todo.id}`;
      try {
        await setDoc(doc(db, path), cleanObject(lastDeleted.todo));
        setLastDeleted(null);
        setShowToast(false);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    }
  };

  const editTodo = async (id: number, newText: string) => {
    if (!user) return;
    const todo = todos.find(t => t.id === id);
    if (!todo) return;

    const path = `users/${user.uid}/todos/${id}`;
    try {
      await updateDoc(doc(db, path), { text: newText });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const reorderTodos = async (newFilteredTodos: Todo[]) => {
    // Reordering in Firestore is complex without a dedicated 'order' field.
  };

  const toggleSubTask = async (todoId: number, subTaskId: number) => {
    if (!user) return;
    const todo = todos.find(t => t.id === todoId);
    if (!todo) return;

    const path = `users/${user.uid}/todos/${todoId}`;
    try {
      const newSubTasks = todo.subTasks?.map(st => 
        st.id === subTaskId ? { ...st, completed: !st.completed } : st
      );
      await updateDoc(doc(db, path), { subTasks: newSubTasks });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const addSubTask = async (todoId: number, text: string) => {
    if (!user) return;
    const todo = todos.find(t => t.id === todoId);
    if (!todo) return;

    const path = `users/${user.uid}/todos/${todoId}`;
    try {
      const newSubTask: SubTask = {
        id: Date.now(),
        text,
        completed: false
      };
      const newSubTasks = [...(todo.subTasks || []), newSubTask];
      await updateDoc(doc(db, path), { subTasks: newSubTasks });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const deleteSubTask = async (todoId: number, subTaskId: number) => {
    if (!user) return;
    const todo = todos.find(t => t.id === todoId);
    if (!todo) return;

    const path = `users/${user.uid}/todos/${todoId}`;
    try {
      const newSubTasks = todo.subTasks?.filter(st => st.id !== subTaskId);
      await updateDoc(doc(db, path), { subTasks: newSubTasks });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const bulkDelete = async () => {
    if (!user) return;
    const batch = writeBatch(db);
    selectedIds.forEach(id => {
      const ref = doc(db, 'users', user.uid, 'todos', id.toString());
      batch.delete(ref);
    });
    
    try {
      await batch.commit();
      setSelectedIds([]);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/todos/bulk`);
    }
  };

  const bulkToggle = async () => {
    if (!user) return;
    const selectedTodos = todos.filter(t => selectedIds.includes(t.id));
    const allCompleted = selectedTodos.every(t => t.completed);
    
    const batch = writeBatch(db);
    selectedIds.forEach(id => {
      const ref = doc(db, 'users', user.uid, 'todos', id.toString());
      batch.update(ref, { completed: !allCompleted });
    });

    try {
      await batch.commit();
      setSelectedIds([]);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/todos/bulk`);
    }
  };

  const clearCompleted = async () => {
    if (!user) return;
    const completedTodos = todos.filter(t => t.completed);
    const batch = writeBatch(db);
    completedTodos.forEach(todo => {
      const ref = doc(db, 'users', user.uid, 'todos', todo.id.toString());
      batch.delete(ref);
    });

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/todos/clear`);
    }
  };

  const updatePriority = async (id: number, priority: PriorityType) => {
    if (!user) return;
    const todo = todos.find(t => t.id === id);
    if (!todo) return;

    const path = `users/${user.uid}/todos/${id}`;
    try {
      await updateDoc(doc(db, path), { priority });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const filteredTodos = useMemo(() => {
    return todos
      .filter((todo) => {
        const matchesFilter = 
          filter === 'all' || 
          (filter === 'active' && !todo.completed) || 
          (filter === 'completed' && todo.completed);
        
        const matchesSearch = todo.text.toLowerCase().includes(searchQuery.toLowerCase());
        
        return matchesFilter && matchesSearch;
      })
      .sort((a, b) => {
        if (sortBy === 'priority') {
          const priorityMap = { high: 0, medium: 1, low: 2 };
          return priorityMap[a.priority] - priorityMap[b.priority];
        }
        if (sortBy === 'dueDate') {
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
        }
        if (sortBy === 'createdAt') {
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
        return 0;
      });
  }, [todos, filter, searchQuery, sortBy]);

  const activeCount = todos.filter((t) => !t.completed).length;
  const completedCount = todos.filter((t) => t.completed).length;
  const totalCount = todos.length;
  const progress = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const hasCompleted = todos.some((t) => t.completed);
  const dueTodayCount = todos.filter(t => {
    if (!t.dueDate || t.completed) return false;
    const today = new Date().toISOString().split('T')[0];
    return t.dueDate === today;
  }).length;

  if (!isAuthReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-black">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${darkMode ? 'dark' : ''} bg-white dark:bg-black text-gray-900 dark:text-white font-sans selection:bg-black selection:text-white dark:selection:bg-white dark:selection:text-black transition-colors duration-300`}>
      <div className="max-w-2xl mx-auto px-6 py-12 md:py-24">
        <header className="mb-12">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="text-black dark:text-white" size={28} />
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">TaskFlow</h1>
              <div className="flex items-center gap-2 ml-2">
                <Globe size={14} className="text-green-500 animate-pulse" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-green-500">Live Sync</span>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Settings 
                darkMode={darkMode} 
                onToggleDarkMode={() => setDarkMode(!darkMode)} 
                onAccountClick={() => setIsAuthModalOpen(true)}
                onLogout={signOut}
                isAuthenticated={!!user}
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="w-full sm:w-auto">
              {dueTodayCount > 0 && (
                <span className="inline-block px-2 py-0.5 bg-orange-500 text-white text-[10px] font-bold uppercase tracking-widest rounded-full animate-bounce mb-3">
                  {dueTodayCount} Due Today
                </span>
              )}
              {user && (
                <p className="text-gray-700 dark:text-gray-400">Hello {user.displayName || 'User'}</p>
              )}
              <p className="text-gray-700 dark:text-gray-400">Stay organized, stay productive.</p>
            </div>
            <div className="text-left w-full sm:w-auto sm:text-right">
              <div className="text-2xl font-light text-gray-900 dark:text-gray-600">
                {new Date().toLocaleDateString('en-US', { weekday: 'long' })}
              </div>
              <div className="text-sm font-medium text-gray-700 dark:text-gray-400 uppercase tracking-wider">
                {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </div>
            </div>
          </div>
        </header>

        <main className="space-y-6">
          {!user ? (
            <section className="bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/30 rounded-3xl p-8 text-center">
              <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/30 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <UserIcon className="text-blue-500" size={32} />
              </div>
              <h2 className="text-xl font-bold mb-2">Sign up to Sync</h2>
              <p className="text-gray-600 dark:text-gray-400 mb-8 max-w-sm mx-auto">
                Connect your account to access your tasks from any device and keep them safe in the cloud.
              </p>
              <button
                onClick={() => setIsAuthModalOpen(true)}
                className="px-8 py-4 bg-blue-500 hover:bg-blue-600 text-white font-bold rounded-2xl transition-all shadow-xl flex items-center gap-3 mx-auto"
              >
                <LogIn size={20} />
                Get Started
              </button>
            </section>
          ) : (
            <>
              {totalCount > 0 && (
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-bold uppercase tracking-widest text-gray-900 dark:text-gray-600">
                    <span>Progress</span>
                    <span>{progress}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-gray-200 dark:bg-gray-800 rounded-full overflow-hidden border border-gray-100 dark:border-transparent">
                    <div 
                      className="h-full bg-blue-500 transition-all duration-1000 ease-out"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )}

              <section id="todo-input-section" className="space-y-4 relative z-20">
                <TodoInput onAdd={addTodo} />
                
                <div className="relative group">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-900 group-focus-within:text-blue-500 transition-colors" size={18} />
                  <input
                    type="text"
                    placeholder="Search tasks..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-transparent focus:border-blue-500/30 focus:ring-4 focus:ring-blue-500/5 rounded-2xl outline-none transition-all dark:text-white placeholder:text-gray-500 dark:placeholder:text-gray-600 shadow-sm"
                  />
                </div>
              </section>

              {todos.length > 0 && (
                <div className="flex justify-center">
                  <FilterBar
                    currentFilter={filter}
                    onFilterChange={setFilter}
                    currentSort={sortBy}
                    onSortChange={setSortBy}
                    activeCount={activeCount}
                    onClearCompleted={clearCompleted}
                    hasCompleted={hasCompleted}
                  />
                </div>
              )}

              <section id="todo-list-section" className="bg-white dark:bg-gray-900/50 backdrop-blur-sm rounded-3xl p-2 min-h-[300px] flex flex-col border border-gray-200 dark:border-gray-800 shadow-sm">
                <div className="flex-1 p-4">
                  {selectedIds.length > 0 && (
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6 py-3 bg-blue-50/50 dark:bg-blue-900/10 backdrop-blur-md border border-blue-200/50 dark:border-blue-800/50 rounded-2xl mb-4 animate-in fade-in slide-in-from-top-2 shadow-sm">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                        <span className="text-[10px] sm:text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest">
                          {selectedIds.length} items selected
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-1 bg-white/50 dark:bg-gray-800/50 p-1 rounded-xl border border-blue-100 dark:border-blue-900/50 w-full sm:w-auto">
                        <button
                          onClick={bulkToggle}
                          className="flex-1 sm:flex-none px-3 sm:px-4 py-1.5 text-[9px] sm:text-[10px] font-bold text-blue-600 dark:text-blue-400 hover:bg-white dark:hover:bg-gray-700 rounded-lg transition-all uppercase tracking-widest shadow-sm"
                        >
                          Toggle Status
                        </button>
                        <button
                          onClick={bulkDelete}
                          className="flex-1 sm:flex-none px-3 sm:px-4 py-1.5 text-[9px] sm:text-[10px] font-bold text-red-600 dark:text-red-400 hover:bg-white dark:hover:bg-gray-700 rounded-lg transition-all uppercase tracking-widest shadow-sm"
                        >
                          Delete
                        </button>
                        <button
                          onClick={() => setSelectedIds([])}
                          className="flex-1 sm:flex-none px-3 sm:px-4 py-1.5 text-[9px] sm:text-[10px] font-bold text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-lg transition-all uppercase tracking-widest"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                  {filteredTodos.length > 0 ? (
                    <TodoList
                      todos={filteredTodos}
                      onToggle={toggleTodo}
                      onDelete={deleteTodo}
                      onEdit={editTodo}
                      onPriorityChange={updatePriority}
                      onToggleSubTask={toggleSubTask}
                      onAddSubTask={addSubTask}
                      onDeleteSubTask={deleteSubTask}
                      onReorder={reorderTodos}
                      selectedIds={selectedIds}
                      onSelect={(id) => {
                        setSelectedIds(prev => 
                          prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
                        );
                      }}
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full py-12 text-center">
                      <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-2xl flex items-center justify-center mb-4">
                        <LayoutList className="text-gray-400 dark:text-gray-600" size={32} />
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                        {searchQuery ? 'No matches found' : 'All caught up!'}
                      </h3>
                      <p className="text-gray-500 dark:text-gray-400 max-w-[240px]">
                        {searchQuery 
                          ? `We couldn't find anything matching "${searchQuery}"`
                          : 'Enjoy your free time or add a new task to get started.'}
                      </p>
                    </div>
                  )}
                </div>
              </section>
            </>
          )}
        </main>

        <footer className="mt-16 text-center text-xs text-gray-400 dark:text-gray-600 uppercase tracking-[0.2em]">
          Built with precision • {new Date().getFullYear()}
        </footer>

        {/* Undo Toast */}
        <AnimatePresence>
          {showToast && (
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 50 }}
              className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-black dark:bg-white text-white dark:text-black px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-4 z-50 min-w-[300px]"
            >
              <span className="text-sm font-medium flex-1">Task deleted</span>
              <button
                onClick={undoDelete}
                className="flex items-center gap-2 text-blue-400 dark:text-blue-600 hover:underline text-sm font-bold uppercase tracking-wider"
              >
                <Undo2 size={16} />
                Undo
              </button>
              <button
                onClick={() => setShowToast(false)}
                className="p-1 hover:bg-white/10 dark:hover:bg-black/10 rounded-lg transition-colors"
              >
                <X size={16} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
    </div>
  );
}
