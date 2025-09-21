import React, { useState, useEffect } from 'react';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LandingPage } from './components/LandingPage';
import { TeamCreationFlow } from './components/TeamCreationFlow';
import { SimplifiedTeamCreation } from './components/SimplifiedTeamCreation';
import { TeamDashboard } from './components/TeamDashboard';
import { InvitationAcceptance } from './components/InvitationAcceptance';
import { PrivacyPolicy } from './components/PrivacyPolicy';
import { TermsOfService } from './components/TermsOfService';
import { UnsubscribePage } from './components/UnsubscribePage';
import { LaunchAnnouncement } from './components/LaunchAnnouncement';
import { WelcomeTour } from './components/WelcomeTour';
import { OnboardingTour } from './components/OnboardingTour';
import { OfflineBanner } from './components/OfflineBanner';
import { useAuthContext } from './components/AuthProvider';
import { useTeams } from './hooks/useTeams';
import { useOffline } from './hooks/useOffline';
import { LoadingSpinner } from './components/LoadingSpinner';
import { measureWebVitals, PerformanceMonitor } from './utils/performance';
import { setUserId } from './utils/errorTracking';

type AppView = 'landing' | 'dashboard' | 'create-team' | 'invite' | 'privacy' | 'terms' | 'unsubscribe';

