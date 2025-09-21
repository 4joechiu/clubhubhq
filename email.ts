// Email service integration for ClubHubHQ
const getEmailApiUrl = () => {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  if (!supabaseUrl) {
    console.warn('VITE_SUPABASE_URL not configured - email functionality disabled');
    return null;
  }
  return `${supabaseUrl}/functions/v1/send-email`;
};

// Simple email test function
export const testEmailSending = async (testEmail: string): Promise<{ success: boolean; error?: string }> => {
  const apiUrl = getEmailApiUrl();
  if (!apiUrl) {
    return { success: false, error: 'Email API URL not available' };
  }

  const apiKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!apiKey) {
    return { success: false, error: 'API key not configured' };
  }

  try {
    console.log('📧 TESTING: Sending test email to:', testEmail);
    
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        type: 'test',
        to: testEmail,
        data: {
          subject: 'ClubHubHQ Email Test',
          message: 'This is a test email from ClubHubHQ to verify Resend integration is working properly.'
        }
      })
    });

    const result = await response.json();
    
    if (!response.ok) {
      console.error('📧 TESTING: Email API error:', result);
      throw new Error(result.error || 'Failed to send test email');
    }

    console.log('📧 TESTING: Email sent successfully:', result);
    return { success: true };
  } catch (error) {
    console.error('📧 TESTING: Email sending failed:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to send test email' 
    };
  }
};

// Email configuration
const EMAIL_CONFIG = {
  fromAddress: 'ClubHubHQ <onboarding@resend.dev>',
  replyToAddress: 'teamclubhubhq@gmail.com',
  supportAddress: 'teamclubhubhq@gmail.com'
};

interface EmailData {
  type: 'invitation' | 'welcome' | 'event_notification' | 'message_notification' | 'event_reminder';
  to: string;
  data: any;
}

export class EmailService {
  private static async sendEmail(emailData: EmailData): Promise<{ success: boolean; error?: string }> {
    const apiUrl = getEmailApiUrl();
    if (!apiUrl) {
      console.warn('Email API URL not available - skipping email send');
      return { success: false, error: 'Email service not configured' };
    }

    const apiKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
    if (!apiKey) {
      console.warn('Supabase API key not available - skipping email send');
      return { success: false, error: 'API key not configured' };
    }

    try {
      console.log('Sending email:', emailData.type, 'to:', emailData.to);
      
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify(emailData)
      });

      const result = await response.json();
      
      if (!response.ok) {
        console.error('Email API error:', result);
        throw new Error(result.error || 'Failed to send email');
      }

