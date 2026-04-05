export type FilterType = 'all' | 'active' | 'completed';
export type PriorityType = 'low' | 'medium' | 'high';

export interface SubTask {
  id: number;
  text: string;
  completed: boolean;
}

export interface Todo {
  id: number;
  text: string;
  completed: boolean;
  createdAt: string;
  priority: PriorityType;
  dueDate?: string;
  dueTime?: string;
  notes?: string;
  subTasks?: SubTask[];
}
