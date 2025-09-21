import React, { useState } from 'react';
import { X, MessageSquare, AlertTriangle, Megaphone, Send, Bold, List, Link, Calendar } from 'lucide-react';
import { LoadingSpinner } from './LoadingSpinner';
import { EmailService } from '../lib/email';

interface SendMessageModalProps {
  isVisible: boolean;
  onClose: () => void;
  teamId: string;
  teamName: string;
  eventId?: string;
  eventTitle?: string;
  onMessageSent: () => void;
  userRole: string;
}

const MESSAGE_TYPES = [
  { 
    value: 'announcement', 
    label: 'Team Announcement', 
    description: 'Important information sent via the existing messages system',
    icon: Megaphone,
    requiresPermission: true
  },
  { 
    value: 'discussion', 
    label: 'Team Discussion', 
    description: 'Start a conversation with the team',
    icon: MessageSquare,
    requiresPermission: false
  },
  { 
    value: 'event_comment', 
    label: 'Event Comment', 
    description: 'Comment on a specific event',
    icon: Calendar,
    requiresPermission: false
  }
];

const PRIORITY_LEVELS = [
  { value: 'normal', label: 'Normal', color: 'text-gray-700' },
  { value: 'important', label: 'Important', color: 'text-orange-700' },
  { value: 'urgent', label: 'Urgent', color: 'text-red-700' }
];