      console.log('Email sent successfully:', result);
      return { success: true };
    } catch (error) {
      console.error('Email sending failed:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to send email' 
      };
    }
  }

  // Send team invitation email
  static async sendInvitation(
    email: string, 
    teamName: string, 
    sport: string,
    season: string,
    roleName: string, 
    invitationLink: string,
    expiresAt: string
  ) {
    return this.sendEmail({
      type: 'invitation',
      to: email,
      data: {
        teamName,
        sport,
        season,
        roleName,
        invitationLink,
        expiresAt,
        dashboardLink: `${window.location.origin}/dashboard`,
        unsubscribeLink: `${window.location.origin}/unsubscribe?email=${encodeURIComponent(email)}`
      }
    });
  }

  // Send welcome email for new users
  static async sendWelcome(
    email: string,
    userName: string,
    trialEndsAt: string
  ) {
    return this.sendEmail({
      type: 'welcome',
      to: email,
      data: {
        userName,
        trialEndsAt,
        dashboardLink: `${window.location.origin}/dashboard`,
        unsubscribeLink: `${window.location.origin}/unsubscribe?email=${encodeURIComponent(email)}`,
        preferencesLink: `${window.location.origin}/settings/notifications`
      }
    });
  }

  // Send new event notification
  static async sendEventNotification(
    email: string,
    teamName: string,
    eventTitle: string,
    eventDate: string,
    eventTime: string,
    location: string,
    eventType: string,
    description?: string,
    eventId?: string
  ) {
    return this.sendEmail({
      type: 'event_notification',
      to: email,
      data: {
        teamName,
        eventTitle,
        eventDate,
        eventTime,
        location,
        eventType,
        description,
        rsvpLink: `${window.location.origin}/events/${eventId}/rsvp`,
        messageLink: `${window.location.origin}/dashboard?tab=events&event=${eventId}`,
        dashboardLink: `${window.location.origin}/dashboard`,
        unsubscribeLink: `${window.location.origin}/unsubscribe?email=${encodeURIComponent(email)}&type=events`
      }
    });
  }

  // Send event reminder (24 hours before)
  static async sendEventReminder(
    email: string,
    teamName: string,
    eventTitle: string,
    eventTime: string,
    location: string,
    eventType: string,
    userResponse?: string,
    description?: string,
    eventId?: string
  ) {
    return this.sendEmail({
      type: 'event_reminder',
      to: email,
      data: {
        teamName,
        eventTitle,
        eventTime,
        location,
        eventType,
        userResponse,
        description,
        rsvpLink: `${window.location.origin}/events/${eventId}/rsvp`,
        eventLink: `${window.location.origin}/dashboard?tab=events&event=${eventId}`,
        unsubscribeLink: `${window.location.origin}/unsubscribe?email=${encodeURIComponent(email)}&type=reminders`
      }
    });
  }

  // Send message notification
  static async sendMessageNotification(
    email: string,
    teamName: string,
    senderName: string,
    senderRole: string,
    content: string,
    messageType: 'announcement' | 'discussion' | 'event_comment',
    priority: 'normal' | 'important' | 'urgent',
    eventTitle?: string,
    messageId?: string
  ) {
    return this.sendEmail({
      type: 'message_notification',
      to: email,
      data: {
        teamName,
        senderName,
        senderRole,
        content,
        messageType,
        priority,
        eventTitle,
        messageLink: `${window.location.origin}/dashboard?tab=messages&message=${messageId}`,
        unsubscribeLink: `${window.location.origin}/unsubscribe?email=${encodeURIComponent(email)}&type=messages`
      }
    });
  }

  // Send bulk emails to team members
  static async sendBulkEmails(
    emails: string[],
    emailType: EmailData['type'],
    data: any
  ): Promise<{ success: boolean; failed: string[]; errors: string[] }> {
    const results = await Promise.allSettled(
      emails.map(email => this.sendEmail({ type: emailType, to: email, data }))
    );

    const failed: string[] = [];
    const errors: string[] = [];

    results.forEach((result, index) => {
      if (result.status === 'rejected' || !result.value.success) {
        failed.push(emails[index]);
        errors.push(result.status === 'rejected' ? result.reason : result.value.error || 'Unknown error');
      }
    });

    return {
      success: failed.length === 0,
      failed,
      errors
    };
  }
}

// Email preference management
export class EmailPreferences {
  private static getStorageKey(email: string): string {
    return `email_prefs_${btoa(email)}`;
  }

  static getPreferences(email: string) {
    try {
      const stored = localStorage.getItem(this.getStorageKey(email));
      return stored ? JSON.parse(stored) : {
        events: true,
        reminders: true,
        messages: true,
        announcements: true,
        digest: false
      };
    } catch {
      return {
        events: true,
        reminders: true,
        messages: true,
        announcements: true,
        digest: false
      };
    }
  }

  static updatePreferences(email: string, preferences: any) {
    try {
      localStorage.setItem(this.getStorageKey(email), JSON.stringify(preferences));
      return true;
    } catch {
      return false;
    }
  }

  static shouldSendEmail(email: string, type: string): boolean {
    const prefs = this.getPreferences(email);
    
    switch (type) {
      case 'event_notification':
        return prefs.events;
      case 'event_reminder':
        return prefs.reminders;
      case 'message_notification':
        return prefs.messages;
      case 'announcement':
        return prefs.announcements;
      case 'digest':
        return prefs.digest;
      default:
        return true; // Send by default for unknown types
    }
  }
}

// Email validation utilities
export const emailUtils = {
  isValidEmail: (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  },

  formatEmailList: (emails: string[]): string[] => {
    return emails
      .map(email => email.trim().toLowerCase())
      .filter(email => emailUtils.isValidEmail(email));
  },

  generateUnsubscribeToken: (email: string): string => {
    // In production, this would be a secure token
    return btoa(`${email}_${Date.now()}`);
  },

  parseUnsubscribeToken: (token: string): { email: string; timestamp: number } | null => {
    try {
      const decoded = atob(token);
      const [email, timestamp] = decoded.split('_');
      return { email, timestamp: parseInt(timestamp) };
    } catch {
      return null;
    }
  }
};