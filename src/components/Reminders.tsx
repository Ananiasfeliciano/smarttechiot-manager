import React, { useState, useEffect, useRef } from 'react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Appointment, AppointmentStatus } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { Bell, Clock, X, AlertCircle } from 'lucide-react';
import { format, parseISO, differenceInMinutes, isSameDay } from 'date-fns';

export default function Reminders() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [notifications, setNotifications] = useState<{ id: string; title: string; time: string }[]>([]);
  const notifiedIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    // Get today's date formatted as yyyy-MM-dd
    const todayStr = format(new Date(), 'yyyy-MM-dd');

    // Subscribe to today's appointments
    const q = query(
      collection(db, 'appointments'),
      where('date', '==', todayStr)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const apps = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Appointment));
      setAppointments(apps);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const checkReminders = () => {
      const now = new Date();
      
      appointments.forEach(app => {
        // Only remind for scheduled or confirmed services
        if (app.status !== AppointmentStatus.SCHEDULED && app.status !== AppointmentStatus.CONFIRMED) return;
        
        // Skip if already notified in this session
        if (notifiedIds.current.has(app.id)) return;

        // Parse start time (expected format HH:mm)
        const [hours, minutes] = app.startTime.split(':').map(Number);
        const startTimeDate = new Date(now);
        startTimeDate.setHours(hours, minutes, 0, 0);

        const diffMinutes = differenceInMinutes(startTimeDate, now);

        // Notify if service starts in 50-60 minutes
        if (diffMinutes > 0 && diffMinutes <= 60) {
          console.log(`[REMINDER] O serviço "${app.title}" começa em ${diffMinutes} minutos (às ${app.startTime}).`);
          
          const newNotification = {
            id: app.id,
            title: app.title,
            time: app.startTime
          };

          setNotifications(prev => [...prev, newNotification]);
          notifiedIds.current.add(app.id);

          // Auto-remove notification after 10 seconds
          setTimeout(() => {
            removeNotification(app.id);
          }, 10000);
        }
      });
    };

    // Check every minute
    const interval = setInterval(checkReminders, 60000);
    
    // Initial check
    checkReminders();

    return () => clearInterval(interval);
  }, [appointments]);

  const removeNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  return (
    <div className="fixed bottom-8 right-8 z-[100] space-y-4 pointer-events-none">
      <AnimatePresence>
        {notifications.map(notification => (
          <motion.div
            key={notification.id}
            initial={{ opacity: 0, x: 50, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 20, scale: 0.9 }}
            className="bg-slate-900 border border-blue-500/30 rounded-2xl shadow-2xl p-4 w-80 pointer-events-auto backdrop-blur-xl relative overflow-hidden group"
          >
            <div className="absolute top-0 left-0 w-1 h-full bg-blue-600"></div>
            <div className="flex items-start gap-4">
              <div className="bg-blue-600/20 p-2 rounded-xl">
                <Bell size={20} className="text-blue-500 animate-bounce" />
              </div>
              <div className="flex-1 space-y-1">
                <div className="flex justify-between items-start">
                  <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest">Lembrete de Serviço</h4>
                  <button onClick={() => removeNotification(notification.id)} className="text-slate-500 hover:text-white transition-colors">
                    <X size={14} />
                  </button>
                </div>
                <p className="text-sm font-bold text-white line-clamp-2">{notification.title}</p>
                <div className="flex items-center gap-2 pt-1">
                  <Clock size={12} className="text-blue-400" />
                  <span className="text-[10px] font-black text-blue-400 uppercase">Inicia às {notification.time}</span>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
