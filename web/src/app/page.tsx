"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import Editor, { OnMount, BeforeMount } from '@monaco-editor/react';
import type { editor } from 'monaco-editor';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import {
  Play,
  RotateCcw,
  ChevronDown,
  Check,
  X,
  AlertCircle,
  Terminal,
  Copy,
  BookOpen,
} from 'lucide-react';
import { Allotment } from "allotment";
import "allotment/dist/style.css";

const API_BASE = "http://localhost:8000/api";
const AUTOSAVE_DELAY_MS = 3000;

type Lang = 'zh' | 'en';

type Task = {
  id: string;
  title: string;
  title_zh?: string;
  difficulty: string;
  category: string;
  category_zh?: string;
  category_order: number;
  order: number;
  solved: boolean;
};

type TaskLocalized = {
  title: string;
  category: string;
  hint: string;
  description: string;
  solution_notes: string;
};

type TaskDetails = {
  id: string;
  title: string;
  difficulty: string;
  category: string;
  hint: string;
  description: string;
  initial_code: string;
  debug_code: string;
  solution_code: string;
  solution_notes: string;
  zh?: TaskLocalized;
  saved_code: string | null;
  solved: boolean;
};

type TestResult = {
  name: string;
  code: string;
  passed: boolean;
  time_ms: number;
  error_msg: string | null;
  error_traceback: string | null;
  stdout: string;
  stderr: string;
};

type SubmissionResponse = {
  success: boolean;
  error?: string;
  traceback?: string;
  passed: number;
  total: number;
  total_time_ms: number;
  tests: TestResult[];
  stdout: string;
  stderr: string;
  solved?: boolean;
};

type DebugResponse = {
  success: boolean;
  error: string | null;
  traceback: string | null;
  stdout: string;
  stderr: string;
  time_ms: number;
};

type SaveState = 'saved' | 'unsaved' | 'saving';

const TAB_ORDER: ('problem' | 'solution' | 'results')[] = ['problem', 'solution', 'results'];

function DifficultyDot({ difficulty }: { difficulty: string }) {
  const color =
    difficulty === 'Easy'
      ? 'bg-[#2cbb5d]'
      : difficulty === 'Medium'
      ? 'bg-[#ffc01e]'
      : 'bg-[#ef4743]';
  return (
    <span
      title={difficulty}
      className={`inline-block w-2.5 h-2.5 rounded-full flex-shrink-0 ${color}`}
    />
  );
}

