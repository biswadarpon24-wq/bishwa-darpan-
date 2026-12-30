"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { toBnNumber } from "@/lib/bangla";
import type { ActivePoll } from "@/lib/data/engagement";

type Result = { option_id: number; label: string; votes: number };

export default function PollWidget({ poll }: { poll: ActivePoll }) {
  const storageKey = `poll:${poll.id}`;
  const [voted, setVoted] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [results, setResults] = useState<Result[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const loadResults = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase.rpc("poll_results", { p_poll_id: poll.id });
    setResults(((data ?? []) as Result[]).map((r) => ({ ...r, votes: Number(r.votes) })));
  }, [poll.id]);

  useEffect(() => {
    try {
      if (localStorage.getItem(storageKey)) setVoted(true);
    } catch {
      // সংরক্ষণ বন্ধ থাকলে প্রতিবার ভোট দেওয়ার ঘর দেখাবে (সার্ভার আবার ঠেকাবে)
    }
  }, [storageKey]);

  useEffect(() => {
    if (voted || poll.closed) void loadResults();
  }, [voted, poll.closed, loadResults]);

  async function vote() {
    if (selected === null) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/polls/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pollId: poll.id, optionId: selected }),
      });
      if (response.ok || response.status === 409) {
        try {
          localStorage.setItem(storageKey, "1");
        } catch {
          // উপেক্ষা
        }
        setVoted(true);
      } else {
        const json = (await response.json()) as { error?: string };
        setMessage(json.error ?? "ভোট দেওয়া যায়নি");
      }
    } catch {
      setMessage("নেটওয়ার্ক সমস্যা");
    }
    setBusy(false);
  }

  const showResults = voted || poll.closed;
  const total = (results ?? []).reduce((sum, r) => sum + r.votes, 0);

  return (
    <section aria-labelledby={`poll-${poll.id}`} className="border-t-[3px] border-brand pt-2">
      <h2 id={`poll-${poll.id}`} className="text-xl font-bold">
        জরিপ
      </h2>
      <p className="mt-1 font-medium">{poll.question}</p>

      {showResults ? (
        <ul className="mt-3 space-y-2">
          {(results ?? []).map((r) => {
            const percent = total > 0 ? Math.round((r.votes / total) * 100) : 0;
            return (
              <li key={r.option_id}>
                <div className="flex justify-between text-sm">
                  <span>{r.label}</span>
                  <span>{toBnNumber(percent)}%</span>
                </div>
                <div className="h-2 rounded bg-rule" aria-hidden="true">
                  <div className="h-2 rounded bg-brand" style={{ width: `${percent}%` }} />
                </div>
              </li>
            );
          })}
          <li className="text-sm text-muted">মোট ভোট: {toBnNumber(total)}</li>
        </ul>
      ) : (
        <div className="mt-3 space-y-2">
          {poll.options.map((option) => (
            <label key={option.id} className="flex min-h-11 items-center gap-2">
              <input
                type="radio"
                name={`poll-${poll.id}`}
                checked={selected === option.id}
                onChange={() => setSelected(option.id)}
                className="h-5 w-5"
              />
              {option.label}
            </label>
          ))}
          <button
            type="button"
            onClick={vote}
            disabled={busy || selected === null}
            className="min-h-11 rounded-md bg-brand px-5 font-bold text-on-brand hover:bg-brand-dark disabled:opacity-60"
          >
            {busy ? "অপেক্ষা করুন…" : "ভোট দিন"}
          </button>
          {message && (
            <p role="alert" className="text-sm">
              {message}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
