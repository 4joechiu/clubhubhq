import { useState, useEffect } from 'react';
import { TeamAnalytics, AttendanceStats, MemberEngagement, Event, RSVP, User } from '../types';

export const useAnalytics = (teamId: string, events: Event[], rsvps: RSVP[], users: User[]) => {
  const [analytics, setAnalytics] = useState<TeamAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const calculateAnalytics = () => {
      setLoading(true);
      
      // Calculate attendance stats
      const attendanceStats = calculateAttendanceStats(events, rsvps);
      
      // Calculate member engagement
      const engagement = calculateMemberEngagement(users, events, rsvps);
      
      // Calculate event type stats
      const eventTypes = calculateEventTypeStats(events, rsvps);
      
      // Calculate monthly activity
      const monthlyActivity = calculateMonthlyActivity(events);

      const analyticsData: TeamAnalytics = {
        attendance: attendanceStats,
        engagement,
        eventTypes,
        monthlyActivity
      };

      setAnalytics(analyticsData);
      setLoading(false);
    };

    if (events.length > 0) {
      calculateAnalytics();
    } else {
      setLoading(false);
    }
  }, [teamId, events, rsvps, users]);

  return { analytics, loading };
};

const calculateAttendanceStats = (events: Event[], rsvps: RSVP[]): AttendanceStats => {
  const pastEvents = events.filter(event => event.date < new Date());
  
  if (pastEvents.length === 0) {
    return {
      totalEvents: 0,
      averageAttendance: 0,
      attendanceRate: 0,
      trends: []
    };
  }

  const attendanceData = pastEvents.map(event => {
    const eventRsvps = rsvps.filter(rsvp => rsvp.eventId === event.id);
    const yesRsvps = eventRsvps.filter(rsvp => rsvp.status === 'yes').length;
    const totalRsvps = eventRsvps.length;
    
    return {
      date: event.date,
      attendance: yesRsvps,
      total: totalRsvps,
      rate: totalRsvps > 0 ? (yesRsvps / totalRsvps) * 100 : 0
    };
  });

  const totalAttendance = attendanceData.reduce((sum, data) => sum + data.attendance, 0);
  const totalPossible = attendanceData.reduce((sum, data) => sum + data.total, 0);

  return {
    totalEvents: pastEvents.length,
    averageAttendance: pastEvents.length > 0 ? totalAttendance / pastEvents.length : 0,
    attendanceRate: totalPossible > 0 ? (totalAttendance / totalPossible) * 100 : 0,
    trends: attendanceData.sort((a, b) => a.date.getTime() - b.date.getTime())
  };
};

const calculateMemberEngagement = (users: User[], events: Event[], rsvps: RSVP[]): MemberEngagement[] => {
  return users.map(user => {
    const userRsvps = rsvps.filter(rsvp => rsvp.userId === user.id);
    const yesRsvps = userRsvps.filter(rsvp => rsvp.status === 'yes').length;
    const rsvpRate = userRsvps.length > 0 ? (yesRsvps / userRsvps.length) * 100 : 0;
    
    // Calculate engagement score based on various factors
    const engagementScore = Math.min(100, (rsvpRate * 0.6) + (userRsvps.length * 2) + 
      (user.lastActive > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) ? 20 : 0));

    return {
      userId: user.id,
      userName: user.name,
      eventsAttended: yesRsvps,
      rsvpRate,
      messagesPosted: 0, // Would be calculated from messages
      lastActive: user.lastActive,
      engagementScore
    };
  }).sort((a, b) => b.engagementScore - a.engagementScore);
};

const calculateEventTypeStats = (events: Event[], rsvps: RSVP[]) => {
  const typeStats = events.reduce((acc, event) => {
    if (!acc[event.type]) {
      acc[event.type] = { count: 0, totalAttendance: 0 };
    }
    acc[event.type].count++;
    
    const eventRsvps = rsvps.filter(rsvp => rsvp.eventId === event.id && rsvp.status === 'yes');
    acc[event.type].totalAttendance += eventRsvps.length;
    
    return acc;
  }, {} as Record<string, { count: number; totalAttendance: number }>);

  return Object.entries(typeStats).map(([type, stats]) => ({
    type,
    count: stats.count,
    averageAttendance: stats.count > 0 ? stats.totalAttendance / stats.count : 0
  }));
};

const calculateMonthlyActivity = (events: Event[]) => {
  const monthlyData = events.reduce((acc, event) => {
    const monthKey = event.date.toISOString().slice(0, 7); // YYYY-MM
    if (!acc[monthKey]) {
      acc[monthKey] = { events: 0, messages: 0, newMembers: 0 };
    }
    acc[monthKey].events++;
    return acc;
  }, {} as Record<string, { events: number; messages: number; newMembers: number }>);

  return Object.entries(monthlyData).map(([month, data]) => ({
    month,
    ...data
  })).sort((a, b) => a.month.localeCompare(b.month));
};