function App() {
  const { user, isAuthenticated, loading: authLoading } = useAuthContext();
  const { teams, loading: teamsLoading, createTeam } = useTeams();
  const isOffline = useOffline();
  
  const [currentView, setCurrentView] = useState<AppView>('landing');
  const [selectedTeam, setSelectedTeam] = useState<any>(null);
  const [showTeamCreation, setShowTeamCreation] = useState(false);
  const [showLaunchAnnouncement, setShowLaunchAnnouncement] = useState(false);
  const [showWelcomeTour, setShowWelcomeTour] = useState(false);
  const [showOnboardingTour, setShowOnboardingTour] = useState(false);
  const [invitationToken, setInvitationToken] = useState<string | null>(null);

  // Initialize performance monitoring
  useEffect(() => {
    measureWebVitals();
    
    // Track user for error reporting
    if (user?.id) {
      setUserId(user.id);
    }
  }, [user]);

  // Handle URL routing
  useEffect(() => {
    const path = window.location.pathname;
    const searchParams = new URLSearchParams(window.location.search);
    
    if (path.startsWith('/invite/')) {
      const token = path.split('/invite/')[1];
      setInvitationToken(token);
      setCurrentView('invite');
    } else if (path === '/privacy') {
      setCurrentView('privacy');
    } else if (path === '/terms') {
      setCurrentView('terms');
    } else if (path === '/unsubscribe') {
      setCurrentView('unsubscribe');
    } else if (isAuthenticated && teams.length > 0) {
      setCurrentView('dashboard');
      if (!selectedTeam && teams.length > 0) {
        setSelectedTeam(teams[0]);
      }
    } else if (isAuthenticated) {
      setCurrentView('create-team');
    } else {
      setCurrentView('landing');
    }
  }, [isAuthenticated, teams, selectedTeam]);

  // Show launch announcement for new users
  useEffect(() => {
    if (isAuthenticated && teams.length === 0) {
      const hasSeenAnnouncement = localStorage.getItem('seen_launch_announcement');
      if (!hasSeenAnnouncement) {
        setShowLaunchAnnouncement(true);
      }
    }
  }, [isAuthenticated, teams]);

  // Show onboarding tour for teams with no activity
  useEffect(() => {
    if (selectedTeam && isAuthenticated) {
      const hasSeenOnboarding = localStorage.getItem(`onboarding_${selectedTeam.id}`);
      if (!hasSeenOnboarding) {
        setShowOnboardingTour(true);
      }
    }
  }, [selectedTeam, isAuthenticated]);

  const handleCreateTeam = () => {
    if (isAuthenticated) {
      setShowTeamCreation(true);
    } else {
      setCurrentView('landing');
      // Scroll to signup form
      setTimeout(() => {
        const signupForm = document.querySelector('form');
        signupForm?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  };

  const handleTeamCreated = (team: any) => {
    setSelectedTeam(team);
    setShowTeamCreation(false);
    setCurrentView('dashboard');
    
    // Show welcome tour for new teams
    setShowWelcomeTour(true);
  };

  const handleUpgrade = () => {
    console.log('Upgrade to Premium clicked');
    // This would integrate with Stripe for payments
    alert('Premium upgrade coming soon! Contact teamclubhubhq@gmail.com for early access.');
  };

  const handleInvitationAccepted = (teamId: string) => {
    // Find the team and set it as selected
    const team = teams.find(t => t.id === teamId);
    if (team) {
      setSelectedTeam(team);
    }
    setCurrentView('dashboard');
    setInvitationToken(null);
  };

  const handleInvitationError = (error: string) => {
    console.error('Invitation error:', error);
    setCurrentView('landing');
    setInvitationToken(null);
    alert(error);
  };

  // Loading state
  if (authLoading || (isAuthenticated && teamsLoading)) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <LoadingSpinner size="lg" />
          <p className="text-gray-600 mt-4">Loading ClubHubHQ...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <OfflineBanner isOffline={isOffline} />
      
      {/* Main App Content */}
      {currentView === 'landing' && (
        <LandingPage
          onCreateTeam={handleCreateTeam}
          onViewPrivacy={() => setCurrentView('privacy')}
          onViewTerms={() => setCurrentView('terms')}
        />
      )}

      {currentView === 'create-team' && (
        <ProtectedRoute>
          <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Create Your First Team</h2>
              <p className="text-gray-600 mb-6">Get started by setting up your team profile</p>
              <button
                onClick={() => setShowTeamCreation(true)}
                className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold"
              >
                Create Team
              </button>
            </div>
          </div>
        </ProtectedRoute>
      )}

      {currentView === 'dashboard' && selectedTeam && (
        <ProtectedRoute>
          <TeamDashboard
            selectedTeam={selectedTeam}
            onCreateEvent={() => console.log('Create event from dashboard')}
            onSendMessage={() => console.log('Send message from dashboard')}
            onUpgrade={handleUpgrade}
          />
        </ProtectedRoute>
      )}

      {currentView === 'invite' && invitationToken && (
        <InvitationAcceptance
          token={invitationToken}
          onAccepted={handleInvitationAccepted}
          onError={handleInvitationError}
        />
      )}

      {currentView === 'privacy' && (
        <PrivacyPolicy onBack={() => setCurrentView('landing')} />
      )}

      {currentView === 'terms' && (
        <TermsOfService onBack={() => setCurrentView('landing')} />
      )}

      {currentView === 'unsubscribe' && (
        <UnsubscribePage onBack={() => setCurrentView('landing')} />
      )}

      {/* Modals */}
      <SimplifiedTeamCreation
        isVisible={showTeamCreation}
        onClose={() => setShowTeamCreation(false)}
        onTeamCreated={handleTeamCreated}
      />

      <LaunchAnnouncement
        isVisible={showLaunchAnnouncement}
        onClose={() => {
          setShowLaunchAnnouncement(false);
          localStorage.setItem('seen_launch_announcement', 'true');
        }}
        onGetStarted={handleCreateTeam}
      />

      <WelcomeTour
        isVisible={showWelcomeTour}
        onComplete={() => {
          setShowWelcomeTour(false);
          setShowOnboardingTour(true);
        }}
        onSkip={() => setShowWelcomeTour(false)}
        onCreateTeam={handleCreateTeam}
        onAddEvent={() => console.log('Add event from tour')}
        onInviteMember={() => console.log('Invite member from tour')}
      />

      <OnboardingTour
        isVisible={showOnboardingTour}
        onComplete={() => {
          setShowOnboardingTour(false);
          if (selectedTeam) {
            localStorage.setItem(`onboarding_${selectedTeam.id}`, 'true');
          }
        }}
        onSkip={() => {
          setShowOnboardingTour(false);
          if (selectedTeam) {
            localStorage.setItem(`onboarding_${selectedTeam.id}`, 'true');
          }
        }}
      />
    </div>
  );
}

export default App;