export default function Home() {
  const [lang, setLang] = useState<Lang>('zh');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [taskDetails, setTaskDetails] = useState<TaskDetails | null>(null);
  const [code, setCode] = useState<string>("");
  const [saveState, setSaveState] = useState<SaveState>('saved');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDebugging, setIsDebugging] = useState(false);
  const [results, setResults] = useState<SubmissionResponse | null>(null);
  const [debugResult, setDebugResult] = useState<DebugResponse | null>(null);
  const [resultMode, setResultMode] = useState<'tests' | 'debug'>('tests');

  const [activeTab, setActiveTab] = useState<'problem' | 'solution' | 'results'>('problem');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [copiedSolution, setCopiedSolution] = useState(false);

  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
  const runCodeRef = useRef<() => void>(() => {});
  const codeRef = useRef<string>("");
  const selectedTaskIdRef = useRef<string | null>(null);
  const lastSavedCodeRef = useRef<string>("");
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    codeRef.current = code;
  }, [code]);

  useEffect(() => {
    selectedTaskIdRef.current = selectedTaskId;
  }, [selectedTaskId]);

  const clearSaveTimer = () => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
  };

  const flushSave = useCallback(async (taskId?: string | null, codeToSave?: string) => {
    clearSaveTimer();
    const tid = taskId ?? selectedTaskIdRef.current;
    const content = codeToSave ?? codeRef.current;
    if (!tid || content === lastSavedCodeRef.current) {
      return;
    }

    setSaveState('saving');
    try {
      const res = await fetch(`${API_BASE}/code/${tid}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: content }),
      });
      if (res.ok) {
        lastSavedCodeRef.current = content;
        setSaveState('saved');
      } else {
        setSaveState('unsaved');
      }
    } catch {
      setSaveState('unsaved');
    }
  }, []);

  const handleEditorBeforeMount: BeforeMount = (monaco) => {
    monaco.editor.defineTheme('leetcode-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#262626',
        'editorGutter.background': '#262626',
        'editor.lineHighlightBackground': '#2e2e2e',
        'editorLineNumber.foreground': '#6e6e6e',
        'editorLineNumber.activeForeground': '#c6c6c6',
      },
    });
  };

  const handleEditorMount: OnMount = (editorInstance, monaco) => {
    editorRef.current = editorInstance;
    editorInstance.addCommand(monaco.KeyMod.Shift | monaco.KeyCode.Enter, () => {
      runCodeRef.current();
    });
  };

  const handlePaneSizesChange = () => {
    editorRef.current?.layout();
  };

  // Load saved UI language preference and categorized task list once on mount
  useEffect(() => {
    const savedLang = localStorage.getItem('torchcode_lang');
    if (savedLang === 'en' || savedLang === 'zh') {
      setLang(savedLang);
    }

    fetch(`${API_BASE}/tasks`)
      .then((res) => res.json())
      .then((data: Task[]) => {
        setTasks(data);
        if (data.length > 0) {
          const defaultTask = data.find((t) => t.id === 'relu') || data[0];
          setSelectedTaskId(defaultTask.id);
        }
      })
      .catch((err) => console.error("Failed to load tasks", err));
  }, []);

  // Load selected task details and disk-saved code
  useEffect(() => {
    if (!selectedTaskId) return;

    let cancelled = false;
    fetch(`${API_BASE}/tasks/${selectedTaskId}`)
      .then((res) => res.json())
      .then((data: TaskDetails) => {
        if (cancelled) return;
        setTaskDetails(data);
        const loadedCode = data.saved_code !== null ? data.saved_code : data.initial_code;
        setCode(loadedCode);
        codeRef.current = loadedCode;
        lastSavedCodeRef.current = loadedCode;
        setSaveState('saved');
        setResults(null);
        setDebugResult(null);
        setCopiedSolution(false);
        setActiveTab('problem');
      })
      .catch((err) => console.error("Failed to load task details", err));

    return () => {
      cancelled = true;
    };
  }, [selectedTaskId]);

  // Save dirty code on Cmd+S / Ctrl+S, Shift+Enter to run tests, Tab to cycle tabs outside editor, and pagehide flush
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        flushSave();
        return;
      }

      if (e.shiftKey && e.key === 'Enter' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        runCodeRef.current();
        return;
      }

      if (e.key === 'Tab' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const target = e.target as HTMLElement | null;
        const inEditableEditorOrInput = Boolean(
          target &&
            (target.tagName === 'INPUT' ||
              target.tagName === 'TEXTAREA' ||
              target.isContentEditable ||
              target.closest('.monaco-editor')) &&
            !target.closest('[data-readonly-viewer="true"]')
        );
        if (inEditableEditorOrInput) {
          return;
        }
        e.preventDefault();
        setActiveTab((prev) => {
          const idx = TAB_ORDER.indexOf(prev);
          const step = e.shiftKey ? -1 : 1;
          return TAB_ORDER[(idx + step + TAB_ORDER.length) % TAB_ORDER.length];
        });
      }
    };

    const onPageHide = () => {
      const tid = selectedTaskIdRef.current;
      const content = codeRef.current;
      if (tid && content !== lastSavedCodeRef.current) {
        fetch(`${API_BASE}/code/${tid}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: content }),
          keepalive: true,
        }).catch(() => {});
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      clearSaveTimer();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [flushSave]);

  const handleSelectTask = async (nextTaskId: string) => {
    setIsDropdownOpen(false);
    if (nextTaskId === selectedTaskId) return;
    await flushSave();
    setSelectedTaskId(nextTaskId);
  };

  const handleCodeChange = (value: string | undefined) => {
    const newCode = value || "";
    setCode(newCode);
    codeRef.current = newCode;

    if (newCode === lastSavedCodeRef.current) {
      clearSaveTimer();
      setSaveState('saved');
      return;
    }

    setSaveState('unsaved');
    clearSaveTimer();
    const tid = selectedTaskIdRef.current;
    saveTimerRef.current = setTimeout(() => {
      flushSave(tid, newCode);
    }, AUTOSAVE_DELAY_MS);
  };

  const handleRunDebug = async () => {
    if (!selectedTaskId) return;
    clearSaveTimer();
    setIsDebugging(true);
    setResultMode('debug');
    setActiveTab('results');

    try {
      const res = await fetch(`${API_BASE}/debug/${selectedTaskId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: codeRef.current }),
      });
      const data: DebugResponse = await res.json();
      setDebugResult(data);
      lastSavedCodeRef.current = codeRef.current;
      setSaveState('saved');
    } catch {
      setDebugResult({
        success: false,
        error: "Failed to connect to backend engine.",
        traceback: null,
        stdout: "",
        stderr: "",
        time_ms: 0,
      });
    } finally {
      setIsDebugging(false);
    }
  };

  const handleRunCode = async () => {
    if (!selectedTaskId || isSubmitting || isDebugging) return;
    clearSaveTimer();
    setIsSubmitting(true);
    setResults(null);
    setResultMode('tests');
    setActiveTab('results');

    try {
      const res = await fetch(`${API_BASE}/submit/${selectedTaskId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: codeRef.current }),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data: SubmissionResponse = await res.json();
      setResults({
        ...data,
        total_time_ms: typeof data.total_time_ms === 'number' ? data.total_time_ms : 0,
        tests: Array.isArray(data.tests) ? data.tests : [],
      });
      lastSavedCodeRef.current = codeRef.current;
      setSaveState('saved');

      if (data.success || data.solved) {
        setTasks((prev) =>
          prev.map((t) => (t.id === selectedTaskId ? { ...t, solved: true } : t))
        );
        setTaskDetails((prev) => (prev ? { ...prev, solved: true } : prev));
      }
    } catch (err) {
      console.error("Submission failed", err);
      setResults({
        success: false,
        error: "Failed to connect to backend engine.",
        passed: 0,
        total: 0,
        total_time_ms: 0,
        tests: [],
        stdout: "",
        stderr: "",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  runCodeRef.current = handleRunCode;

  const handleRedo = async () => {
    if (!selectedTaskId || !taskDetails?.solved) return;
    try {
      const res = await fetch(`${API_BASE}/progress/${selectedTaskId}`, { method: "DELETE" });
      if (res.ok) {
        setTasks((prev) =>
          prev.map((t) => (t.id === selectedTaskId ? { ...t, solved: false } : t))
        );
        setTaskDetails((prev) => (prev ? { ...prev, solved: false } : prev));
      }
    } catch {
      // ignore network error
    }
  };

  const handleReset = async () => {
    if (!taskDetails || !selectedTaskId) return;
    clearSaveTimer();
    try {
      await fetch(`${API_BASE}/code/${selectedTaskId}`, { method: "DELETE" });
    } catch {
      // ignore network error on reset
    }
    setCode(taskDetails.initial_code);
    codeRef.current = taskDetails.initial_code;
    lastSavedCodeRef.current = taskDetails.initial_code;
    setSaveState('saved');
    setResults(null);
    setDebugResult(null);
  };

  const handleCopySolution = async () => {
    if (!taskDetails?.solution_code) return;
    try {
      await navigator.clipboard.writeText(taskDetails.solution_code);
      setCopiedSolution(true);
      setTimeout(() => setCopiedSolution(false), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  const toggleLang = () => {
    setLang((prev) => {
      const next: Lang = prev === 'zh' ? 'en' : 'zh';
      localStorage.setItem('torchcode_lang', next);
      return next;
    });
  };

  // Group tasks by topic category in backend-defined order
  const categorizedTasks = useMemo(() => {
    const groups: { category: string; categoryZh: string; items: Task[]; solvedCount: number }[] = [];
    const indexByCat = new Map<string, number>();

    for (const t of tasks) {
      let idx = indexByCat.get(t.category);
      if (idx === undefined) {
        idx = groups.length;
        indexByCat.set(t.category, idx);
        groups.push({
          category: t.category,
          categoryZh: t.category_zh || t.category,
          items: [],
          solvedCount: 0,
        });
      }
      groups[idx].items.push(t);
      if (t.solved) {
        groups[idx].solvedCount += 1;
      }
    }
    return groups;
  }, [tasks]);

  const totalSolved = useMemo(() => tasks.filter((t) => t.solved).length, [tasks]);
  const isBusy = isSubmitting || isDebugging;
  const isZh = lang === 'zh';

  const displayTitle = taskDetails
    ? isZh && taskDetails.zh?.title
      ? taskDetails.zh.title
      : taskDetails.title
    : '';
  const displayCategory = taskDetails
    ? isZh && taskDetails.zh?.category
      ? taskDetails.zh.category
      : taskDetails.category
    : '';
  const displayDescription = taskDetails
    ? isZh && taskDetails.zh?.description
      ? taskDetails.zh.description
      : taskDetails.description
    : '';
  const displayHint = taskDetails
    ? isZh && taskDetails.zh?.hint
      ? taskDetails.zh.hint
      : taskDetails.hint
    : '';
  const displaySolutionNotes = taskDetails
    ? isZh && taskDetails.zh?.solution_notes
      ? taskDetails.zh.solution_notes
      : taskDetails.solution_notes
    : '';

  const formatDifficulty = (diff: string) => {
    if (!isZh) return diff;
    if (diff === 'Easy') return '简单';
    if (diff === 'Medium') return '中等';
    if (diff === 'Hard') return '困难';
    return diff;
  };

  return (
    <div className="flex flex-col h-screen bg-[#0f0f0f] text-white font-sans">
      {/* Top Navbar */}
      <nav className="flex items-center justify-between px-3 pt-2 pb-1 bg-[#0f0f0f]">
        <div className="flex items-center space-x-3">
          <span className="text-lg font-bold bg-gradient-to-r from-orange-400 to-red-500 bg-clip-text text-transparent pl-1">
            TorchCode
          </span>
          <div className="h-4 w-px bg-[#333333]"></div>

          {/* Topic-Grouped Task Selector */}
          <div className="relative">
            <button
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="flex items-center justify-between w-[24rem] bg-[#262626] hover:bg-[#303030] border border-[#383838] transition-colors text-white px-3.5 py-1.5 rounded-lg outline-none focus:ring-1 focus:ring-blue-500/60 cursor-pointer text-sm font-medium"
            >
              <span className="flex items-center space-x-2.5 truncate pr-3 text-left flex-1">
                {taskDetails && <DifficultyDot difficulty={taskDetails.difficulty} />}
                <span className="truncate">
                  {taskDetails ? displayTitle : isZh ? '选择题目...' : 'Select a problem...'}
                </span>
              </span>
              <ChevronDown
                className={`w-4 h-4 text-gray-400 flex-shrink-0 transition-transform ${
                  isDropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {isDropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setIsDropdownOpen(false)}
                ></div>
                <div className="absolute top-full left-0 mt-2 w-[26rem] max-h-[75vh] overflow-y-auto bg-[#262626] border border-[#383838] rounded-lg shadow-2xl z-50 py-1.5">
                  {categorizedTasks.map((group) => (
                    <div key={group.category} className="mb-1.5 last:mb-0">
                      <div className="flex items-center justify-between px-3.5 py-1.5 text-xs font-semibold text-gray-300 bg-[#303030] sticky top-0">
                        <span>{isZh ? group.categoryZh : group.category}</span>
                        <span className="text-gray-400 font-normal">
                          {group.solvedCount}/{group.items.length}
                        </span>
                      </div>
                      {group.items.map((t) => (
                        <button
                          key={t.id}
                          onClick={() => handleSelectTask(t.id)}
                          className={`w-full text-left px-3.5 py-2 text-sm hover:bg-[#333333] transition-colors flex items-center justify-between cursor-pointer ${
                            selectedTaskId === t.id
                              ? 'bg-[#333333] text-orange-400 font-semibold'
                              : 'text-gray-200'
                          }`}
                        >
                          <span className="flex items-center space-x-2.5 truncate pr-2">
                            <DifficultyDot difficulty={t.difficulty} />
                            <span
                              className={`truncate ${
                                t.solved && selectedTaskId !== t.id ? 'text-gray-400' : ''
                              }`}
                            >
                              {isZh && t.title_zh ? t.title_zh : t.title}
                            </span>
                          </span>
                          {t.solved && (
                            <Check className="w-4 h-4 text-[#2cbb5d] flex-shrink-0" strokeWidth={2.5} />
                          )}
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          <span className="text-xs text-gray-400 px-2.5 py-1 rounded-lg bg-[#262626] border border-[#383838]">
            {isZh ? `已完成 ${totalSolved}/${tasks.length}` : `${totalSolved}/${tasks.length} Solved`}
          </span>

          <button
            onClick={toggleLang}
            title={isZh ? '切换为英文原版' : 'Switch to Chinese'}
            className="text-xs font-medium text-gray-200 px-2.5 py-1 rounded-lg bg-[#262626] hover:bg-[#333333] border border-[#383838] transition-colors cursor-pointer"
          >
            {isZh ? '中 / EN' : 'EN / 中'}
          </button>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleRedo}
            disabled={!taskDetails?.solved || isBusy}
            title="Mark this problem as unsolved"
            className="flex items-center px-3 py-1.5 text-sm rounded-lg bg-red-600/85 hover:bg-red-500 disabled:bg-[#262626] disabled:text-red-400/35 disabled:border disabled:border-[#383838] disabled:cursor-not-allowed transition-colors font-medium cursor-pointer"
          >
            Redo
          </button>
          <button
            onClick={handleReset}
            disabled={isBusy}
            className="flex items-center px-3 py-1.5 text-sm rounded-lg bg-[#262626] hover:bg-[#333333] border border-[#383838] disabled:opacity-50 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
            Reset
          </button>
          {taskDetails?.debug_code && (
            <button
              onClick={handleRunDebug}
              disabled={isBusy}
              className="flex items-center px-3.5 py-1.5 text-sm rounded-lg bg-[#262626] hover:bg-[#333333] border border-[#383838] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Terminal className="w-3.5 h-3.5 mr-1.5 text-sky-400" />
              {isDebugging ? 'Running...' : 'Run Debug'}
            </button>
          )}
          <button
            onClick={handleRunCode}
            disabled={isBusy}
            title={isZh ? '运行测试 (Shift + Enter)' : 'Run Tests (Shift + Enter)'}
            className="flex items-center px-5 py-1.5 text-sm rounded-lg bg-[#2cbb5d] hover:bg-[#32c965] text-white disabled:opacity-50 transition-colors font-medium cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 mr-1.5 fill-current" />
            {isSubmitting ? (isZh ? '测试中...' : 'Testing...') : 'Run Tests'}
          </button>
        </div>
      </nav>

      {/* Main Split Content — LeetCode Floating Rounded Cards */}
      <div className="flex flex-1 min-h-0 overflow-hidden p-2 pt-1.5">
        <Allotment defaultSizes={[40, 60]} minSize={300} onChange={handlePaneSizesChange}>
          {/* Left Card: Problem | Solution | Test Results */}
          <div className="h-full min-h-0 min-w-0 pr-1">
          <div className="h-full min-h-0 min-w-0 flex flex-col rounded-lg border border-[#383838] bg-[#262626] overflow-hidden">
            {/* Tabs */}
            <div className="flex items-center px-2 h-10 border-b border-[#383838] bg-[#333333] gap-1 flex-shrink-0">
              <button
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  activeTab === 'problem'
                    ? 'text-white bg-[#262626]'
                    : 'text-gray-400 hover:text-gray-200 hover:bg-[#3d3d3d]'
                }`}
                onClick={() => setActiveTab('problem')}
              >
                {isZh ? '题目描述' : 'Problem'}
              </button>
              <button
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors flex items-center cursor-pointer ${
                  activeTab === 'solution'
                    ? 'text-white bg-[#262626]'
                    : 'text-gray-400 hover:text-gray-200 hover:bg-[#3d3d3d]'
                }`}
                onClick={() => setActiveTab('solution')}
              >
                <BookOpen className="w-3.5 h-3.5 mr-1.5 text-sky-400" />
                {isZh ? '参考答案' : 'Solution'}
              </button>
              <button
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  activeTab === 'results'
                    ? 'text-white bg-[#262626]'
                    : 'text-gray-400 hover:text-gray-200 hover:bg-[#3d3d3d]'
                }`}
                onClick={() => setActiveTab('results')}
              >
                {isZh ? '测试结果' : 'Test Results'}
                {resultMode === 'tests' && results && (
                  <span
                    className={`ml-2 px-1.5 py-0.5 rounded-full text-[11px] ${
                      results.success
                        ? 'bg-green-600/20 text-green-400'
                        : 'bg-red-600/20 text-red-400'
                    }`}
                  >
                    {results.passed}/{results.total}
                  </span>
                )}
                {resultMode === 'debug' && debugResult && (
                  <span
                    className={`ml-2 px-1.5 py-0.5 rounded-full text-[11px] ${
                      debugResult.success
                        ? 'bg-sky-600/20 text-sky-300'
                        : 'bg-red-600/20 text-red-400'
                    }`}
                  >
                    Debug
                  </span>
                )}
              </button>
            </div>

            <div
              className={`flex-1 min-h-0 ${
                activeTab === 'solution' ? 'flex flex-col p-5 overflow-hidden' : 'overflow-y-auto p-6'
              }`}
            >
              {activeTab === 'problem' && (
                <div className="markdown-body">
                  {taskDetails ? (
                    <>
                      <h1 className="text-2xl font-semibold mb-3 text-white">{displayTitle}</h1>
                      <div className="flex items-center flex-wrap gap-3 mb-6">
                        <span
                          className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                            taskDetails.difficulty === 'Easy'
                              ? 'bg-[#2c4034] text-[#2cbb5d]'
                              : taskDetails.difficulty === 'Medium'
                              ? 'bg-[#403622] text-[#ffc01e]'
                              : 'bg-[#402a2a] text-[#ef4743]'
                          }`}
                        >
                          <DifficultyDot difficulty={taskDetails.difficulty} />
                          <span>{formatDifficulty(taskDetails.difficulty)}</span>
                        </span>
                        <span className="px-2.5 py-1 rounded-full text-xs bg-[#2a2a2a] text-gray-300 border border-[#3a3a3a]">
                          {displayCategory}
                        </span>
                        {taskDetails.solved && (
                          <div className="flex items-center text-[#2cbb5d] text-sm font-medium">
                            <Check className="w-4 h-4 mr-1" strokeWidth={3} />
                            {isZh ? '已通过' : 'Solved'}
                          </div>
                        )}
                      </div>

                      <ReactMarkdown
                        remarkPlugins={[remarkGfm, remarkMath]}
                        rehypePlugins={[rehypeKatex]}
                      >
                        {displayDescription}
                      </ReactMarkdown>

                      {/* Built-in Debug Example from Template Notebook */}
                      {taskDetails.debug_code && (
                        <div className="mt-8 border-t border-[#383838] pt-6">
                          <div className="bg-[#262626] rounded-lg border border-[#383838] overflow-hidden">
                            <div className="flex items-center justify-between px-4 py-2 bg-[#303030] border-b border-[#383838]">
                              <span className="font-medium text-gray-200 flex items-center text-xs">
                                <span className="mr-2">🧪</span> Debug Example · Python
                              </span>
                              <button
                                onClick={handleRunDebug}
                                disabled={isBusy}
                                className="inline-flex items-center px-2.5 py-1 text-xs rounded-md bg-[#3c3c3c] hover:bg-[#4a4a4a] text-sky-300 disabled:opacity-50 transition-colors cursor-pointer"
                              >
                                <Terminal className="w-3 h-3 mr-1.5" />
                                Run Debug
                              </button>
                            </div>
                            <div
                              data-readonly-viewer="true"
                              style={{
                                height: `${Math.min(
                                  Math.max(taskDetails.debug_code.split('\n').length * 22 + 34, 102),
                                  360
                                )}px`,
                              }}
                            >
                              <Editor
                                height="100%"
                                language="python"
                                theme="leetcode-dark"
                                beforeMount={handleEditorBeforeMount}
                                value={taskDetails.debug_code}
                                options={{
                                  readOnly: true,
                                  domReadOnly: true,
                                  minimap: { enabled: false },
                                  fontSize: 13,
                                  fontFamily:
                                    "'JetBrains Mono', 'Menlo', 'Monaco', 'Courier New', monospace",
                                  lineHeight: 22,
                                  padding: { top: 12, bottom: 12 },
                                  scrollBeyondLastLine: false,
                                  smoothScrolling: false,
                                  cursorSmoothCaretAnimation: "off",
                                  renderLineHighlight: "none",
                                  overviewRulerLanes: 0,
                                  folding: false,
                                  scrollbar: {
                                    handleMouseWheel: true,
                                    alwaysConsumeMouseWheel: false,
                                    vertical:
                                      taskDetails.debug_code.split('\n').length > 15
                                        ? 'auto'
                                        : 'hidden',
                                    horizontalScrollbarSize: 8,
                                  },
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      {displayHint && (
                        <div className="mt-6 border-t border-[#383838] pt-6">
                          <div className="flex items-center font-medium text-gray-200 text-sm mb-3">
                            <span className="mr-2">💡</span> {isZh ? '提示 (Hint)' : 'Hint'}
                          </div>
                          <div className="text-gray-300 text-sm pl-4 border-l-2 border-amber-500/60 py-1 markdown-body bg-transparent">
                            <ReactMarkdown
                              remarkPlugins={[remarkGfm, remarkMath]}
                              rehypePlugins={[rehypeKatex]}
                            >
                              {displayHint}
                            </ReactMarkdown>
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="text-gray-500">Loading problem...</div>
                  )}
                </div>
              )}

              {activeTab === 'solution' && (
                <div className="flex flex-col flex-1 min-h-0 gap-4">
                  {taskDetails ? (
                    <>
                      {displaySolutionNotes && (
                        <div className="markdown-body flex-shrink-0 max-h-40 overflow-y-auto pr-1">
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm, remarkMath]}
                            rehypePlugins={[rehypeKatex]}
                          >
                            {displaySolutionNotes}
                          </ReactMarkdown>
                        </div>
                      )}

                      <div className="flex-1 min-h-0 flex flex-col bg-[#262626] rounded-lg border border-[#383838] overflow-hidden">
                        <div className="flex items-center justify-between px-4 py-2 bg-[#303030] border-b border-[#383838] flex-shrink-0">
                          <span className="text-xs font-medium text-gray-300 flex items-center">
                            <span className="w-2 h-2 rounded-full bg-sky-400 mr-2"></span>
                            {isZh ? '参考实现 · Python (PyTorch)' : 'Reference Solution · Python (PyTorch)'}
                          </span>
                          <button
                            onClick={handleCopySolution}
                            className="inline-flex items-center px-2.5 py-1 text-xs rounded-md bg-[#3c3c3c] hover:bg-[#4a4a4a] text-gray-200 transition-colors cursor-pointer"
                          >
                            {copiedSolution ? (
                              <>
                                <Check className="w-3.5 h-3.5 mr-1 text-green-400" />
                                {isZh ? '已复制' : 'Copied'}
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5 mr-1" />
                                {isZh ? '复制' : 'Copy'}
                              </>
                            )}
                          </button>
                        </div>
                        <div className="flex-1 min-h-0" data-readonly-viewer="true">
                          <Editor
                            height="100%"
                            language="python"
                            theme="leetcode-dark"
                            beforeMount={handleEditorBeforeMount}
                            value={
                              taskDetails.solution_code || "# No reference solution available."
                            }
                            options={{
                              readOnly: true,
                              domReadOnly: true,
                              minimap: { enabled: false },
                              fontSize: 14,
                              fontFamily:
                                "'JetBrains Mono', 'Menlo', 'Monaco', 'Courier New', monospace",
                              lineHeight: 24,
                              padding: { top: 14, bottom: 14 },
                              scrollBeyondLastLine: false,
                              smoothScrolling: false,
                              cursorSmoothCaretAnimation: "off",
                              renderLineHighlight: "none",
                              overviewRulerLanes: 0,
                              folding: false,
                            }}
                          />
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="text-gray-500">Loading solution...</div>
                  )}
                </div>
              )}

              {activeTab === 'results' && (
                <div className="results-pane">
                  {isSubmitting ? (
                    <div className="flex items-center justify-center h-full text-gray-400">
                      {isZh ? '正在执行 PyTorch 测试...' : 'Executing PyTorch tests...'}
                    </div>
                  ) : isDebugging ? (
                    <div className="flex items-center justify-center h-full text-gray-400">
                      {isZh ? '正在运行 Debug 样例...' : 'Running debug example...'}
                    </div>
                  ) : resultMode === 'debug' && debugResult ? (
                    <div className="space-y-5">
                      <div className="flex items-center justify-between">
                        <div
                          className={`text-xl font-bold ${
                            debugResult.success ? 'text-sky-400' : 'text-red-400'
                          }`}
                        >
                          {debugResult.success
                            ? isZh
                              ? 'Debug 运行成功'
                              : 'Debug Run Succeeded'
                            : isZh
                            ? 'Debug 运行报错'
                            : 'Debug Run Error'}
                        </div>
                        <span className="text-xs text-gray-400">
                          {(debugResult.time_ms ?? 0).toFixed(1)}ms
                        </span>
                      </div>

                      {debugResult.error && (
                        <div className="p-4 bg-red-900/30 border border-red-900 rounded-lg text-red-300">
                          <div className="font-semibold mb-2 flex items-center">
                            <AlertCircle className="w-4 h-4 mr-2" /> {isZh ? '报错信息' : 'Error'}
                          </div>
                          <pre className="whitespace-pre-wrap text-sm">{debugResult.error}</pre>
                          {debugResult.traceback && (
                            <pre className="whitespace-pre-wrap text-xs mt-2 text-red-400/80">
                              {debugResult.traceback}
                            </pre>
                          )}
                        </div>
                      )}

                      <div>
                        <h3 className="text-sm font-medium text-gray-300 mb-2">
                          {isZh ? 'Debug 输出' : 'Debug Output'}
                        </h3>
                        <pre className="p-4 bg-[#1e1e1e] rounded-lg text-sm font-mono text-gray-200 overflow-x-auto border border-[#383838] whitespace-pre-wrap">
                          {debugResult.stdout || (isZh ? '(无标准输出)' : '(No stdout output)')}
                        </pre>
                      </div>

                      {debugResult.stderr && (
                        <div>
                          <h3 className="text-sm font-medium text-red-300 mb-2">Stderr</h3>
                          <pre className="p-4 bg-red-950/30 rounded-lg text-xs font-mono text-red-200 overflow-x-auto border border-red-900/60 whitespace-pre-wrap">
                            {debugResult.stderr}
                          </pre>
                        </div>
                      )}
                    </div>
                  ) : results ? (
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <div
                          className={`text-2xl font-bold ${
                            results.success ? 'text-green-400' : 'text-red-400'
                          }`}
                        >
                          {results.success
                            ? isZh
                              ? '通过 (Accepted)'
                              : 'Accepted'
                            : results.error
                            ? isZh
                              ? '代码报错 (Runtime / Syntax Error)'
                              : 'Runtime / Syntax Error'
                            : isZh
                            ? '未通过 (Wrong Answer)'
                            : 'Wrong Answer'}
                        </div>
                        <span className="text-xs text-gray-400">
                          {(results.total_time_ms ?? 0).toFixed(1)}ms {isZh ? '总耗时' : 'total'}
                        </span>
                      </div>

                      {results.error && (
                        <div className="p-4 bg-red-900/30 border border-red-900 rounded-lg text-red-300">
                          <div className="font-semibold mb-2 flex items-center">
                            <AlertCircle className="w-5 h-5 mr-2" /> {isZh ? '报错详情' : 'Error'}
                          </div>
                          <pre className="whitespace-pre-wrap text-sm">{results.error}</pre>
                          {results.traceback && (
                            <pre className="whitespace-pre-wrap text-xs mt-2 text-red-400/80 font-mono">
                              {results.traceback}
                            </pre>
                          )}
                        </div>
                      )}

                      {results.tests && results.tests.length > 0 && (
                        <div className="space-y-4">
                          <h3 className="text-lg font-medium text-gray-200 border-b border-[#383838] pb-2">
                            {isZh ? '测试用例' : 'Test Cases'}
                          </h3>
                          {results.tests.map((test, idx) => (
                            <div
                              key={idx}
                              className="bg-[#2d2d2d] rounded-lg border border-[#383838] overflow-hidden"
                            >
                              <div className="flex items-center justify-between p-4 bg-[#333333]">
                                <div className="flex items-center space-x-3">
                                  {test.passed ? (
                                    <Check className="w-5 h-5 text-green-500" />
                                  ) : (
                                    <X className="w-5 h-5 text-red-500" />
                                  )}
                                  <span className="font-medium text-gray-200">
                                    Case {idx + 1}: {test.name}
                                  </span>
                                </div>
                                <span className="text-xs text-gray-400">
                                  {(test.time_ms ?? 0).toFixed(1)}ms
                                </span>
                              </div>

                              {test.code && (
                                <div className="border-t border-[#383838]">
                                  <details className="group">
                                    <summary className="flex items-center cursor-pointer list-none text-xs font-medium text-gray-400 hover:text-gray-200 px-4 py-2 bg-[#2a2a2a] transition-colors">
                                      <ChevronDown className="w-3 h-3 mr-2 group-open:rotate-180 transition-transform" />
                                      {isZh ? '查看测试源码' : 'Test Source Code'}
                                    </summary>
                                    <div className="bg-[#1e1e1e] p-4 text-xs font-mono text-gray-300 overflow-x-auto">
                                      <pre>{test.code}</pre>
                                    </div>
                                  </details>
                                </div>
                              )}

                              {!test.passed && test.error_msg && (
                                <div className="p-4 border-t border-[#383838] bg-red-900/10">
                                  <code className="text-xs text-red-300 bg-red-950/50 px-2 py-1 rounded block whitespace-pre-wrap">
                                    {test.error_msg}
                                  </code>
                                  {test.error_traceback && (
                                    <pre className="text-xs text-gray-400 mt-3 overflow-x-auto whitespace-pre-wrap font-mono leading-relaxed">
                                      {test.error_traceback}
                                    </pre>
                                  )}
                                </div>
                              )}

                              {test.stdout && (
                                <div className="p-4 border-t border-[#383838]">
                                  <div className="text-xs text-gray-400 mb-1">
                                    {isZh ? '标准输出' : 'Standard Output'}
                                  </div>
                                  <pre className="text-xs text-gray-300 bg-[#1e1e1e] p-2 rounded">
                                    {test.stdout}
                                  </pre>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {results.stdout && (
                        <div>
                          <h3 className="text-lg font-medium text-gray-200 border-b border-[#383838] pb-2 mb-3">
                            {isZh ? '全局输出' : 'Global Output'}
                          </h3>
                          <pre className="p-4 bg-[#1e1e1e] rounded-lg text-sm font-mono overflow-x-auto border border-[#383838]">
                            {results.stdout}
                          </pre>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-gray-500 space-y-4 mt-20">
                      <Play className="w-16 h-16 text-[#383838]" />
                      <p>
                        {isZh
                          ? '按 Shift + Enter 或点击 Run Tests / Run Debug 查看运行结果。'
                          : 'Press Shift + Enter or click Run Tests / Run Debug to see results here.'}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
          </div>

          {/* Right Card: Code Editor */}
          <div className="h-full min-h-0 min-w-0 pl-1">
          <div className="h-full min-h-0 min-w-0 flex flex-col rounded-lg border border-[#383838] bg-[#262626] overflow-hidden">
            <div className="flex items-center justify-between px-4 h-10 bg-[#333333] border-b border-[#383838] text-xs text-gray-400 flex-shrink-0">
              <span className="font-medium text-gray-200 flex items-center">
                <span className="w-2 h-2 rounded-full bg-[#2cbb5d] mr-2"></span>
                Python (PyTorch)
              </span>
              <span className="text-xs text-gray-400">
                {saveState === 'saving'
                  ? isZh
                    ? '正在保存到本地...'
                    : 'Saving to disk...'
                  : saveState === 'unsaved'
                  ? isZh
                    ? '未保存（3秒后自动存 / ⌘S）'
                    : 'Unsaved (auto-saves in 3s / ⌘S)'
                  : isZh
                  ? '已保存到本地磁盘'
                  : 'Saved to local disk'}
              </span>
            </div>
            <div className="flex-1 min-h-0 min-w-0">
              <Editor
                height="100%"
                language="python"
                theme="leetcode-dark"
                beforeMount={handleEditorBeforeMount}
                value={code}
                onMount={handleEditorMount}
                onChange={handleCodeChange}
                options={{
                  minimap: { enabled: false },
                  fontSize: 14,
                  fontFamily: "'JetBrains Mono', 'Menlo', 'Monaco', 'Courier New', monospace",
                  lineHeight: 24,
                  padding: { top: 16 },
                  scrollBeyondLastLine: false,
                  smoothScrolling: false,
                  cursorSmoothCaretAnimation: "off",
                  formatOnPaste: true,
                }}
              />
            </div>
          </div>
          </div>
        </Allotment>
      </div>
    </div>
  );
}
