import { useEffect, useRef, useState } from 'react';
import styles from './Phase17.module.css';

interface Source {
  title: string;
  url: string;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  sources?: Source[];
}

const SUGGESTIONS = [
  'What should I focus on this week?',
  'Help me answer "Tell me about yourself"',
  'How should I prepare DSA for TCS?',
  'What are common HR questions?',
  'Review my weak areas',
];

export default function CoachChat() {
  const [messages, setMessages]   = useState<Message[]>([]);
  const [input, setInput]         = useState('');
  const [loading, setLoading]     = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [error, setError]         = useState('');
  const bottomRef                 = useRef<HTMLDivElement>(null);
  const textareaRef               = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/coach/history', { credentials: 'include' });
        const d   = await res.json();
        if (d.data?.length) setMessages(d.data);
      } catch (_e) { /* no history yet */ }
      finally { setHistoryLoading(false); }
    })();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (text?: string) => {
    const msg = (text ?? input).trim();
    if (!msg || loading) return;
    setInput('');
    setError('');

    const userMsg: Message = { role: 'user', content: msg };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);

    try {
      const res = await fetch('/api/coach/chat', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: msg }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.message || 'Failed to get response');
      const reply: Message = {
        role: 'assistant',
        content: d.data?.message ?? '',
        sources: d.data?.sources ?? [],
      };
      setMessages(prev => [...prev, reply]);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Something went wrong');
      setMessages(prev => prev.slice(0, -1)); // remove optimistic user message
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearHistory = async () => {
    if (!window.confirm('Clear chat history?')) return;
    await fetch('/api/coach/history', { method: 'DELETE', credentials: 'include' });
    setMessages([]);
  };

  return (
    <div className={styles.page}>
      <div className={styles.chatHeader}>
        <h1 style={{ margin: 0 }}>🤖 AI Coach</h1>
        <span style={{ fontSize: '0.82rem', color: '#718096' }}>
          RAG-powered — uses your profile, gap report & mock data
        </span>
        {messages.length > 0 && (
          <button className={styles.clearBtn} onClick={clearHistory} style={{ marginLeft: 'auto' }}>
            Clear history
          </button>
        )}
      </div>

      <div className={styles.chatWrap}>
        <div className={styles.chatMessages}>
          {historyLoading && (
            <div style={{ textAlign: 'center', color: '#718096' }}>
              <div className={styles.spinner} />
            </div>
          )}

          {!historyLoading && messages.length === 0 && (
            <div>
              <p className={styles.emptyState} style={{ marginBottom: '1rem' }}>
                👋 Hi! I'm your AI Coach. Ask me anything about placement prep.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', justifyContent: 'center' }}>
                {SUGGESTIONS.map(s => (
                  <button
                    key={s}
                    className={`${styles.btn} ${styles.btnOutline}`}
                    style={{ fontSize: '0.82rem' }}
                    onClick={() => sendMessage(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m, i) => (
            <div key={i} className={m.role === 'user' ? styles.msgUser : styles.msgAssistant}>
              <div style={{ whiteSpace: 'pre-wrap' }}>{m.content}</div>
              {m.role === 'assistant' && m.sources && m.sources.length > 0 && (
                <div className={styles.msgSources}>
                  {m.sources.map((s, j) => (
                    <a key={j} href={s.url} className={styles.sourceChip}>
                      📎 {s.title}
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className={styles.msgAssistant}>
              <div className={styles.typingDots}>
                <span /><span /><span />
              </div>
            </div>
          )}

          {error && <p className={styles.error}>{error}</p>}
          <div ref={bottomRef} />
        </div>

        <div className={styles.chatInputRow}>
          <textarea
            ref={textareaRef}
            className={styles.chatInput}
            placeholder="Ask me anything... (Shift+Enter for newline)"
            value={input}
            rows={2}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <button
            className={styles.sendBtn}
            onClick={() => sendMessage()}
            disabled={loading || !input.trim()}
          >
            {loading ? <span className={styles.spinner} /> : '→ Send'}
          </button>
        </div>
      </div>
    </div>
  );
}
