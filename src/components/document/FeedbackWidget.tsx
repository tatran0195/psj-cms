import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ThumbsUp, ThumbsDown, Check, Send } from 'lucide-react';

interface FeedbackWidgetProps {
  /** Document path — feedback state resets when this changes. */
  path: string;
}

type Vote = 'up' | 'down' | null;

export function FeedbackWidget({ path }: FeedbackWidgetProps) {
  const [vote, setVote] = useState<Vote>(null);
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);

  // Reset when navigating between documents
  useEffect(() => {
    setVote(null);
    setComment('');
    setSubmitted(false);
  }, [path]);

  const submit = () => {
    // Production: POST to feedback endpoint → SQLite `feedback` table
    console.log('[feedback]', { path, vote, comment });
    setSubmitted(true);
  };

  return (
    <div
      data-feedback-widget
      className="mt-10 rounded-lg border p-4 print:hidden"
      style={{ borderColor: 'var(--color-border)', background: 'var(--color-surface)' }}
    >
      <AnimatePresence mode="wait">
        {submitted ? (
          <motion.div
            key="thanks"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2 py-1"
          >
            <span
              className="flex h-7 w-7 items-center justify-center rounded-full"
              style={{ background: 'var(--color-accent-teal-bg)' }}
            >
              <Check className="h-4 w-4" style={{ color: 'var(--color-accent-teal)' }} />
            </span>
            <p className="text-[13px] font-medium" style={{ color: 'var(--color-text-primary)' }}>
              Thanks for the feedback — it helps us improve the docs.
            </p>
          </motion.div>
        ) : (
          <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[13.5px] font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                Was this page helpful?
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setVote(vote === 'up' ? null : 'up')}
                  className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-[12px] font-medium transition-colors"
                  style={{
                    borderColor: vote === 'up' ? 'var(--color-accent-teal)' : 'var(--color-border)',
                    color: vote === 'up' ? 'var(--color-accent-teal)' : 'var(--color-text-secondary)',
                    background: vote === 'up' ? 'var(--color-accent-teal-bg)' : 'transparent',
                  }}
                  aria-pressed={vote === 'up'}
                >
                  <ThumbsUp className="h-3.5 w-3.5" /> Yes
                </button>
                <button
                  onClick={() => setVote(vote === 'down' ? null : 'down')}
                  className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-[12px] font-medium transition-colors"
                  style={{
                    borderColor: vote === 'down' ? '#f59e0b' : 'var(--color-border)',
                    color: vote === 'down' ? '#f59e0b' : 'var(--color-text-secondary)',
                    background: vote === 'down' ? 'rgba(245,158,11,0.1)' : 'transparent',
                  }}
                  aria-pressed={vote === 'down'}
                >
                  <ThumbsDown className="h-3.5 w-3.5" /> No
                </button>
              </div>
            </div>

            {/* Optional comment appears after voting */}
            <AnimatePresence>
              {vote && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="mt-3 flex gap-2">
                    <input
                      type="text"
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && submit()}
                      placeholder={vote === 'up' ? 'What worked well? (optional)' : 'What was missing or unclear? (optional)'}
                      className="min-w-0 flex-1 rounded-md border bg-transparent px-3 py-1.5 text-[12.5px] outline-none focus:border-[var(--color-accent-teal)]"
                      style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' }}
                    />
                    <button
                      onClick={submit}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-semibold text-white transition-colors hover:opacity-90"
                      style={{ background: 'var(--color-accent-teal)' }}
                    >
                      <Send className="h-3.5 w-3.5" /> Send
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
