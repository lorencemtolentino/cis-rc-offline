import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { questions, topics } from "./questions";
import "./style.css";

const key = "cisrc-offline-v3";
const sessionKey = "cisrc-offline-session-v1";
const saved = () => {
  try {
    return JSON.parse(localStorage.getItem(key)) || [];
  } catch {
    return [];
  }
};
const restore = () => {
  try {
    return JSON.parse(localStorage.getItem(sessionKey)) || {};
  } catch {
    return {};
  }
};
const initial = restore();

function App() {
  const [view, V] = useState(initial.view || "practice"),
    [topic, T] = useState(initial.topic || "All topics"),
    [level, L] = useState(initial.level || "All levels"),
    [attempts, A] = useState(saved),
    [deck, D] = useState(() =>
      Array.isArray(initial.deckIds)
        ? initial.deckIds
            .map((id) => questions.find((q) => q.id === id))
            .filter(Boolean)
        : [],
    ),
    [idx, I] = useState(initial.idx || 0),
    [selected, S] = useState(initial.selected || []),
    [feedback, F] = useState(initial.feedback ?? null),
    [answers, R] = useState(initial.answers || []),
    [mode, M] = useState(initial.mode || "practice"),
    [done, Z] = useState(initial.done || false),
    [seconds, C] = useState(
      initial.deadline
        ? Math.max(0, Math.ceil((initial.deadline - Date.now()) / 1000))
        : 5400,
    ),
    [deadline, B] = useState(initial.deadline || null);

  const exportBackup = () => {
    const payload = {
      format: "cisrc-offline-backup",
      version: 1,
      exportedAt: new Date().toISOString(),
      progress: attempts,
      session: {
        view,
        topic,
        level,
        deckIds: deck.map((q) => q.id),
        idx,
        selected,
        feedback,
        answers,
        mode,
        done,
        deadline,
      },
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cis-rc-progress-backup.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const importBackup = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      if (file.size > 1024 * 1024) throw Error("Backup is too large");
      const data = JSON.parse(await file.text());
      if (
        data.format !== "cisrc-offline-backup" ||
        !Array.isArray(data.progress) ||
        data.progress.length > 10000 ||
        !data.progress.every(
          (x) => topics.includes(x.topic) && typeof x.correct === "boolean",
        )
      )
        throw Error("Invalid CIS-RC backup");
      if (
        !window.confirm(
          "Replace saved progress and current session with this backup?",
        )
      )
        return;
      localStorage.setItem(key, JSON.stringify(data.progress));
      if (
        data.session &&
        Array.isArray(data.session.deckIds) &&
        data.session.deckIds.every((id) => questions.some((q) => q.id === id))
      ) {
        localStorage.setItem(sessionKey, JSON.stringify(data.session));
      } else {
        localStorage.removeItem(sessionKey);
      }
      window.location.reload();
    } catch (err) {
      alert("Could not restore backup: " + err.message);
    } finally {
      e.target.value = "";
    }
  };

  const q = deck[idx];
  const active = deck.length > 0 && !done;
  const total = attempts.length,
    correct = attempts.filter((x) => x.correct).length;
  const persist = (items) => {
    const a = [...attempts, ...items];
    A(a);
    localStorage.setItem(key, JSON.stringify(a));
  };
  const weakest = topics
    .map((t) => {
      const a = attempts.filter((x) => x.topic === t);
      return {
        topic: t,
        answered: a.length,
        accuracy: a.length ? a.filter((x) => x.correct).length / a.length : 1,
      };
    })
    .filter((x) => x.answered > 0)
    .sort((a, b) => a.accuracy - b.accuracy || b.answered - a.answered)[0];
  const start = (m) => {
    const focusTopic =
      topic === "All topics" ? weakest?.topic || "Entity Framework" : topic;
    const pool =
      m === "mock"
        ? questions
        : m === "focus"
          ? questions.filter((x) => x.topic === focusTopic)
          : questions.filter(
              (x) =>
                (topic === "All topics" || x.topic === topic) &&
                (level === "All levels" || x.difficulty === level),
            );
    if (m === "focus") T(focusTopic);
    D(
      [...pool]
        .sort(() => Math.random() - 0.5)
        .slice(0, m === "mock" ? 60 : m === "focus" ? 20 : pool.length),
    );
    I(0);
    S([]);
    F(null);
    R([]);
    Z(false);
    C(5400);
    B(m === "mock" ? Date.now() + 5400000 : null);
    M(m);
    V("practice");
  };

  const finish = (items) => {
    Z(true);
    persist(items.map((x) => ({ topic: x.topic, correct: x.correct })));
  };

  const submit = () => {
    if (!selected.length) return;
    const good =
      JSON.stringify([...selected].sort()) === JSON.stringify(q.correctIndices);
    const entry = {
      topic: q.topic,
      correct: good,
      questionId: q.id,
      selected: [...selected],
    };
    if (mode !== "mock") {
      F(good);
      if (mode === "focus") R([...answers, entry]);
      persist([entry]);
    } else {
      const next = [...answers];
      next[idx] = entry;
      R(next);
      if (idx === deck.length - 1) finish(next);
      else {
        I(idx + 1);
        S(next[idx + 1]?.selected || []);
      }
    }
  };

  useEffect(() => {
    if (mode !== "mock" || !active) return;
    const timer = setInterval(
      () => C(Math.max(0, Math.ceil((deadline - Date.now()) / 1000))),
      1000,
    );
    return () => clearInterval(timer);
  }, [mode, active, deadline]);
  useEffect(() => {
    localStorage.setItem(
      sessionKey,
      JSON.stringify({
        view,
        topic,
        level,
        deckIds: deck.map((q) => q.id),
        idx,
        selected,
        feedback,
        answers,
        mode,
        done,
        deadline,
      }),
    );
  }, [
    view,
    topic,
    level,
    deck,
    idx,
    selected,
    feedback,
    answers,
    mode,
    done,
    deadline,
  ]);
  useEffect(() => {
    if (mode === "mock" && active && seconds === 0) finish(answers);
  }, [seconds, mode, active]);
  return (
    <div className="app">
      <aside>
        <h2>◈ CIS-RC Coach</h2>
        <p>OFFLINE EXAM PREP</p>
        <button onClick={() => V("practice")}>📖 Practice & Mock Exam</button>
        <button onClick={() => V("progress")}>▤ My Progress</button>
        <div className="asidefoot">
          {questions.length} questions · {topics.length} topics
          <br />
          Choose-one, two, three or four questions
          <br />
          No API or backend
        </div>
      </aside>
      <main>
        <header>
          <span>CIS-RC CERTIFICATION / {view.toUpperCase()}</span>
          <span>● Offline</span>
        </header>
        <div className="content">
          <h1>
            {view === "practice"
              ? "Practice with purpose."
              : "Your learning progress."}
          </h1>
          <p className="sub">
            Original ServiceNow CIS-RC questions with offline scoring and local
            progress.
          </p>
          {view === "practice" ? (
            <div className="practiceLayout practiceSideBySide">
              <div className="practiceControls">
                <section className="card settingsCard">
                  <h3>Study settings</h3>
                  <p className="settingsIntro">
                    Choose your practice preferences, then answer questions
                    below.
                  </p>
                  <label>TOPIC</label>
                  <select value={topic} onChange={(e) => T(e.target.value)}>
                    <option>All topics</option>
                    {topics.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                  <label>DIFFICULTY</label>
                  <select value={level} onChange={(e) => L(e.target.value)}>
                    <option>All levels</option>
                    {["Beginner", "Intermediate", "Advanced"].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                  <button className="primary" onClick={() => start("practice")}>
                    Start practice →
                  </button>
                  <button className="secondary" onClick={() => start("focus")}>
                    🎯 Focus on a topic (20 questions)
                  </button>
                  <button className="secondary" onClick={() => start("mock")}>
                    Start 60-question mock exam
                  </button>
                  <div className="focusHint">
                    {topic === "All topics"
                      ? weakest
                        ? `Suggested focus: ${weakest.topic} (${Math.round(weakest.accuracy * 100)}% accuracy)`
                        : "Select a topic, or start with Entity Framework."
                      : `Focused practice: ${topic} · 20 questions`}
                  </div>
                  <p className="hint">
                    Mock exam: 90 minutes, randomized questions, no feedback
                    until completion. New sessions replace unfinished ones.
                  </p>
                </section>
                <div className="stats statsColumn">
                  <div>
                    <small>ANSWERED</small>
                    <strong>{total}</strong>
                  </div>
                  <div>
                    <small>CORRECT</small>
                    <strong>{correct}</strong>
                  </div>
                  <div>
                    <small>ACCURACY</small>
                    <strong>
                      {total ? Math.round((correct / total) * 100) : 0}%
                    </strong>
                  </div>
                </div>
              </div>
              <section className="card question questionWide">
                <div className="top">
                  <span className="badge">
                    {mode === "mock"
                      ? "MOCK EXAM"
                      : mode === "focus"
                        ? "TOPIC FOCUS"
                        : "PRACTICE"}
                  </span>
                  {active && (
                    <span>
                      {idx + 1} / {deck.length}
                      {mode === "mock"
                        ? ` · ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
                        : ""}
                    </span>
                  )}
                </div>
                {done ? (
                  <div className="empty">
                    <h2>
                      {mode === "focus"
                        ? "Topic focus completed"
                        : "Mock exam completed"}
                    </h2>
                    <p>
                      {answers.filter((x) => x.correct).length} correct out of{" "}
                      {answers.length} submitted.
                    </p>
                    <button
                      className="primary"
                      onClick={() => start(mode === "focus" ? "focus" : "mock")}
                    >
                      Try again
                    </button>
                  </div>
                ) : q ? (
                  <>
                    <div
                      className="questionTopic"
                      style={{
                        margin: "14px 0 10px",
                        fontSize: 12,
                        fontWeight: 700,
                        letterSpacing: ".06em",
                        color: "#2563eb",
                      }}
                    >
                      TOPIC: {q.topic} · {q.difficulty}
                    </div>
                    <h3>{q.stem}</h3>
                    <p className="sub">
                      {q.correctIndices.length > 1
                        ? `Select ${["", "ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX"][q.correctIndices.length] || q.correctIndices.length} answers`
                        : "Select ONE answer"}
                    </p>
                    {q.options.map((o, i) => (
                      <button
                        key={i}
                        disabled={feedback !== null}
                        className={
                          "option " +
                          (selected.includes(i) ? "picked " : "") +
                          (feedback !== null && q.correctIndices.includes(i)
                            ? "right"
                            : "")
                        }
                        onClick={() =>
                          S((a) =>
                            q.correctIndices.length > 1
                              ? a.includes(i)
                                ? a.filter((v) => v !== i)
                                : a.length < q.correctIndices.length
                                  ? [...a, i]
                                  : a
                              : [i],
                          )
                        }
                      >
                        <b>{"ABCDEF"[i]}</b>
                        {o}
                      </button>
                    ))}
                    {feedback !== null && (
                      <div className="feedback">
                        <b>{feedback ? "Correct!" : "Incorrect."}</b>
                        <p>{q.explanation}</p>
                        <a href={q.source} target="_blank" rel="noreferrer">
                          Source: Official ServiceNow documentation ↗
                        </a>
                      </div>
                    )}
                    <div className="actions">
                      {mode === "mock" && idx > 0 && !done && (
                        <button
                          className="secondary"
                          style={{ marginRight: 10 }}
                          onClick={() => {
                            I(idx - 1);
                            S(answers[idx - 1]?.selected || []);
                          }}
                        >
                          ← Previous question
                        </button>
                      )}
                      {feedback !== null ? (
                        <button
                          className="primary"
                          onClick={() => {
                            if (idx + 1 === deck.length) {
                              if (mode === "focus") {
                                Z(true);
                                F(null);
                              } else start("practice");
                            } else {
                              I(idx + 1);
                              S([]);
                              F(null);
                            }
                          }}
                        >
                          Next question →
                        </button>
                      ) : (
                        <button
                          className="primary"
                          disabled={selected.length !== q.correctIndices.length}
                          onClick={submit}
                        >
                          {mode === "mock" && idx === deck.length - 1
                            ? "Finish exam"
                            : "Submit answer"}{" "}
                          →
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="empty">
                    <h2>Ready when you are</h2>
                    <p>
                      Choose a topic and start practicing, or take a timed mock
                      exam.
                    </p>
                  </div>
                )}
              </section>
            </div>
          ) : (
            <div className="progressLayout">
              <div className="settingsRow progressRow">
                <div className="stats statsColumn">
                  <div>
                    <small>ANSWERED</small>
                    <strong>{total}</strong>
                  </div>
                  <div>
                    <small>CORRECT</small>
                    <strong>{correct}</strong>
                  </div>
                  <div>
                    <small>ACCURACY</small>
                    <strong>
                      {total ? Math.round((correct / total) * 100) : 0}%
                    </strong>
                  </div>
                </div>
                <section className="card progressCard">
                  <h3>Performance by topic</h3>
                  {topics.map((t) => {
                    const a = attempts.filter((x) => x.topic === t),
                      n = a.filter((x) => x.correct).length;
                    return (
                      <div className="row" key={t}>
                        <span>
                          {t}
                          <small>{a.length} answered</small>
                        </span>
                        <div className="track">
                          <div
                            style={{
                              width: `${a.length ? (n / a.length) * 100 : 0}%`,
                            }}
                          />
                        </div>
                        <b>
                          {a.length ? Math.round((n / a.length) * 100) : 0}%
                        </b>
                      </div>
                    );
                  })}
                  <div className="backup">
                    <h3>Save your progress</h3>
                    <p>
                      Progress saves automatically between browser sessions.
                      Export a backup to transfer it to another browser or
                      protect against cleared site data.
                    </p>
                    <button className="secondary" onClick={exportBackup}>
                      Download progress backup
                    </button>
                    <label className="importLabel">
                      Restore from backup{" "}
                      <input
                        type="file"
                        accept="application/json,.json"
                        onChange={importBackup}
                      />
                    </label>
                  </div>
                  <button
                    className="secondary"
                    onClick={() => {
                      if (confirm("Clear saved progress?")) {
                        A([]);
                        localStorage.removeItem(key);
                      }
                    }}
                  >
                    Reset progress
                  </button>
                </section>
              </div>
            </div>
          )}
          <footer>
            Educational practice only, not official exam items. Documentation
            links require internet.
          </footer>
        </div>
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
