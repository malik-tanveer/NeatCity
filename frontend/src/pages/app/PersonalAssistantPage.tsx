import { useRef, useState } from 'react';
import { Bot, Loader2, Send, UserRound } from 'lucide-react';
import { ErrorBanner, PageHeader } from '../../components/ui';
import { apiService, type ApiUser, type AssistantTurn } from '../../lib/api';
import { extractApiError } from '../../lib/domain';

export function PersonalAssistantPage({ user }: { user: ApiUser }) {
  const [messages, setMessages] = useState<AssistantTurn[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const listRef = useRef<HTMLDivElement>(null);

  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    const message = draft.trim();
    if (!message || busy) return;
    setDraft('');
    setError('');
    const next = [...messages, { role: 'user' as const, content: message }];
    setMessages(next);
    setBusy(true);
    try {
      const response = await apiService.askPersonalAssistant(message, messages.slice(-12));
      setMessages([...next, { role: 'assistant', content: response.answer }]);
      requestAnimationFrame(() => listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' }));
    } catch (issue) {
      setError(extractApiError(issue));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <PageHeader
        eyebrow="Private citizen assistant"
        title={`How can I help, ${user.name.split(' ')[0]}?`}
        description="Ask about your own complaints, notifications, or NeatCity steps. The assistant can explain information but cannot change records or make operational decisions."
      />
      <section className="nc-card overflow-hidden">
        <div ref={listRef} aria-live="polite" className="max-h-[55vh] min-h-72 space-y-4 overflow-y-auto p-4 sm:p-6">
          {messages.length === 0 && (
            <div className="mx-auto flex min-h-64 max-w-md flex-col items-center justify-center text-center">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-50 text-emerald-700"><Bot className="h-6 w-6" /></span>
              <h2 className="mt-4 font-display text-lg font-bold text-navy-900">Your NeatCity account assistant</h2>
              <p className="mt-1 text-sm text-slate-600">Try “What is the status of my latest complaint?” or “How do I report a waste issue?”</p>
              <p className="mt-3 text-xs text-slate-500">Conversation stays in this page session. Answers require the configured AI service.</p>
            </div>
          )}
          {messages.map((item, index) => (
            <div key={`${item.role}-${index}`} className={`flex gap-3 ${item.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {item.role === 'assistant' && <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><Bot className="h-4 w-4" /></span>}
              <p className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed ${item.role === 'user' ? 'bg-navy-900 text-white' : 'bg-slate-50 text-slate-800'}`}>{item.content}</p>
              {item.role === 'user' && <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-sky-50 text-civic-700"><UserRound className="h-4 w-4" /></span>}
            </div>
          ))}
          {busy && <div className="flex items-center gap-2 text-xs text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> Checking your NeatCity context…</div>}
          {error && <ErrorBanner message={error} />}
        </div>
        <form onSubmit={send} className="flex items-end gap-2 border-t border-slate-100 p-3 sm:p-4">
          <label className="sr-only" htmlFor="assistant-message">Ask about your NeatCity account</label>
          <textarea id="assistant-message" value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={2000} rows={2} placeholder="Ask about your complaints or NeatCity…" className="nc-input resize-y" />
          <button type="submit" disabled={busy || !draft.trim()} className="nc-btn-primary h-10 shrink-0 px-3" aria-label="Send message"><Send className="h-4 w-4" /></button>
        </form>
      </section>
    </div>
  );
}
