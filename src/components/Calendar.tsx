import React, { useState } from 'react';
import { Clock, ChevronLeft, ChevronRight } from 'lucide-react';
import { 
  format, 
  addMonths, 
  subMonths, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  isSameMonth, 
  isSameDay, 
  addDays, 
  eachDayOfInterval,
  isToday
} from 'date-fns';

interface CalendarProps {
  selectedDate?: string;
  selectedTime?: string;
  onSelect: (date: string) => void;
  onTimeSelect: (time: string) => void;
}

export const Calendar: React.FC<CalendarProps> = ({ selectedDate, selectedTime, onSelect, onTimeSelect }) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const selected = selectedDate ? new Date(selectedDate) : undefined;

  const hours = Array.from({ length: 12 }, (_, i) => i + 1);
  const minutes = Array.from({ length: 60 }, (_, i) => i.toString().padStart(2, '0'));
  const periods = ['AM', 'PM'];

  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

  const getCurrentTimeParts = () => {
    if (!selectedTime) return { h: '12', m: '00', p: 'AM' };
    const [h24, m] = selectedTime.split(':');
    const h24Int = parseInt(h24);
    const p = h24Int >= 12 ? 'PM' : 'AM';
    const h12 = h24Int % 12 || 12;
    return { h: h12.toString(), m, p };
  };

  const { h: selH, m: selM, p: selP } = getCurrentTimeParts();

  const handleTimeChange = (newH: string, newM: string, newP: string) => {
    let h24 = parseInt(newH);
    if (newP === 'PM' && h24 < 12) h24 += 12;
    if (newP === 'AM' && h24 === 12) h24 = 0;
    onTimeSelect(`${h24.toString().padStart(2, '0')}:${newM}`);
  };

  const renderHeader = () => {
    return (
      <div className="flex items-center justify-between px-2 mb-4">
        <span className="text-sm font-bold uppercase tracking-widest text-gray-900 dark:text-white">
          {format(currentMonth, 'MMMM yyyy')}
        </span>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={prevMonth}
            className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors text-gray-500"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            onClick={nextMonth}
            className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors text-gray-500"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    );
  };

  const renderDays = () => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return (
      <div className="grid grid-cols-7 mb-2">
        {days.map((day) => (
          <div key={day} className="text-[10px] font-bold uppercase tracking-widest text-gray-900 dark:text-gray-600 text-center">
            {day}
          </div>
        ))}
      </div>
    );
  };

  const renderCells = () => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart);
    const endDate = endOfWeek(monthEnd);

    const calendarDays = eachDayOfInterval({
      start: startDate,
      end: endDate,
    });

    return (
      <div className="grid grid-cols-7 gap-1">
        {calendarDays.map((day) => {
          const isSelected = selected && isSameDay(day, selected);
          const isCurrentMonth = isSameMonth(day, monthStart);
          const isTodayDate = isToday(day);

          return (
            <button
              key={day.toString()}
              type="button"
              onClick={() => onSelect(format(day, 'yyyy-MM-dd'))}
              className={`
                aspect-square flex items-center justify-center text-xs rounded-lg transition-all
                ${!isCurrentMonth ? 'text-gray-300 dark:text-gray-700' : 'text-gray-900 dark:text-gray-300'}
                ${isSelected ? 'bg-blue-500 text-white font-bold shadow-md scale-105' : 'hover:bg-gray-100 dark:hover:bg-gray-800'}
                ${isTodayDate && !isSelected ? 'text-blue-500 font-bold ring-1 ring-blue-500/30' : ''}
              `}
            >
              {format(day, 'd')}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div className="flex flex-col sm:flex-row bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-800 rounded-2xl shadow-xl overflow-hidden max-w-[90vw] sm:max-w-none">
      <div className="p-4 border-b sm:border-b-0 sm:border-r border-gray-300 dark:border-gray-800">
        {renderHeader()}
        {renderDays()}
        {renderCells()}
      </div>
      <div className="w-full sm:w-64 flex flex-col bg-gray-50 dark:bg-gray-800/30">
        <div className="p-4 border-b border-gray-200 dark:border-gray-800">
          <div className="flex items-center gap-2 mb-3">
            <Clock size={14} className="text-blue-500" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-gray-900 dark:text-gray-600">Set Time</span>
          </div>
          <div className="relative group">
            <input
              type="time"
              value={selectedTime || ''}
              onChange={(e) => onTimeSelect(e.target.value)}
              className="w-full bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-800 rounded-xl px-3 py-2 text-xs font-bold text-gray-900 dark:text-gray-300 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all cursor-pointer"
            />
          </div>
        </div>
        
        <div className="flex flex-1 overflow-hidden">
          {/* Hours Column */}
          <div className="flex-1 overflow-y-auto max-h-[240px] p-1 scrollbar-none border-r border-gray-200 dark:border-gray-800">
            {hours.map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => handleTimeChange(h.toString(), selM, selP)}
                className={`w-full text-center py-2 rounded-lg text-[10px] font-bold transition-all ${
                  selH === h.toString()
                    ? 'bg-blue-500 text-white shadow-md'
                    : 'text-gray-900 dark:text-gray-400 hover:bg-white dark:hover:bg-gray-900'
                }`}
              >
                {h}
              </button>
            ))}
          </div>

          {/* Minutes Column */}
          <div className="flex-1 overflow-y-auto max-h-[240px] p-1 scrollbar-none border-r border-gray-200 dark:border-gray-800">
            {minutes.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => handleTimeChange(selH, m, selP)}
                className={`w-full text-center py-2 rounded-lg text-[10px] font-bold transition-all ${
                  selM === m
                    ? 'bg-blue-500 text-white shadow-md'
                    : 'text-gray-900 dark:text-gray-400 hover:bg-white dark:hover:bg-gray-900'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          {/* AM/PM Column */}
          <div className="flex-1 overflow-y-auto max-h-[240px] p-1 scrollbar-none">
            {periods.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => handleTimeChange(selH, selM, p)}
                className={`w-full text-center py-2 rounded-lg text-[10px] font-bold transition-all ${
                  selP === p
                    ? 'bg-blue-500 text-white shadow-md'
                    : 'text-gray-900 dark:text-gray-400 hover:bg-white dark:hover:bg-gray-900'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
