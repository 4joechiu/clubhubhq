import { Resend } from 'npm:resend@3.2.0';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

interface EmailRequest {
  type: 'invitation' | 'welcome' | 'event_notification' | 'message_notification' | 'event_reminder';
  to: string;
  data: any;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    console.log('Email function called');
    
    const apiKey = Deno.env.get('RESEND_API_KEY');
    if (!apiKey) {
      console.error('RESEND_API_KEY not found in environment');
      throw new Error('Email service not configured - missing API key');
    }
    
    console.log('Resend API key found, initializing...');
    const resend = new Resend(Deno.env.get('RESEND_API_KEY'));
    const { type, to, data }: EmailRequest = await req.json();

    console.log('Email request:', { type, to, dataKeys: Object.keys(data) });

    let emailContent;
    let subject;

    switch (type) {
      case 'invitation':
        subject = `You're invited to join ${data.teamName}!`;
        emailContent = generateInvitationEmail(data);
        break;
      
      case 'welcome':
        subject = 'Welcome to ClubHubHQ!';
        emailContent = generateWelcomeEmail(data);
        break;
      
      case 'event_notification':
        subject = `New Event: ${data.eventTitle}`;
        emailContent = generateEventNotificationEmail(data);
        break;
      
      case 'event_reminder':
        subject = `Reminder: ${data.eventTitle} tomorrow`;
        emailContent = generateEventReminderEmail(data);
        break;
      
      case 'message_notification':
        subject = `${data.teamName}: ${data.messageType === 'announcement' ? 'Team Announcement' : 'New Message'}`;
        emailContent = generateMessageNotificationEmail(data);
        break;
      
      default:
        throw new Error('Invalid email type');
    }

    console.log('Sending email with subject:', subject);

    const { data: emailData, error } = await resend.emails.send({
      from: 'ClubHubHQ <onboarding@resend.dev>',
      replyTo: 'teamclubhubhq@gmail.com',
      to: [to],
      subject,
      html: emailContent,
    });

    if (error) {
      console.error('Resend API error:', error);
      throw error;
    }

    console.log('Email sent successfully:', emailData?.id);

    return new Response(
      JSON.stringify({ success: true, id: emailData?.id }),
      {
        headers: {
          'Content-Type': 'application/json',
          ...corsHeaders,
        },
      }
    );
  } catch (error) {
    console.error('Email sending failed:', error);
    
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to send email' 
      }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          ...corsHeaders,
        },
      }
    );
  }
});

