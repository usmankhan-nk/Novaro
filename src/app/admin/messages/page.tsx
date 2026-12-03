'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  Inbox,
  Instagram,
  MessageCircle,
  MessageSquare,
  RefreshCw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import type { IncomingPlatformMessage } from '@/types/server-store';

interface StoreStatus {
  serverStoreEnabled: boolean;
  serverAuthEnabled: boolean;
  metaWebhooksEnabled: boolean;
}

type PlatformFilter = 'all' | 'whatsapp' | 'instagram';

function formatReceivedAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString();
}

function statusBadgeClass(status: string): string {
  if (status === 'replied') return 'bg-sky-950/60 border border-sky-500/40 text-sky-300';
  if (status === 'archived') return 'bg-novaro-darkgrey border border-novaro-border text-novaro-silver';
  return 'bg-emerald-950/60 border border-emerald-500/40 text-emerald-300';
}

export default function AdminMessagesPage() {
  const [status, setStatus] = useState<StoreStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [messages, setMessages] = useState<IncomingPlatformMessage[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messagesError, setMessagesError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [platformFilter, setPlatformFilter] = useState<PlatformFilter>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const connected = Boolean(status?.metaWebhooksEnabled && status?.serverStoreEnabled);

  useEffect(() => {
    let active = true;
    fetch('/api/store/status', { cache: 'no-store' })
      .then((response) => response.json())
      .then((data) => {
        if (!active) return;
        setStatus({
          serverStoreEnabled: Boolean(data?.serverStoreEnabled),
          serverAuthEnabled: Boolean(data?.serverAuthEnabled),
          metaWebhooksEnabled: Boolean(data?.metaWebhooksEnabled),
        });
      })
      .catch(() => {
        if (active) setStatus(null);
      })
      .finally(() => {
        if (active) setStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const loadMessages = useCallback(async () => {
    try {
      const response = await fetch('/api/store/admin', { cache: 'no-store' });
      if (!response.ok) throw new Error('Admin session required');
      const data = await response.json();
      const next: IncomingPlatformMessage[] = Array.isArray(data?.messages) ? data.messages : [];
      setMessages(
        [...next].sort((a, b) => Date.parse(b.receivedAt) - Date.parse(a.receivedAt))
      );
      setMessagesError('');
      setLastUpdated(new Date());
    } catch {
      setMessagesError('Could not load incoming messages. Check the admin session and server store.');
    }
  }, []);

  useEffect(() => {
    if (!connected) return;
    let active = true;
    setMessagesLoading(true);
    void loadMessages().finally(() => {
      if (active) setMessagesLoading(false);
    });
    const interval = window.setInterval(() => {
      void loadMessages();
    }, 15000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [connected, loadMessages]);

  const filteredMessages = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return messages.filter((message) => {
      if (platformFilter !== 'all' && message.platform !== platformFilter) return false;
      if (!query) return true;
      return (
        message.from.toLowerCase().includes(query) ||
        message.text.toLowerCase().includes(query) ||
        (message.to || '').toLowerCase().includes(query)
      );
    });
  }, [messages, platformFilter, searchQuery]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">
            Incoming <span className="text-metallic">Messages</span>
          </h1>
          <p className="text-xs text-novaro-silver/80 mt-1">
            Real WhatsApp and Instagram messages delivered by signed Meta webhooks.
          </p>
        </div>
        {connected && (
          <div className="flex items-center space-x-2 text-[10px] font-mono uppercase tracking-wider text-emerald-300 bg-emerald-950/50 border border-emerald-500/30 rounded-full px-3 py-1.5 self-start">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Webhooks connected</span>
          </div>
        )}
      </div>

      {statusLoading ? (
        <div className="rounded-2xl border border-novaro-border bg-novaro-charcoal/80 p-10 text-center text-xs text-novaro-muted">
          Checking webhook configuration...
        </div>
      ) : !connected ? (
        <section className="rounded-3xl border border-amber-500/30 bg-amber-950/10 p-5 sm:p-7 space-y-5">
          <div className="flex items-start space-x-3">
            <AlertCircle className="w-5 h-5 text-amber-300 mt-0.5 flex-shrink-0" />
            <div>
              <h2 className="text-lg font-bold uppercase tracking-tight text-white">Not Connected</h2>
              <p className="text-xs text-amber-100/80 mt-1 leading-relaxed">
                Incoming messages are not connected, so no conversations are shown. Configure the
                environment variables below and subscribe your Meta app to the webhooks to start
                receiving real messages.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-4 rounded-2xl bg-novaro-black/50 border border-novaro-border space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-white">
                Required environment variables
              </p>
              <p className="text-[11px] text-novaro-silver/80 font-mono break-all">
                NOVARO_META_WEBHOOK_VERIFY_TOKEN
              </p>
              <p className="text-[11px] text-novaro-silver/80 font-mono break-all">
                NOVARO_META_APP_SECRET
              </p>
              <p className="text-[11px] text-novaro-silver/80 font-mono break-all">
                NOVARO_SERVER_STORE=1
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-novaro-black/50 border border-novaro-border space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-white">Meta app setup</p>
              <p className="text-[11px] text-novaro-silver/80 leading-relaxed">
                In Meta for Developers, add the WhatsApp Cloud API and Instagram Messaging webhooks
                to the <span className="font-mono text-white">messages</span> field and point them to{' '}
                <span className="font-mono text-white">/api/webhooks/whatsapp</span> and{' '}
                <span className="font-mono text-white">/api/webhooks/instagram</span>. Use the same
                verify token configured on the server.
              </p>
            </div>
          </div>
        </section>
      ) : (
        <>
          <div className="p-4 sm:p-5 rounded-2xl bg-novaro-charcoal/80 border border-novaro-border flex items-start space-x-3">
            <MessageSquare className="w-4 h-4 text-novaro-silver mt-0.5 flex-shrink-0" />
            <p className="text-[11px] text-novaro-silver/80 leading-relaxed">
              Only messages delivered by Meta to the signed webhook endpoints are recorded here.
              This view refreshes automatically every 15 seconds.
            </p>
          </div>

          {messagesError && (
            <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border bg-red-950/70 border-red-500/40 text-red-300 text-xs">
              <span className="flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{messagesError}</span>
              </span>
              <button
                type="button"
                onClick={() => void loadMessages()}
                className="px-3 py-1 rounded-lg border border-red-400/50 hover:bg-red-900/60 text-[10px] uppercase tracking-wider flex-shrink-0"
              >
                Retry
              </button>
            </div>
          )}

          <div className="p-4 sm:p-5 rounded-2xl bg-novaro-charcoal/80 border border-novaro-border space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-8 relative">
                <Search className="w-4 h-4 text-novaro-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search sender, recipient or message text..."
                  className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl pl-10 pr-4 py-2 text-xs text-white placeholder-novaro-muted focus:outline-none focus:border-novaro-silver transition-colors"
                />
              </div>
              <div className="md:col-span-4">
                <select
                  value={platformFilter}
                  onChange={(event) => setPlatformFilter(event.target.value as PlatformFilter)}
                  aria-label="Filter by platform"
                  className="w-full bg-novaro-black/80 border border-novaro-border rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-novaro-silver transition-colors"
                >
                  <option value="all">All Platforms</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="instagram">Instagram</option>
                </select>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-novaro-muted">
              <span>
                Showing {filteredMessages.length} of {messages.length} received messages
              </span>
              <span className="flex items-center space-x-1.5">
                <RefreshCw className="w-3.5 h-3.5" />
                <span>
                  {lastUpdated ? `Updated ${formatReceivedAt(lastUpdated.toISOString())}` : 'Waiting for first update'}
                </span>
              </span>
            </div>
          </div>

          <div className="rounded-3xl bg-novaro-charcoal/80 border border-novaro-border overflow-hidden shadow-xl">
            <div className="hidden md:grid grid-cols-[110px_180px_1fr_170px_100px_40px] gap-3 px-5 py-3 bg-novaro-black/60 border-b border-novaro-border text-[10px] uppercase font-mono tracking-wider text-novaro-muted">
              <span>Platform</span>
              <span>Sender</span>
              <span>Message</span>
              <span>Received</span>
              <span>Status</span>
              <span />
            </div>

            {messagesLoading && messages.length === 0 ? (
              <div className="py-16 text-center text-xs text-novaro-muted">Loading messages...</div>
            ) : filteredMessages.length === 0 ? (
              <div className="py-16 text-center">
                <Inbox className="w-8 h-8 text-novaro-muted mx-auto mb-3" />
                <p className="text-sm font-semibold text-white">
                  {messages.length === 0
                    ? 'No incoming messages received yet.'
                    : 'No messages match your filters.'}
                </p>
                <p className="text-[11px] text-novaro-muted mt-1">
                  {messages.length === 0
                    ? 'Messages will appear here as soon as Meta delivers a webhook.'
                    : 'Adjust the search or platform filter to see more messages.'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-novaro-border/60">
                {filteredMessages.map((message) => {
                  const expanded = expandedId === message.id;
                  return (
                    <div key={message.id}>
                      <button
                        type="button"
                        onClick={() => setExpandedId(expanded ? null : message.id)}
                        aria-expanded={expanded}
                        className="w-full grid grid-cols-1 md:grid-cols-[110px_180px_1fr_170px_100px_40px] gap-2 md:gap-3 items-start px-4 sm:px-5 py-4 text-left hover:bg-novaro-black/40 transition-colors"
                      >
                        <span
                          className={`inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider border w-fit ${
                            message.platform === 'whatsapp'
                              ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300'
                              : 'bg-fuchsia-950/40 border-fuchsia-500/40 text-fuchsia-300'
                          }`}
                        >
                          {message.platform === 'whatsapp' ? (
                            <MessageCircle className="w-3 h-3" />
                          ) : (
                            <Instagram className="w-3 h-3" />
                          )}
                          <span>{message.platform}</span>
                        </span>
                        <span className="min-w-0">
                          <span className="block font-semibold text-white text-[11px] break-all">
                            {message.from}
                          </span>
                          {message.to && (
                            <span className="block text-[10px] text-novaro-muted font-mono break-all">
                              to {message.to}
                            </span>
                          )}
                          <span className="block text-[10px] text-novaro-muted font-mono break-all md:hidden">
                            {formatReceivedAt(message.receivedAt)}
                          </span>
                        </span>
                        <span className="min-w-0 text-[11px] text-novaro-silver break-words">
                          {message.text || <span className="text-novaro-muted italic">No text content</span>}
                        </span>
                        <span className="hidden md:block font-mono text-[11px] text-novaro-muted">
                          {formatReceivedAt(message.receivedAt)}
                        </span>
                        <span
                          className={`inline-block w-fit px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider ${statusBadgeClass(message.status)}`}
                        >
                          {message.status}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-novaro-muted transition-transform ${expanded ? 'rotate-180' : ''}`}
                        />
                      </button>

                      {expanded && (
                        <div className="px-4 sm:px-5 pb-5 grid grid-cols-1 lg:grid-cols-2 gap-4">
                          <div className="p-4 rounded-2xl bg-novaro-black/50 border border-novaro-border space-y-2 text-[11px]">
                            <p className="text-xs font-bold uppercase tracking-wider text-white">
                              Message detail
                            </p>
                            <p className="break-all">
                              <span className="text-novaro-muted">ID: </span>
                              <span className="font-mono text-white">{message.id}</span>
                            </p>
                            <p className="break-all">
                              <span className="text-novaro-muted">External ID: </span>
                              <span className="font-mono text-white">{message.externalId || '—'}</span>
                            </p>
                            <p className="break-all">
                              <span className="text-novaro-muted">From: </span>
                              <span className="text-white">{message.from}</span>
                            </p>
                            <p className="break-all">
                              <span className="text-novaro-muted">To: </span>
                              <span className="text-white">{message.to || '—'}</span>
                            </p>
                            <p>
                              <span className="text-novaro-muted">Received: </span>
                              <span className="text-white">{formatReceivedAt(message.receivedAt)}</span>
                            </p>
                          </div>
                          <div className="p-4 rounded-2xl bg-novaro-black/50 border border-novaro-border space-y-2">
                            <p className="text-xs font-bold uppercase tracking-wider text-white">
                              Raw webhook payload
                            </p>
                            <pre className="max-h-64 overflow-y-auto whitespace-pre-wrap break-words font-mono text-[10px] leading-relaxed text-novaro-silver bg-novaro-black/70 border border-novaro-border/70 rounded-xl p-3">
                              {JSON.stringify(message.raw ?? null, null, 2)}
                            </pre>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
