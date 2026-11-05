import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertTriangle,
  ExternalLink,
  LogOut,
  MessageSquare,
  RefreshCw,
  Send,
  Users,
} from 'lucide-react';
import {
  ChatApiError,
  ChatMessage,
  ChatSpace,
  CONSOLE_CHAT_CONFIG_URL,
  fetchChatSpaces,
  fetchSpaceMessages,
  getAccessToken,
  googleSignIn,
  initAuth,
  logout,
  sendSpaceMessage,
} from '../services/googleChatAuth';

export const GoogleChatHub: React.FC = () => {
  const [needsAuth, setNeedsAuth] = useState<boolean>(true);
  const [user, setUser] = useState<User | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false);

  const [spaces, setSpaces] = useState<ChatSpace[]>([]);
  const [selectedSpace, setSelectedSpace] = useState<ChatSpace | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingSpaces, setLoadingSpaces] = useState<boolean>(false);
  const [loadingMessages, setLoadingMessages] = useState<boolean>(false);

  const [draftMessage, setDraftMessage] = useState<string>('');
  const [pendingConfirmation, setPendingConfirmation] = useState<{
    space: ChatSpace;
    text: string;
  } | null>(null);
  const [isSending, setIsSending] = useState<boolean>(false);

  const [errorState, setErrorState] = useState<{
    message: string;
    isAppNotConfigured?: boolean;
  } | null>(null);

  const loadSpaces = async (token: string) => {
    setLoadingSpaces(true);
    setErrorState(null);
    try {
      const list = await fetchChatSpaces(token);
      setSpaces(list);
      if (list.length > 0) {
        setSelectedSpace(list[0]);
        await loadMessages(token, list[0].name);
      } else {
        setSelectedSpace(null);
        setMessages([]);
      }
    } catch (err: unknown) {
      if (err instanceof ChatApiError) {
        setErrorState({
          message: err.message,
          isAppNotConfigured: err.isAppNotConfigured,
        });
      } else if (err instanceof Error) {
        setErrorState({ message: err.message });
      } else {
        setErrorState({ message: 'Unable to load Google Chat spaces.' });
      }
    } finally {
      setLoadingSpaces(false);
    }
  };

  const loadMessages = async (token: string, spaceName: string) => {
    setLoadingMessages(true);
    setErrorState(null);
    try {
      const msgs = await fetchSpaceMessages(token, spaceName);
      setMessages(msgs);
    } catch (err: unknown) {
      if (err instanceof ChatApiError) {
        setErrorState({
          message: err.message,
          isAppNotConfigured: err.isAppNotConfigured,
        });
      } else if (err instanceof Error) {
        setErrorState({ message: err.message });
      } else {
        setErrorState({ message: 'Unable to load messages for this space.' });
      }
    } finally {
      setLoadingMessages(false);
    }
  };

  useEffect(() => {
    const unsubscribe = initAuth(
      (authedUser, token) => {
        setUser(authedUser);
        setNeedsAuth(false);
        loadSpaces(token);
      },
      () => {
        setUser(null);
        setNeedsAuth(true);
        setSpaces([]);
        setSelectedSpace(null);
        setMessages([]);
      }
    );
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setErrorState(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setUser(result.user);
        setNeedsAuth(false);
        await loadSpaces(result.accessToken);
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Google sign-in was cancelled or failed.';
      setErrorState({ message: msg });
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setNeedsAuth(true);
    setSpaces([]);
    setSelectedSpace(null);
    setMessages([]);
    setErrorState(null);
  };

  const handleSelectSpace = async (space: ChatSpace) => {
    setSelectedSpace(space);
    const token = await getAccessToken();
    if (!token) {
      setNeedsAuth(true);
      return;
    }
    await loadMessages(token, space.name);
  };

  const handleRefresh = async () => {
    const token = await getAccessToken();
    if (!token) {
      setNeedsAuth(true);
      return;
    }
    if (selectedSpace) {
      await loadMessages(token, selectedSpace.name);
    } else {
      await loadSpaces(token);
    }
  };

  // Step 1 of sending: Open mandatory explicit confirmation modal
  const handleRequestSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSpace || !draftMessage.trim()) return;
    setPendingConfirmation({
      space: selectedSpace,
      text: draftMessage.trim(),
    });
  };

  // Step 2 of sending: Execute POST only after explicit user confirmation
  const handleConfirmSend = async () => {
    if (!pendingConfirmation) return;
    const token = await getAccessToken();
    if (!token) {
      setPendingConfirmation(null);
      setNeedsAuth(true);
      return;
    }

    setIsSending(true);
    setErrorState(null);
    try {
      await sendSpaceMessage(
        token,
        pendingConfirmation.space.name,
        pendingConfirmation.text
      );
      setDraftMessage('');
      const targetSpaceName = pendingConfirmation.space.name;
      setPendingConfirmation(null);
      await loadMessages(token, targetSpaceName);
    } catch (err: unknown) {
      setPendingConfirmation(null);
      if (err instanceof ChatApiError) {
        setErrorState({
          message: err.message,
          isAppNotConfigured: err.isAppNotConfigured,
        });
      } else if (err instanceof Error) {
        setErrorState({ message: err.message });
      } else {
        setErrorState({ message: 'Failed to send message to Google Chat.' });
      }
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Header Bar */}
      <div className="px-6 py-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-slate-50/70">
        <div>
          <div className="flex items-center gap-2.5">
            <MessageSquare className="w-5 h-5 text-amber-600 shrink-0" />
            <h3 className="text-2xl font-bold tracking-tight text-slate-900">
              Google Chat Study &amp; Advisor Channels
            </h3>
          </div>
          <p className="text-sm text-slate-600 mt-1">
            Connect your Google Workspace account to view cohort study spaces and message Prodigy Pathways instructors.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {!needsAuth && user ? (
            <>
              <div className="text-right hidden md:block">
                <p className="text-xs font-semibold text-slate-900">
                  {user.displayName || 'Workspace Member'}
                </p>
                <p className="text-xs text-slate-500">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={handleRefresh}
                disabled={loadingSpaces || loadingMessages}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="Refresh spaces and messages"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${
                    loadingSpaces || loadingMessages ? 'animate-spin' : ''
                  }`}
                />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleLogin}
              disabled={isLoggingIn}
              className="gsi-material-button"
            >
              <div className="gsi-material-button-state" />
              <div className="gsi-material-button-content-wrapper">
                <div className="gsi-material-button-icon">
                  <svg
                    version="1.1"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 48 48"
                    style={{ display: 'block' }}
                  >
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                    <path fill="none" d="M0 0h48v48H0z" />
                  </svg>
                </div>
                <span className="gsi-material-button-contents">
                  {isLoggingIn ? 'Connecting...' : 'Sign in with Google'}
                </span>
              </div>
            </button>
          )}
        </div>
      </div>

      {/* Error / Prerequisite Banner */}
      {errorState && (
        <div className="p-5 bg-amber-50 border-b border-amber-200 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-sm text-amber-950 space-y-2">
            <p className="font-semibold">Google Chat Connection Notice</p>
            <p className="text-amber-900">{errorState.message}</p>
            {errorState.isAppNotConfigured && (
              <div className="pt-1">
                <p className="text-xs text-amber-900 mb-2">
                  The Google Chat API requires a Business or Enterprise Google Workspace account and a one-time Chat App configuration in Google Cloud Console:
                </p>
                <a
                  href={CONSOLE_CHAT_CONFIG_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-900 underline hover:text-blue-700"
                >
                  <span>Open Google Chat API Configuration in Cloud Console</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      {needsAuth ? (
        <div className="p-8 md:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-mono uppercase tracking-wider text-amber-700 font-semibold">
              Direct Instructor &amp; Cohort Access
            </p>
            <h4 className="text-2xl font-bold text-slate-900">
              Ask ASE Master Technicians &amp; Admissions Advisors in Real Time
            </h4>
            <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
              Enrolled students and prospective applicants with a Google Workspace account can sign in to browse active certification study rooms, review pinned diagnostic schematics, and send questions directly to our teaching staff.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={handleLogin}
                disabled={isLoggingIn}
                className="gsi-material-button"
              >
                <div className="gsi-material-button-state" />
                <div className="gsi-material-button-content-wrapper">
                  <div className="gsi-material-button-icon">
                    <svg
                      version="1.1"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 48 48"
                      style={{ display: 'block' }}
                    >
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      />
                      <path fill="none" d="M0 0h48v48H0z" />
                    </svg>
                  </div>
                  <span className="gsi-material-button-contents">
                    {isLoggingIn ? 'Connecting...' : 'Sign in with Google'}
                  </span>
                </div>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-lg p-5 space-y-3 text-xs text-slate-600">
            <p className="font-semibold text-slate-900 text-sm">
              Workspace Prerequisites
            </p>
            <p>
              1. Requires a <strong>Business or Enterprise Google Workspace</strong> account with Google Chat enabled (consumer <code className="font-mono">@gmail.com</code> accounts are not supported by the Chat API).
            </p>
            <p>
              2. Requires the Google Chat App to be configured once in{' '}
              <a
                href={CONSOLE_CHAT_CONFIG_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-900 font-medium underline hover:text-blue-700"
              >
                Google Cloud Console
              </a>
              .
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[420px]">
          {/* Left Sidebar: Spaces List */}
          <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 bg-slate-50/50 p-4">
            <div className="flex items-center justify-between px-2 pb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Available Spaces ({spaces.length})
              </span>
            </div>

            {loadingSpaces ? (
              <div className="p-4 text-sm text-slate-500">Loading spaces...</div>
            ) : spaces.length === 0 ? (
              <div className="p-4 text-sm text-slate-600 space-y-2">
                <p>No Google Chat spaces found for this account.</p>
                <p className="text-xs text-slate-500">
                  Create a space in Google Chat or ask your instructor to add you to a cohort room.
                </p>
              </div>
            ) : (
              <ul className="space-y-1">
                {spaces.map((space) => {
                  const isActive = selectedSpace?.name === space.name;
                  return (
                    <li key={space.name}>
                      <button
                        type="button"
                        onClick={() => handleSelectSpace(space)}
                        className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors flex items-center gap-2.5 cursor-pointer ${
                          isActive
                            ? 'bg-slate-900 text-white font-medium'
                            : 'text-slate-700 hover:bg-slate-200/60'
                        }`}
                      >
                        <Users className="w-4 h-4 shrink-0 opacity-75" />
                        <span className="truncate">
                          {space.displayName || space.name}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Right Panel: Messages & Composer */}
          <div className="lg:col-span-8 flex flex-col justify-between">
            <div className="p-5 flex-1 overflow-y-auto max-h-[340px] space-y-3">
              {!selectedSpace ? (
                <div className="h-full flex items-center justify-center text-sm text-slate-500 py-12">
                  Select a Google Chat space to view messages.
                </div>
              ) : loadingMessages ? (
                <div className="text-sm text-slate-500 py-8">
                  Loading conversation...
                </div>
              ) : messages.length === 0 ? (
                <div className="text-sm text-slate-500 py-8">
                  No messages in{' '}
                  <span className="font-semibold text-slate-800">
                    {selectedSpace.displayName || selectedSpace.name}
                  </span>{' '}
                  yet. Start the conversation below.
                </div>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.name}
                    className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-slate-900">
                        {msg.sender?.displayName || msg.sender?.name || 'Member'}
                      </span>
                      {msg.createTime && (
                        <span className="font-mono">
                          {new Date(msg.createTime).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-800 whitespace-pre-wrap">
                      {msg.text || '(Attachment or card message)'}
                    </p>
                  </div>
                ))
              )}
            </div>

            {/* Message Composer */}
            <form
              onSubmit={handleRequestSend}
              className="p-4 border-t border-slate-200 bg-slate-50/40 flex items-center gap-3"
            >
              <input
                type="text"
                value={draftMessage}
                onChange={(e) => setDraftMessage(e.target.value)}
                disabled={!selectedSpace || isSending}
                placeholder={
                  selectedSpace
                    ? `Message ${selectedSpace.displayName || 'space'}...`
                    : 'Select a space first'
                }
                className="flex-1 px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-900"
              />
              <button
                type="submit"
                disabled={!selectedSpace || !draftMessage.trim() || isSending}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send Message</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Mandatory Explicit User Confirmation Modal before Mutating Google Chat */}
      {pendingConfirmation && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-chat-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h4
              id="confirm-chat-title"
              className="text-xl font-bold text-slate-900"
            >
              Confirm Google Chat Message
            </h4>
            <p className="text-sm text-slate-600">
              You are about to post a message to{' '}
              <span className="font-semibold text-slate-900">
                {pendingConfirmation.space.displayName ||
                  pendingConfirmation.space.name}
              </span>
              . Please review your message before sending:
            </p>
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 whitespace-pre-wrap">
              {pendingConfirmation.text}
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setPendingConfirmation(null)}
                disabled={isSending}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmSend}
                disabled={isSending}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
              >
                {isSending ? 'Sending...' : 'Confirm & Send'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