function generateTestEmail(data: any): string {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>ClubHubHQ Email Test</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 0; background-color: #f9fafb; }
        .container { max-width: 600px; margin: 0 auto; background-color: white; }
        .header { background: linear-gradient(135deg, #1e40af 0%, #059669 100%); padding: 30px 20px; text-align: center; }
        .content { padding: 30px 20px; }
        .footer { background: #f9fafb; padding: 20px; text-align: center; color: #6b7280; font-size: 14px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1 style="color: white; margin: 0; font-size: 24px;">📧 Email Test Successful!</h1>
          <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0;">ClubHubHQ Email System</p>
        </div>
        
        <div class="content">
          <h2 style="color: #1f2937; margin-bottom: 16px;">Resend Integration Working!</h2>
          <p style="color: #374151; font-size: 16px; line-height: 1.6;">
            ${data.message || 'This is a test email to verify that the Resend email service is properly configured and working.'}
          </p>
          
          <div style="background: #dbeafe; border-radius: 8px; padding: 16px; margin: 20px 0;">
            <h3 style="color: #1e40af; margin: 0 0 8px;">✅ What This Means:</h3>
            <ul style="color: #1e40af; margin: 0; padding-left: 20px;">
              <li>Resend API key is configured correctly</li>
              <li>Email service is connected and functional</li>
              <li>Ready to send team invitations and notifications</li>
            </ul>
          </div>
          
          <p style="color: #6b7280; font-size: 14px; text-align: center;">
            Test sent at: ${new Date().toLocaleString()}
          </p>
        </div>
        
        <div class="footer">
          <p>© 2025 ClubHubHQ. All rights reserved.</p>
          <p>Contact: <a href="mailto:teamclubhubhq@gmail.com">teamclubhubhq@gmail.com</a></p>
        </div>
      </div>
    </body>
    </html>
  `;
}

function generateInvitationEmail(data: any): string {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Team Invitation</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 0; background-color: #f9fafb; }
        .container { max-width: 600px; margin: 0 auto; background-color: white; }
        .header { background: linear-gradient(135deg, #1e40af 0%, #059669 100%); padding: 40px 20px; text-align: center; }
        .logo { width: 60px; height: 60px; margin: 0 auto 20px; background: rgba(255,255,255,0.2); border-radius: 50%; display: flex; align-items: center; justify-content: center; }
        .content { padding: 40px 20px; }
        .team-card { background: #f3f4f6; border-radius: 12px; padding: 24px; margin: 24px 0; text-align: center; }
        .cta-button { display: inline-block; background: #1d4ed8; color: white; padding: 16px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; margin: 20px 0; }
        .footer { background: #f9fafb; padding: 20px; text-align: center; color: #6b7280; font-size: 14px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <div class="logo">
            <svg width="32" height="32" viewBox="0 0 100 100" fill="white">
              <path d="M50 5 L85 20 L85 45 C85 65 70 80 50 95 C30 80 15 65 15 45 L15 20 Z"/>
            </svg>
          </div>
          <h1 style="color: white; margin: 0; font-size: 28px;">You're Invited!</h1>
          <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0; font-size: 18px;">Join ${data.teamName} on ClubHubHQ</p>
        </div>
        
        <div class="content">
          <p style="font-size: 16px; color: #374151; line-height: 1.6;">
            Hi there! You've been invited to join <strong>${data.teamName}</strong> as a <strong>${data.roleName}</strong>.
          </p>
          
          <div class="team-card">
            <h2 style="margin: 0 0 16px; color: #1f2937;">${data.teamName}</h2>
            <div style="display: flex; justify-content: center; gap: 20px; margin: 16px 0;">
              <div><strong>Sport:</strong> ${data.sport}</div>
              <div><strong>Season:</strong> ${data.season}</div>
            </div>
            <div style="background: #dbeafe; color: #1e40af; padding: 8px 16px; border-radius: 20px; display: inline-block; font-weight: 600;">
              Role: ${data.roleName}
            </div>
          </div>
          
          <p style="font-size: 16px; color: #374151; line-height: 1.6;">
            ClubHubHQ makes team management simple with:
          </p>
          
          <ul style="color: #374151; line-height: 1.8;">
            <li>📅 Easy event scheduling with RSVP tracking</li>
            <li>💬 Team messaging and announcements</li>
            <li>📊 Attendance tracking and team analytics</li>
            <li>📱 Mobile-friendly access anywhere</li>
          </ul>
          
          <div style="text-align: center; margin: 32px 0;">
            <a href="${data.invitationLink}" class="cta-button">
              Accept Invitation & Join Team
            </a>
          </div>
          
          <p style="font-size: 14px; color: #6b7280; text-align: center;">
            This invitation expires on ${data.expiresAt}
          </p>
        </div>
        
        <div class="footer">
          <p>© 2025 ClubHubHQ. All rights reserved.</p>
          <p>Questions? Contact us at <a href="mailto:teamclubhubhq@gmail.com">teamclubhubhq@gmail.com</a></p>
        </div>
      </div>
    </body>
    </html>
  `;
}

function generateWelcomeEmail(data: any): string {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Welcome to ClubHubHQ</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 0; background-color: #f9fafb; }
        .container { max-width: 600px; margin: 0 auto; background-color: white; }
        .header { background: linear-gradient(135deg, #1e40af 0%, #059669 100%); padding: 40px 20px; text-align: center; }
        .content { padding: 40px 20px; }
        .feature-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin: 24px 0; }
        .feature { text-align: center; padding: 20px; background: #f9fafb; border-radius: 8px; }
        .cta-button { display: inline-block; background: #1d4ed8; color: white; padding: 16px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; margin: 20px 0; }
        .footer { background: #f9fafb; padding: 20px; text-align: center; color: #6b7280; font-size: 14px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1 style="color: white; margin: 0; font-size: 32px;">Welcome to ClubHubHQ! 🎉</h1>
          <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0; font-size: 18px;">Your team management journey starts here</p>
        </div>
        
        <div class="content">
          <p style="font-size: 18px; color: #374151; line-height: 1.6;">
            Hi ${data.userName}! Welcome to ClubHubHQ - the complete team management solution for coaches.
          </p>
          
          <div class="feature-grid">
            <div class="feature">
              <div style="font-size: 32px; margin-bottom: 12px;">👥</div>
              <h3 style="margin: 0 0 8px; color: #1f2937;">Team Management</h3>
              <p style="margin: 0; color: #6b7280; font-size: 14px;">Organize your roster and track attendance</p>
            </div>
            <div class="feature">
              <div style="font-size: 32px; margin-bottom: 12px;">📅</div>
              <h3 style="margin: 0 0 8px; color: #1f2937;">Smart Scheduling</h3>
              <p style="margin: 0; color: #6b7280; font-size: 14px;">Create events with automatic RSVP tracking</p>
            </div>
            <div class="feature">
              <div style="font-size: 32px; margin-bottom: 12px;">💬</div>
              <h3 style="margin: 0 0 8px; color: #1f2937;">Team Communication</h3>
              <p style="margin: 0; color: #6b7280; font-size: 14px;">Send announcements and keep everyone connected</p>
            </div>
            <div class="feature">
              <div style="font-size: 32px; margin-bottom: 12px;">📊</div>
              <h3 style="margin: 0 0 8px; color: #1f2937;">Analytics</h3>
              <p style="margin: 0; color: #6b7280; font-size: 14px;">Track team performance and engagement</p>
            </div>
          </div>
          
          <div style="background: #dbeafe; border-radius: 12px; padding: 24px; margin: 32px 0; text-align: center;">
            <h3 style="margin: 0 0 12px; color: #1e40af;">🎁 90-Day Free Trial Started!</h3>
            <p style="margin: 0; color: #1e40af;">
              Full access to all Premium features until ${data.trialEndsAt}
            </p>
          </div>
          
          <div style="text-align: center;">
            <a href="${data.dashboardLink}" class="cta-button">
              Go to Your Dashboard
            </a>
          </div>
          
          <div style="margin-top: 32px; padding-top: 24px; border-top: 1px solid #e5e7eb;">
            <h3 style="color: #1f2937; margin-bottom: 16px;">Quick Start Guide:</h3>
            <ol style="color: #374151; line-height: 1.8; padding-left: 20px;">
              <li>Create your team profile</li>
              <li>Invite players, coaches, and parents</li>
              <li>Schedule your first practice or game</li>
              <li>Send a welcome message to your team</li>
            </ol>
          </div>
        </div>
        
        <div class="footer">
          <p>© 2025 ClubHubHQ. All rights reserved.</p>
          <p>Questions? Contact us at <a href="mailto:teamclubhubhq@gmail.com">teamclubhubhq@gmail.com</a></p>
          <p><a href="${data.unsubscribeLink}">Unsubscribe</a> | <a href="${data.preferencesLink}">Email Preferences</a></p>
        </div>
      </div>
    </body>
    </html>
  `;
}

function generateEventNotificationEmail(data: any): string {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>New Event: ${data.eventTitle}</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 0; background-color: #f9fafb; }
        .container { max-width: 600px; margin: 0 auto; background-color: white; }
        .header { background: linear-gradient(135deg, #1e40af 0%, #059669 100%); padding: 30px 20px; text-align: center; }
        .content { padding: 30px 20px; }
        .event-card { background: #f3f4f6; border-radius: 12px; padding: 24px; margin: 24px 0; }
        .event-details { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin: 20px 0; }
        .detail-item { text-align: center; padding: 12px; background: white; border-radius: 8px; }
        .rsvp-buttons { text-align: center; margin: 24px 0; }
        .rsvp-button { display: inline-block; padding: 12px 24px; margin: 0 8px; border-radius: 8px; text-decoration: none; font-weight: 600; }
        .btn-yes { background: #10b981; color: white; }
        .btn-maybe { background: #f59e0b; color: white; }
        .btn-no { background: #ef4444; color: white; }
        .footer { background: #f9fafb; padding: 20px; text-align: center; color: #6b7280; font-size: 14px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1 style="color: white; margin: 0; font-size: 24px;">📅 New Event Scheduled</h1>
          <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0;">${data.teamName}</p>
        </div>
        
        <div class="content">
          <div class="event-card">
            <h2 style="margin: 0 0 16px; color: #1f2937; text-align: center;">${data.eventTitle}</h2>
            
            <div class="event-details">
              <div class="detail-item">
                <div style="color: #6b7280; font-size: 12px; text-transform: uppercase; font-weight: 600;">Date</div>
                <div style="color: #1f2937; font-weight: 600; margin-top: 4px;">${data.eventDate}</div>
              </div>
              <div class="detail-item">
                <div style="color: #6b7280; font-size: 12px; text-transform: uppercase; font-weight: 600;">Time</div>
                <div style="color: #1f2937; font-weight: 600; margin-top: 4px;">${data.eventTime}</div>
              </div>
              <div class="detail-item">
                <div style="color: #6b7280; font-size: 12px; text-transform: uppercase; font-weight: 600;">Location</div>
                <div style="color: #1f2937; font-weight: 600; margin-top: 4px;">${data.location}</div>
              </div>
              <div class="detail-item">
                <div style="color: #6b7280; font-size: 12px; text-transform: uppercase; font-weight: 600;">Type</div>
                <div style="color: #1f2937; font-weight: 600; margin-top: 4px;">${data.eventType}</div>
              </div>
            </div>
            
            ${data.description ? `<p style="color: #374151; text-align: center; margin: 16px 0;">${data.description}</p>` : ''}
          </div>
          
          <div class="rsvp-buttons">
            <h3 style="color: #1f2937; margin-bottom: 20px;">Will you be attending?</h3>
            <a href="${data.rsvpLink}?response=going" class="rsvp-button btn-yes">✓ I'll be there</a>
            <a href="${data.rsvpLink}?response=maybe" class="rsvp-button btn-maybe">? Maybe</a>
            <a href="${data.rsvpLink}?response=not_going" class="rsvp-button btn-no">✗ Can't make it</a>
          </div>
          
          <p style="color: #6b7280; text-align: center; font-size: 14px;">
            You can also RSVP by logging into your <a href="${data.dashboardLink}">ClubHubHQ dashboard</a>
          </p>
        </div>
        
        <div class="footer">
          <p>© 2025 ClubHubHQ. All rights reserved.</p>
          <p>Contact: <a href="mailto:teamclubhubhq@gmail.com">teamclubhubhq@gmail.com</a></p>
          <p><a href="${data.unsubscribeLink}">Unsubscribe</a> from event notifications</p>
        </div>
      </div>
    </body>
    </html>
  `;
}

function generateEventReminderEmail(data: any): string {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Event Reminder: ${data.eventTitle}</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 0; background-color: #f9fafb; }
        .container { max-width: 600px; margin: 0 auto; background-color: white; }
        .header { background: linear-gradient(135deg, #f59e0b 0%, #dc2626 100%); padding: 30px 20px; text-align: center; }
        .content { padding: 30px 20px; }
        .reminder-card { background: #fef3c7; border: 2px solid #f59e0b; border-radius: 12px; padding: 24px; margin: 24px 0; text-align: center; }
        .footer { background: #f9fafb; padding: 20px; text-align: center; color: #6b7280; font-size: 14px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1 style="color: white; margin: 0; font-size: 24px;">⏰ Event Reminder</h1>
          <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0;">${data.teamName}</p>
        </div>
        
        <div class="content">
          <div class="reminder-card">
            <h2 style="margin: 0 0 16px; color: #92400e;">${data.eventTitle}</h2>
            <p style="margin: 0; color: #92400e; font-size: 18px; font-weight: 600;">
              Tomorrow at ${data.eventTime}
            </p>
            <p style="margin: 8px 0 0; color: #92400e;">
              📍 ${data.location}
            </p>
          </div>
          
          <p style="color: #374151; text-align: center; font-size: 16px;">
            Don't forget about tomorrow's ${data.eventType.toLowerCase()}!
          </p>
          
          ${data.userResponse ? `
            <div style="background: #d1fae5; border-radius: 8px; padding: 16px; margin: 20px 0; text-align: center;">
              <p style="margin: 0; color: #065f46;">
                ✓ You're marked as: <strong>${data.userResponse === 'going' ? 'Going' : data.userResponse === 'maybe' ? 'Maybe' : 'Not Going'}</strong>
              </p>
            </div>
          ` : `
            <div style="background: #fef2f2; border-radius: 8px; padding: 16px; margin: 20px 0; text-align: center;">
              <p style="margin: 0; color: #991b1b;">
                ⚠️ Please RSVP: <a href="${data.rsvpLink}">Click here to respond</a>
              </p>
            </div>
          `}
          
          ${data.description ? `<p style="color: #374151; font-style: italic; text-align: center;">"${data.description}"</p>` : ''}
          
          <div style="text-align: center; margin: 24px 0;">
            <a href="${data.eventLink}" style="display: inline-block; background: #1d4ed8; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600;">
              View Event Details
            </a>
          </div>
        </div>
        
        <div class="footer">
          <p>© 2025 ClubHubHQ. All rights reserved.</p>
          <p>Contact: <a href="mailto:teamclubhubhq@gmail.com">teamclubhubhq@gmail.com</a></p>
          <p><a href="${data.unsubscribeLink}">Unsubscribe</a> from event reminders</p>
        </div>
      </div>
    </body>
    </html>
  `;
}

function generateMessageNotificationEmail(data: any): string {
  const isAnnouncement = data.messageType === 'announcement';
  const priorityColor = data.priority === 'urgent' ? '#dc2626' : data.priority === 'important' ? '#f59e0b' : '#1e40af';
  
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${isAnnouncement ? 'Team Announcement' : 'New Message'}</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 0; background-color: #f9fafb; }
        .container { max-width: 600px; margin: 0 auto; background-color: white; }
        .header { background: linear-gradient(135deg, ${priorityColor} 0%, #059669 100%); padding: 30px 20px; text-align: center; }
        .content { padding: 30px 20px; }
        .message-card { background: #f9fafb; border-left: 4px solid ${priorityColor}; border-radius: 0 8px 8px 0; padding: 24px; margin: 24px 0; }
        .footer { background: #f9fafb; padding: 20px; text-align: center; color: #6b7280; font-size: 14px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1 style="color: white; margin: 0; font-size: 24px;">
            ${isAnnouncement ? '📢 Team Announcement' : '💬 New Message'}
          </h1>
          <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0;">${data.teamName}</p>
        </div>
        
        <div class="content">
          <div style="text-align: center; margin-bottom: 24px;">
            <div style="display: inline-block; background: #f3f4f6; border-radius: 8px; padding: 12px 20px;">
              <strong>From:</strong> ${data.senderName} (${data.senderRole})
            </div>
            ${data.priority !== 'normal' ? `
              <div style="display: inline-block; background: ${priorityColor}; color: white; border-radius: 8px; padding: 8px 16px; margin-left: 8px; font-size: 12px; font-weight: 600; text-transform: uppercase;">
                ${data.priority}
              </div>
            ` : ''}
          </div>
          
          <div class="message-card">
            <div style="color: #374151; font-size: 16px; line-height: 1.6; white-space: pre-wrap;">
              ${data.content}
            </div>
          </div>
          
          ${data.eventTitle ? `
            <div style="background: #ecfdf5; border-radius: 8px; padding: 16px; margin: 20px 0;">
              <p style="margin: 0; color: #065f46; text-align: center;">
                📅 Related to: <strong>${data.eventTitle}</strong>
              </p>
            </div>
          ` : ''}
          
          <div style="text-align: center; margin: 24px 0;">
            <a href="${data.messageLink}" style="display: inline-block; background: #1d4ed8; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600;">
              View in ClubHubHQ
            </a>
          </div>
        </div>
        
        <div class="footer">
          <p>© 2025 ClubHubHQ. All rights reserved.</p>
          <p>Contact: <a href="mailto:teamclubhubhq@gmail.com">teamclubhubhq@gmail.com</a></p>
          <p><a href="${data.unsubscribeLink}">Unsubscribe</a> from ${isAnnouncement ? 'announcements' : 'message notifications'}</p>
        </div>
      </div>
    </body>
    </html>
  `;
}