export const SendMessageModal: React.FC<SendMessageModalProps> = ({
  isVisible,
  onClose,
  teamId,
  teamName,
  eventId,
  eventTitle,
  onMessageSent,
  userRole
}) => {
  const [formData, setFormData] = useState({
    content: '',
    messageType: eventId ? 'event_comment' : 'discussion',
    priority: 'normal'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canCreateAnnouncements = ['owner', 'head_coach', 'assistant_coach', 'team_manager'].includes(userRole);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setError(null);
  };

  const validateForm = () => {
    if (!formData.content.trim()) {
      setError('Message content is required');
      return false;
    }
    if (formData.content.length > 2000) {
      setError('Message must be less than 2000 characters');
      return false;
    }
    if (formData.messageType === 'announcement' && !canCreateAnnouncements) {
      setError('You do not have permission to create announcements');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setLoading(true);
    setError(null);

    try {
      let messageData;
      
      if (formData.messageType === 'announcement') {
        // Use existing messages table for announcements
        messageData = {
          team_id: teamId,
          sender_id: '', // Will be set by RLS
          subject: `Team Announcement - ${formData.priority.toUpperCase()}`,
          body: formData.content,
          recipients: ['all'] // Send to all team members
        };
        console.log('Creating announcement:', messageData);
        
        // Send email notifications for announcements
        const teamMemberEmails = ['member1@example.com', 'member2@example.com']; // Mock data
        if (teamMemberEmails.length > 0) {
          try {
            const emailResult = await EmailService.sendBulkEmails(
              teamMemberEmails,
              'message_notification',
              {
                teamName,
                senderName: 'Coach Johnson', // Would come from user data
                senderRole: 'Head Coach',
                content: formData.content,
                messageType: 'announcement',
                priority: formData.priority,
                messageId: 'new-message-id'
              }
            );
            if (!emailResult.success) {
              console.warn('Message notification emails failed:', emailResult.errors);
            }
          } catch (emailError) {
            console.warn('Message email error:', emailError);
          }
        }
      } else if (formData.messageType === 'event_comment' && eventId) {
        // Use event_comments table
        messageData = {
          event_id: eventId,
          content: formData.content
        };
        console.log('Creating event comment:', messageData);
      } else {
        // Use team_discussions table
        messageData = {
          team_id: teamId,
          content: formData.content,
          message_type: 'discussion',
          priority: formData.priority
        };
        console.log('Creating team discussion:', messageData);
      }

      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 800));

      onMessageSent();
      onClose();
      
      // Reset form
      setFormData({
        content: '',
        messageType: eventId ? 'event_comment' : 'discussion',
        priority: 'normal'
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send message');
    } finally {
      setLoading(false);
    }
  };

  const formatMessageType = (type: string) => {
    if (type === 'event_comment') return 'Event Comment';
    if (type === 'discussion') return 'Team Discussion';
    return MESSAGE_TYPES.find(t => t.value === type)?.label || type;
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return <AlertTriangle className="w-4 h-4 text-red-600" />;
      case 'important':
        return <AlertTriangle className="w-4 h-4 text-orange-600" />;
      default:
        return null;
    }
  };

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
              <MessageSquare className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-900">Send Message</h2>
              <p className="text-sm text-gray-600">
                {eventTitle ? `Comment on ${eventTitle}` : `Message to ${teamName}`}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Message Type (only if not event comment) */}
          {!eventId && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Message Type
              </label>
              <div className="grid grid-cols-1 gap-3">
                {MESSAGE_TYPES.map(type => {
                  const Icon = type.icon;
                  const isDisabled = type.requiresPermission && !canCreateAnnouncements;
                  
                  return (
                    <label
                      key={type.value}
                      className={`flex items-center p-4 border rounded-lg cursor-pointer transition-colors ${
                        formData.messageType === type.value
                          ? 'border-purple-200 bg-purple-50'
                          : isDisabled
                          ? 'border-gray-200 bg-gray-50 cursor-not-allowed opacity-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name="messageType"
                        value={type.value}
                        checked={formData.messageType === type.value}
                        onChange={(e) => handleInputChange('messageType', e.target.value)}
                        disabled={isDisabled}
                        className="sr-only"
                      />
                      <Icon className={`w-5 h-5 mr-3 ${
                        formData.messageType === type.value ? 'text-purple-600' : 'text-gray-400'
                      }`} />
                      <div className="flex-1">
                        <div className="font-medium text-gray-900">{type.label}</div>
                        <div className="text-sm text-gray-600">{type.description}</div>
                        {isDisabled && (
                          <div className="text-xs text-red-600 mt-1">
                            Requires coach or manager role
                          </div>
                        )}
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* Priority (only for announcements) */}
          {formData.messageType === 'announcement' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Priority Level
              </label>
              <select
                value={formData.priority}
                onChange={(e) => handleInputChange('priority', e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors"
              >
                {PRIORITY_LEVELS.map(priority => (
                  <option key={priority.value} value={priority.value}>
                    {priority.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Message Content */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Message Content <span className="text-red-500">*</span>
            </label>
            
            {/* Formatting Toolbar (placeholder) */}
            <div className="flex items-center space-x-2 p-2 border border-gray-300 rounded-t-lg bg-gray-50">
              <button
                type="button"
                className="p-1 text-gray-500 hover:text-gray-700 transition-colors"
                title="Bold (coming soon)"
              >
                <Bold className="w-4 h-4" />
              </button>
              <button
                type="button"
                className="p-1 text-gray-500 hover:text-gray-700 transition-colors"
                title="List (coming soon)"
              >
                <List className="w-4 h-4" />
              </button>
              <button
                type="button"
                className="p-1 text-gray-500 hover:text-gray-700 transition-colors"
                title="Link (coming soon)"
              >
                <Link className="w-4 h-4" />
              </button>
              <div className="text-xs text-gray-500 ml-auto">
                Rich formatting coming soon
              </div>
            </div>
            
            <textarea
              value={formData.content}
              onChange={(e) => handleInputChange('content', e.target.value)}
              placeholder={
                formData.messageType === 'announcement' 
                  ? 'Share important team information...'
                  : eventId
                  ? 'Add a comment about this event...'
                  : 'Start a conversation with your team...'
              }
              rows={6}
              className="w-full px-4 py-3 border border-gray-300 border-t-0 rounded-b-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors resize-none"
              maxLength={2000}
            />
            <div className="flex justify-between items-center mt-2">
              <div className="text-sm text-gray-500">
                {formData.content.length}/2000 characters
              </div>
              {formData.messageType === 'announcement' && (
                <div className="flex items-center space-x-1 text-sm">
                  {getPriorityIcon(formData.priority)}
                  <span className={PRIORITY_LEVELS.find(p => p.value === formData.priority)?.color}>
                    {PRIORITY_LEVELS.find(p => p.value === formData.priority)?.label} Priority
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Message Preview */}
          {formData.content.trim() && (
            <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-medium text-gray-900">Preview</h4>
                <span className="text-xs text-gray-500">
                  {formatMessageType(formData.messageType)}
                </span>
              </div>
              <div className="text-gray-700 whitespace-pre-wrap">
                {formData.content}
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {/* Submit Button */}
          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !formData.content.trim()}
              className="flex-1 flex items-center justify-center space-x-2 px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <LoadingSpinner size="sm" />
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Send Message</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};