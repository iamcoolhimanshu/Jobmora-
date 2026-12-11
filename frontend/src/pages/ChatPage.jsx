import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  CheckCheck,
  MessageSquare,
  Radio,
  Send,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { chatApi } from '../api/jobmoraApi';
import { extractErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { createAuthenticatedStompClient } from '../utils/stompClient';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';
import { Skeleton } from '../components/Skeleton';
import EmptyState from '../components/EmptyState';
import { formatRelativeTime } from '../utils/formatters';

export default function ChatPage() {
  const { user, role } = useAuth();
  const location = useLocation();

  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(location.state?.activeConversationId || null);
  const [messages, setMessages] = useState([]);
  const [loadingConvos, setLoadingConvos] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);

  const [draft, setDraft] = useState('');
  const [wsConnected, setWsConnected] = useState(false);
  const [typingText, setTypingText] = useState('');
  const [mobileShowThread, setMobileShowThread] = useState(
    Boolean(location.state?.activeConversationId)
  );

  const stompRef = useRef(null);
  const activeIdRef = useRef(activeId);
  activeIdRef.current = activeId;
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 40);
  };

  const loadConversations = useCallback(async () => {
    try {
      setLoadingConvos(true);
      const list = await chatApi.getConversations();
      const arr = Array.isArray(list) ? list : [];
      setConversations(arr);
      if (!activeIdRef.current && arr.length > 0) {
        setActiveId(arr[0].id);
      }
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not load chat conversations'));
    } finally {
      setLoadingConvos(false);
    }
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  // Load messages whenever activeId changes and mark thread read.
  useEffect(() => {
    if (!activeId) return;
    let mounted = true;
    async function fetchThread() {
      try {
        setLoadingMsgs(true);
        const pageData = await chatApi.getMessages(activeId, { page: 0, size: 60 });
        if (!mounted) return;
        setMessages(pageData?.content || []);
        scrollToBottom();
        await chatApi.markRead(activeId);
        setConversations((prev) =>
          prev.map((c) => (c.id === activeId ? { ...c, unreadCount: 0 } : c))
        );
      } catch (err) {
        if (mounted) toast.error(extractErrorMessage(err, 'Could not load messages'));
      } finally {
        if (mounted) setLoadingMsgs(false);
      }
    }
    fetchThread();
    return () => {
      mounted = false;
    };
  }, [activeId]);

  // Connect STOMP over WebSocket at /ws and listen on /user/queue/messages.
  useEffect(() => {
    const client = createAuthenticatedStompClient({
      onConnect: (stomp) => {
        setWsConnected(true);
        stomp.subscribe('/user/queue/messages', (frame) => {
          const event = JSON.parse(frame.body);
          const currentActive = activeIdRef.current;

          if (event.eventType === 'TYPING') {
            if (event.conversationId === currentActive && event.senderEmail !== user?.email) {
              setTypingText(`${event.senderName} is typing...`);
              if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
              typingTimeoutRef.current = setTimeout(() => setTypingText(''), 2500);
            }
            return;
          }

          if (event.eventType === 'READ') {
            if (event.conversationId === currentActive) {
              setMessages((prev) => prev.map((m) => ({ ...m, isRead: true })));
            }
            return;
          }

          // Standard MESSAGE delivery
          if (event.conversationId === currentActive) {
            setTypingText('');
            setMessages((prev) => {
              // Replace optimistic tempClientId message if present, or deduplicate by id.
              if (event.tempClientId && prev.some((m) => m.tempClientId === event.tempClientId)) {
                return prev.map((m) => (m.tempClientId === event.tempClientId ? event : m));
              }
              if (prev.some((m) => m.id === event.id)) {
                return prev;
              }
              return [...prev, event];
            });
            scrollToBottom();

            if (event.senderEmail !== user?.email) {
              chatApi.markRead(event.conversationId).catch(() => {});
            }
          }

          // Update conversation inbox preview & unread counter
          setConversations((prev) => {
            const exists = prev.some((c) => c.id === event.conversationId);
            if (!exists) {
              loadConversations();
              return prev;
            }
            return prev
              .map((c) => {
                if (c.id !== event.conversationId) return c;
                const incrementUnread =
                  event.conversationId !== currentActive && event.senderEmail !== user?.email;
                return {
                  ...c,
                  lastMessagePreview: event.content,
                  lastMessageAt: event.sentAt,
                  unreadCount: incrementUnread ? (c.unreadCount || 0) + 1 : 0,
                };
              })
              .sort((a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0));
          });
        });
      },
      onDisconnect: () => setWsConnected(false),
    });

    stompRef.current = client;
    client.activate();

    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      client.deactivate();
    };
  }, [loadConversations, user?.email]);

  const activeConversation = conversations.find((c) => c.id === activeId) || null;

  const handleTypingChange = (val) => {
    setDraft(val);
    if (activeId && stompRef.current?.connected) {
      stompRef.current.publish({
        destination: '/app/chat.typing',
        body: JSON.stringify({ conversationId: activeId, typing: true }),
      });
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const content = draft.trim();
    if (!content || !activeId) return;

    const tempClientId = `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const optimisticMsg = {
      id: tempClientId,
      tempClientId,
      conversationId: activeId,
      senderId: user?.id,
      senderName: user?.fullName,
      senderEmail: user?.email,
      content,
      sentAt: new Date().toISOString(),
      isRead: false,
      optimistic: true,
    };

    setMessages((prev) => [...prev, optimisticMsg]);
    setDraft('');
    scrollToBottom();

    if (stompRef.current?.connected) {
      stompRef.current.publish({
        destination: '/app/chat.send',
        body: JSON.stringify({
          conversationId: activeId,
          content,
          tempClientId,
        }),
      });
    } else {
      // Seamless REST fallback while WebSocket auto-reconnects
      try {
        const saved = await chatApi.sendMessageRest(activeId, { content, tempClientId });
        setMessages((prev) =>
          prev.map((m) => (m.tempClientId === tempClientId ? saved : m))
        );
      } catch (err) {
        setMessages((prev) => prev.filter((m) => m.tempClientId !== tempClientId));
        toast.error(extractErrorMessage(err, 'Message failed to send'));
      }
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Direct Messages
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {role === 'RECRUITER'
              ? 'Real-time STOMP conversations with shortlisted applicants.'
              : 'Reply directly when a recruiter reaches out regarding your application.'}
          </p>
        </div>

        <Badge variant={wsConnected ? 'emerald' : 'amber'}>
          <Radio className="w-3 h-3" />
          {wsConnected ? 'Live Connected' : 'Reconnecting...'}
        </Badge>
      </div>

      {loadingConvos ? (
        <Skeleton className="h-[560px] w-full" />
      ) : conversations.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No chat conversations yet"
          description={
            role === 'RECRUITER'
              ? 'Click "Chat" on any candidate in your Applicants list or Kanban board to start a conversation.'
              : 'Recruiters initiate conversations when reviewing your applications — once opened, you can reply right here in real time.'
          }
        />
      ) : (
        <Card className="overflow-hidden grid grid-cols-1 md:grid-cols-12 h-[600px]">
          {/* Left Inbox Pane */}
          <div
            className={`md:col-span-4 border-r border-slate-100 dark:border-slate-800 flex flex-col ${
              mobileShowThread ? 'hidden md:flex' : 'flex'
            }`}
          >
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Conversations ({conversations.length})
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
              {conversations.map((c) => {
                const peerName = role === 'RECRUITER' ? c.seekerName : c.recruiterName;
                const selected = c.id === activeId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setActiveId(c.id);
                      setMobileShowThread(true);
                    }}
                    className={`w-full text-left p-4 transition-colors flex items-start gap-3 ${
                      selected
                        ? 'bg-indigo-50/80 dark:bg-indigo-950/60'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-900/60'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-2xl bg-brand-gradient text-white font-bold text-sm flex items-center justify-center shrink-0">
                      {peerName?.charAt(0)?.toUpperCase() || 'U'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {peerName}
                        </p>
                        {c.unreadCount > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-600 text-white">
                            {c.unreadCount}
                          </span>
                        )}
                      </div>
                      {c.jobTitle && (
                        <p className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 truncate">
                          {c.jobTitle}
                        </p>
                      )}
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {c.lastMessagePreview}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Active Thread Pane */}
          <div
            className={`md:col-span-8 flex flex-col h-full ${
              mobileShowThread ? 'flex' : 'hidden md:flex'
            }`}
          >
            {activeConversation ? (
              <>
                {/* Thread Header */}
                <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => setMobileShowThread(false)}
                      className="md:hidden p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {role === 'RECRUITER'
                          ? activeConversation.seekerName
                          : activeConversation.recruiterName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {activeConversation.jobTitle
                          ? `${activeConversation.jobTitle} • ${activeConversation.companyName || ''}`
                          : 'Direct Conversation'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Messages Scroll Viewport */}
                <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-slate-50/40 dark:bg-slate-950/40">
                  {loadingMsgs ? (
                    <Skeleton className="h-40 w-full" />
                  ) : messages.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-12">
                      Send the first message below to kick off the conversation!
                    </p>
                  ) : (
                    messages.map((m) => {
                      const mine = m.senderEmail === user?.email;
                      return (
                        <div
                          key={m.id || m.tempClientId}
                          className={`flex flex-col max-w-[78%] ${
                            mine ? 'ml-auto items-end' : 'mr-auto items-start'
                          }`}
                        >
                          <div
                            className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-sm ${
                              mine
                                ? 'bg-brand-gradient text-white rounded-br-sm'
                                : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200/70 dark:border-slate-700 rounded-bl-sm'
                            }`}
                          >
                            {m.content}
                          </div>
                          <div className="flex items-center gap-1 mt-1 text-[10px] text-slate-400">
                            <span>{formatRelativeTime(m.sentAt)}</span>
                            {mine &&
                              (m.isRead ? (
                                <CheckCheck className="w-3.5 h-3.5 text-indigo-500" />
                              ) : (
                                <Check className="w-3 h-3" />
                              ))}
                          </div>
                        </div>
                      );
                    })
                  )}

                  {typingText && (
                    <p className="text-xs italic text-indigo-600 dark:text-indigo-400 animate-pulse">
                      {typingText}
                    </p>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Message Composer */}
                <form
                  onSubmit={handleSend}
                  className="p-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2.5 bg-white dark:bg-slate-900"
                >
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => handleTypingChange(e.target.value)}
                    placeholder="Write a message..."
                    className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                  />
                  <Button type="submit" variant="primary" size="sm" icon={Send}>
                    Send
                  </Button>
                </form>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-xs text-slate-400">
                Select a conversation on the left
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
