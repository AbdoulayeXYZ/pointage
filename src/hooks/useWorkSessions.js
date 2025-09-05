import { useState, useEffect } from 'react';
import { WorkSessionService } from '../services/workSessionService';
import { useAuth } from '../contexts/AuthContext';

export const useWorkSessions = (userId = null) => {
  const [activeSession, setActiveSession] = useState(null);
  const [todaySessions, setTodaySessions] = useState([]);
  const [todayStats, setTodayStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { user } = useAuth();

  const targetUserId = userId || user?.id;

  const fetchActiveSession = async () => {
    if (!targetUserId) return;
    
    try {
      const result = await WorkSessionService.getActiveSession();
      if (result.success) {
        setActiveSession(result.session);
      } else {
        setError(result.error);
      }
    } catch (err) {
      console.error('Error fetching active session:', err);
      setError(err.message);
    }
  };

  const fetchTodaySessions = async () => {
    if (!targetUserId) return;
    
    try {
      const result = await WorkSessionService.getTodaySessions(targetUserId);
      if (result.success) {
        setTodaySessions(result.sessions);
        setTodayStats(result.stats);
      } else {
        setError(result.error);
      }
    } catch (err) {
      console.error('Error fetching today sessions:', err);
      setError(err.message);
    }
  };

  const fetchAllData = async () => {
    setLoading(true);
    await Promise.all([
      fetchActiveSession(),
      fetchTodaySessions()
    ]);
    setLoading(false);
  };

  // Actions
  const startSession = async (workspaceData) => {
    try {
      const result = await WorkSessionService.startSession(workspaceData);
      if (result.success) {
        await fetchAllData(); // Refetch data
        return result;
      } else {
        setError(result.error);
        return result;
      }
    } catch (err) {
      console.error('Error starting session:', err);
      const error = err.message;
      setError(error);
      return { success: false, error };
    }
  };

  const endSession = async (sessionData) => {
    try {
      const result = await WorkSessionService.endSession(sessionData);
      if (result.success) {
        await fetchAllData(); // Refetch data
        return result;
      } else {
        setError(result.error);
        return result;
      }
    } catch (err) {
      console.error('Error ending session:', err);
      const error = err.message;
      setError(error);
      return { success: false, error };
    }
  };

  const startBreak = async (breakData) => {
    try {
      const result = await WorkSessionService.startBreak(breakData);
      if (result.success) {
        await fetchActiveSession(); // Refetch active session
        return result;
      } else {
        setError(result.error);
        return result;
      }
    } catch (err) {
      console.error('Error starting break:', err);
      const error = err.message;
      setError(error);
      return { success: false, error };
    }
  };

  const endBreak = async (sessionId) => {
    try {
      const result = await WorkSessionService.endBreak(sessionId);
      if (result.success) {
        await fetchActiveSession(); // Refetch active session
        return result;
      } else {
        setError(result.error);
        return result;
      }
    } catch (err) {
      console.error('Error ending break:', err);
      const error = err.message;
      setError(error);
      return { success: false, error };
    }
  };

  const validateQRCode = async (qrCode) => {
    try {
      const result = await WorkSessionService.validateWorkspaceQR(qrCode);
      return result;
    } catch (err) {
      console.error('Error validating QR code:', err);
      return { success: false, error: err.message };
    }
  };

  const createTimeCorrection = async (correctionData) => {
    try {
      const result = await WorkSessionService.createTimeCorrection(correctionData);
      return result;
    } catch (err) {
      console.error('Error creating time correction:', err);
      return { success: false, error: err.message };
    }
  };

  useEffect(() => {
    if (targetUserId) {
      fetchAllData();
    }
  }, [targetUserId]);

  // Real-time subscription
  useEffect(() => {
    if (!targetUserId) return;

    const subscription = WorkSessionService.subscribeToSessionChanges(
      targetUserId,
      (payload) => {
        console.log('Session change detected:', payload);
        // Refetch data when changes occur
        fetchAllData();
      }
    );

    return () => {
      WorkSessionService.unsubscribeFromSessionChanges(subscription);
    };
  }, [targetUserId]);

  return {
    activeSession,
    todaySessions,
    todayStats,
    loading,
    error,
    actions: {
      startSession,
      endSession,
      startBreak,
      endBreak,
      validateQRCode,
      createTimeCorrection,
      refetch: fetchAllData
    }
  };
};
