/**
 * CodingPractice.tsx — Phase 12 (complete)
 * Monaco Editor + in-browser JS execution (Web Worker) + Pyodide (Python WASM).
 * AI code review via /api/practice/code/review.
 */
import { useState, useRef, useCallback, lazy, Suspense } from 'react';
import styles from './CodingPractice.module.css';

// Lazy-load Monaco to avoid blocking first render
const MonacoEditor = lazy(() => import('@monaco-editor/react'));

// ─── Built-in Problems ────────────────────────────────────────────────────────

interface ProblemExample {
  input: string;
  output: string;
  explanation?: string;
}

interface Problem {
  id: string;
  title: string;
  difficulty: number;
  topic: string;
  description: string;
  examples: ProblemExample[];
  starterJs: string;
  starterPy: string;
  testCases: Array<{ input: any[]; expected: any }>;
  testRunnerJs: string;
  leetcodeUrl: string;
}

const PROBLEMS: Problem[] = [
  {
    id: 'two-sum',
    title: 'Two Sum',
    difficulty: 1,
    topic: 'Arrays',
    description: `Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.

You may assume that each input would have exactly one solution, and you may not use the same element twice.`,
    examples: [
      { input: 'nums = [2,7,11,15], target = 9', output: '[0,1]', explanation: 'nums[0] + nums[1] = 2 + 7 = 9' },
      { input: 'nums = [3,2,4], target = 6', output: '[1,2]', explanation: 'nums[1] + nums[2] = 2 + 4 = 6' },
    ],
    starterJs: `/**
 * @param {number[]} nums
 * @param {number} target
 * @return {number[]}
 */
function twoSum(nums, target) {
  // Your solution here
}`,
    starterPy: `def two_sum(nums, target):
    # Your solution here
    pass`,
    testCases: [
      { input: [[2,7,11,15], 9], expected: [0,1] },
      { input: [[3,2,4], 6],     expected: [1,2] },
      { input: [[3,3], 6],       expected: [0,1] },
    ],
    testRunnerJs: `
const result = twoSum(...INPUT);
JSON.stringify(result) === JSON.stringify(EXPECTED)
`,
    leetcodeUrl: 'https://leetcode.com/problems/two-sum/',
  },
  {
    id: 'reverse-string',
    title: 'Reverse String',
    difficulty: 1,
    topic: 'Strings',
    description: `Write a function that reverses a string. The input string is given as an array of characters s.
You must do this by modifying the input array in-place with O(1) extra memory.`,
    examples: [
      { input: 's = ["h","e","l","l","o"]', output: '["o","l","l","e","h"]', explanation: 'Reverse in place' },
    ],
    starterJs: `/**
 * @param {character[]} s
 * @return {void} Do not return anything, modify s in-place instead.
 */
function reverseString(s) {
  // Your solution here
}`,
    starterPy: `def reverse_string(s):
    # Your solution here — modify in place
    pass`,
    testCases: [
      { input: [['h','e','l','l','o']], expected: ['o','l','l','e','h'] },
      { input: [['H','a','n','n','a','h']], expected: ['h','a','n','n','a','H'] },
    ],
    testRunnerJs: `
const arr = INPUT[0];
reverseString(arr);
JSON.stringify(arr) === JSON.stringify(EXPECTED)
`,
    leetcodeUrl: 'https://leetcode.com/problems/reverse-string/',
  },
  {
    id: 'fibonacci',
    title: 'Fibonacci Number',
    difficulty: 1,
    topic: 'Dynamic Programming',
    description: `The Fibonacci numbers, commonly denoted F(n), form a sequence called the Fibonacci sequence, such that each number is the sum of the two preceding ones, starting from 0 and 1:
F(0) = 0, F(1) = 1
F(n) = F(n-1) + F(n-2)`,
    examples: [
      { input: 'n = 4', output: '3', explanation: 'F(4) = F(3) + F(2) = 2 + 1 = 3' },
      { input: 'n = 10', output: '55', explanation: 'F(10) = 55' },
    ],
    starterJs: `/**
 * @param {number} n
 * @return {number}
 */
function fib(n) {
  // Your solution here
}`,
    starterPy: `def fib(n):
    # Your solution here
    pass`,
    testCases: [
      { input: [0],  expected: 0 },
      { input: [1],  expected: 1 },
      { input: [4],  expected: 3 },
      { input: [10], expected: 55 },
    ],
    testRunnerJs: `fib(...INPUT) === EXPECTED`,
    leetcodeUrl: 'https://leetcode.com/problems/fibonacci-number/',
  },
  {
    id: 'valid-parentheses',
    title: 'Valid Parentheses',
    difficulty: 2,
    topic: 'Stacks',
    description: `Given a string s containing just the characters '(', ')', '{', '}', '[' and ']', determine if the input string is valid.
An input string is valid if: Open brackets must be closed by the same type, in the correct order.`,
    examples: [
      { input: 's = "()"', output: 'true' },
      { input: 's = "()[]{}"', output: 'true' },
      { input: 's = "(]"', output: 'false' },
    ],
    starterJs: `/**
 * @param {string} s
 * @return {boolean}
 */
function isValid(s) {
  // Your solution here
}`,
    starterPy: `def is_valid(s):
    # Your solution here
    pass`,
    testCases: [
      { input: ['()'],     expected: true },
      { input: ['()[]{}'], expected: true },
      { input: ['(]'],     expected: false },
      { input: ['{[]}'],   expected: true },
    ],
    testRunnerJs: `isValid(...INPUT) === EXPECTED`,
    leetcodeUrl: 'https://leetcode.com/problems/valid-parentheses/',
  },
  {
    id: 'max-subarray',
    title: "Maximum Subarray (Kadane's)",
    difficulty: 2,
    topic: 'Dynamic Programming',
    description: `Given an integer array nums, find the subarray with the largest sum, and return its sum.`,
    examples: [
      { input: 'nums = [-2,1,-3,4,-1,2,1,-5,4]', output: '6', explanation: '[4,-1,2,1] has the largest sum = 6' },
      { input: 'nums = [1]', output: '1' },
    ],
    starterJs: `/**
 * @param {number[]} nums
 * @return {number}
 */
function maxSubArray(nums) {
  // Your solution here (hint: Kadane's algorithm)
}`,
    starterPy: `def max_sub_array(nums):
    # Your solution here (hint: Kadane's algorithm)
    pass`,
    testCases: [
      { input: [[-2,1,-3,4,-1,2,1,-5,4]], expected: 6 },
      { input: [[1]],                      expected: 1 },
      { input: [[5,4,-1,7,8]],             expected: 23 },
    ],
    testRunnerJs: `maxSubArray(...INPUT) === EXPECTED`,
    leetcodeUrl: 'https://leetcode.com/problems/maximum-subarray/',
  },
];

// ─── In-browser JS execution via Web Worker ───────────────────────────────────

function runJavaScript(code: string, testCases: any[], testRunnerTemplate: string): Promise<TestResult[]> {
  return new Promise(resolve => {
    const results: TestResult[] = [];
    let i = 0;

    function runNext() {
      if (i >= testCases.length) { resolve(results); return; }
      const tc = testCases[i++];
      const input    = JSON.stringify(tc.input);
      const expected = JSON.stringify(tc.expected);

      const workerCode = `
        try {
          ${code}
          const INPUT    = ${input};
          const EXPECTED = ${tc.expected instanceof Array ? JSON.stringify(tc.expected) : tc.expected};
          const passed = ${testRunnerTemplate};
          self.postMessage({ passed, output: String(passed), error: null });
        } catch(e) {
          self.postMessage({ passed: false, output: null, error: e.message });
        }
      `;

      const blob   = new Blob([workerCode], { type: 'application/javascript' });
      const url    = URL.createObjectURL(blob);
      const worker = new Worker(url);

      const timeout = setTimeout(() => {
        worker.terminate();
        results.push({ input, expected, passed: false, error: 'Time limit exceeded (5s)', output: null });
        URL.revokeObjectURL(url);
        runNext();
      }, 5000);

      worker.onmessage = e => {
        clearTimeout(timeout);
        worker.terminate();
        URL.revokeObjectURL(url);
        results.push({ input, expected, passed: !!e.data.passed, error: e.data.error, output: e.data.output });
        runNext();
      };

      worker.onerror = err => {
        clearTimeout(timeout);
        worker.terminate();
        URL.revokeObjectURL(url);
        results.push({ input, expected, passed: false, error: err.message, output: null });
        runNext();
      };
    }
    runNext();
  });
}

// ─── Pyodide Python runner ────────────────────────────────────────────────────

let pyodideReady = false;
let pyodideInstance: any = null;

async function loadPyodide() {
  if (pyodideReady) return pyodideInstance;
  // @ts-ignore
  if (!window.loadPyodide) throw new Error('Pyodide not loaded');
  // @ts-ignore
  pyodideInstance = await window.loadPyodide({ indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.26.0/full/' });
  pyodideReady = true;
  return pyodideInstance;
}

async function runPython(code: string, testCases: any[]): Promise<TestResult[]> {
  const results: TestResult[] = [];
  try {
    const py = await loadPyodide();
    for (const tc of testCases) {
      try {
        await py.runPythonAsync(code);
        const inputStr    = JSON.stringify(tc.input).slice(1, -1);  // remove []
        const pyResult    = await py.runPythonAsync(`
import json
result = two_sum(${inputStr}) if 'two_sum' in dir() else fib(${inputStr}) if 'fib' in dir() else is_valid(${inputStr}) if 'is_valid' in dir() else max_sub_array(${inputStr}) if 'max_sub_array' in dir() else reverse_string(${inputStr})
json.dumps(result) if result is not None else "null"
`);
        const passed = JSON.stringify(JSON.parse(pyResult)) === JSON.stringify(tc.expected);
        results.push({ input: JSON.stringify(tc.input), expected: JSON.stringify(tc.expected), passed, error: null, output: pyResult });
      } catch (e: any) {
        results.push({ input: JSON.stringify(tc.input), expected: JSON.stringify(tc.expected), passed: false, error: e.message, output: null });
      }
    }
  } catch (e: any) {
    for (const tc of testCases) {
      results.push({ input: JSON.stringify(tc.input), expected: JSON.stringify(tc.expected), passed: false, error: `Pyodide: ${e.message}`, output: null });
    }
  }
  return results;
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface TestResult {
  input:    string;
  expected: string;
  passed:   boolean;
  error:    string | null;
  output:   string | null;
}

// ─── Component ────────────────────────────────────────────────────────────────

const DIFF_COLOR = ['', '#10b981', '#6366f1', '#f59e0b', '#ef4444', '#ef4444'];

export default function CodingPractice() {
  const [selectedProblem, setSelectedProblem] = useState(PROBLEMS[0]);
  const [language,   setLanguage]   = useState<'javascript' | 'python'>('javascript');
  const [code,       setCode]       = useState(PROBLEMS[0].starterJs);
  const [running,    setRunning]    = useState(false);
  const [results,    setResults]    = useState<TestResult[] | null>(null);
  const [review,     setReview]     = useState<any>(null);
  const [reviewing,  setReviewing]  = useState(false);
  const [pyLoading,  setPyLoading]  = useState(false);
  const editorRef = useRef<any>(null);

  const selectProblem = (p: typeof PROBLEMS[0]) => {
    setSelectedProblem(p);
    setCode(language === 'javascript' ? p.starterJs : p.starterPy);
    setResults(null);
    setReview(null);
  };

  const switchLang = (lang: 'javascript' | 'python') => {
    setLanguage(lang);
    setCode(lang === 'javascript' ? selectedProblem.starterJs : selectedProblem.starterPy);
    setResults(null);
  };

  const handleRun = useCallback(async () => {
    setRunning(true);
    setResults(null);
    setReview(null);
    try {
      let res: TestResult[];
      if (language === 'javascript') {
        res = await runJavaScript(code, selectedProblem.testCases, selectedProblem.testRunnerJs);
      } else {
        setPyLoading(true);
        res = await runPython(code, selectedProblem.testCases);
        setPyLoading(false);
      }
      setResults(res);
    } catch (e: any) {
      setResults([{ input: '—', expected: '—', passed: false, error: e.message, output: null }]);
    } finally {
      setRunning(false);
      setPyLoading(false);
    }
  }, [code, language, selectedProblem]);

  const handleReview = useCallback(async () => {
    if (!results) return;
    setReviewing(true);
    try {
      const res = await fetch('/api/practice/code/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          code,
          language,
          problemDescription: selectedProblem.description,
          testResults: results,
        }),
      });
      const json = await res.json();
      if (json.success) setReview(json.data);
    } finally { setReviewing(false); }
  }, [code, language, results, selectedProblem]);

  const passedCount = results ? results.filter(r => r.passed).length : 0;

  return (
    <div className={styles.container}>
      {/* Problem selector */}
      <div className={styles.problemList}>
        {PROBLEMS.map(p => (
          <button key={p.id}
            className={`${styles.problemBtn} ${selectedProblem.id === p.id ? styles.problemBtnActive : ''}`}
            onClick={() => selectProblem(p)}
            id={`prob-${p.id}`}>
            <span className={styles.probTitle}>{p.title}</span>
            <span className={styles.probMeta}>
              <span style={{ color: DIFF_COLOR[p.difficulty] }}>{'●'.repeat(p.difficulty)}</span>
              <span>{p.topic}</span>
            </span>
          </button>
        ))}
      </div>

      <div className={styles.workspace}>
        {/* Description panel */}
        <div className={styles.descPanel}>
          <h2 className={styles.probName}>{selectedProblem.title}</h2>
          <a href={selectedProblem.leetcodeUrl} target="_blank" rel="noopener noreferrer"
            className={styles.lcLink}>View on LeetCode →</a>
          <p className={styles.probDesc}>{selectedProblem.description}</p>

          <div className={styles.examplesTitle}>Examples</div>
          {selectedProblem.examples.map((ex, i) => (
            <div key={i} className={styles.exampleBox}>
              <div className={styles.exLine}><strong>Input:</strong> {ex.input}</div>
              <div className={styles.exLine}><strong>Output:</strong> {ex.output}</div>
              {ex.explanation && <div className={styles.exLine}><em>{ex.explanation}</em></div>}
            </div>
          ))}
        </div>

        {/* Editor panel */}
        <div className={styles.editorPanel}>
          {/* Language toggle */}
          <div className={styles.editorHeader}>
            <div className={styles.langToggle}>
              {(['javascript', 'python'] as const).map(l => (
                <button key={l}
                  className={`${styles.langBtn} ${language === l ? styles.langBtnActive : ''}`}
                  onClick={() => switchLang(l)}
                  id={`lang-${l}`}>
                  {l === 'javascript' ? '⚡ JS' : '🐍 Python'}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className={styles.btnRun} onClick={handleRun} disabled={running} id="btn-run-code">
                {running ? (pyLoading ? '🐍 Loading Pyodide...' : '⏳ Running...') : '▶ Run Tests'}
              </button>
              {results && (
                <button className={styles.btnReview} onClick={handleReview} disabled={reviewing} id="btn-ai-review">
                  {reviewing ? '🤖 Reviewing...' : '🤖 AI Review'}
                </button>
              )}
            </div>
          </div>

          {/* Monaco editor */}
          <div className={styles.editorWrap}>
            <Suspense fallback={<div className={styles.editorLoading}>Loading editor...</div>}>
              <MonacoEditor
                height="360px"
                language={language}
                theme="vs-dark"
                value={code}
                onChange={v => setCode(v || '')}
                onMount={ed => { editorRef.current = ed; }}
                options={{
                  fontSize:        14,
                  minimap:         { enabled: false },
                  scrollBeyondLastLine: false,
                  lineNumbers:     'on',
                  wordWrap:        'on',
                  tabSize:         2,
                  automaticLayout: true,
                  padding:         { top: 12 },
                  fontFamily:      "'JetBrains Mono', 'Fira Code', monospace",
                }}
              />
            </Suspense>
          </div>

          {/* Test results */}
          {results && (
            <div className={styles.testResults}>
              <div className={styles.testResultsHeader}>
                <span style={{ color: passedCount === results.length ? '#10b981' : '#ef4444', fontWeight: 700 }}>
                  {passedCount === results.length ? '✅' : '❌'} {passedCount}/{results.length} tests passed
                </span>
              </div>
              {results.map((r, i) => (
                <div key={i} className={`${styles.testCase} ${r.passed ? styles.tcPass : styles.tcFail}`}>
                  <div className={styles.tcHeader}>
                    <span>{r.passed ? '✅' : '❌'} Case {i + 1}</span>
                    <code className={styles.tcInput}>Input: {r.input}</code>
                  </div>
                  <div className={styles.tcExpected}>Expected: {r.expected}</div>
                  {r.error && <div className={styles.tcError}>Error: {r.error}</div>}
                </div>
              ))}
            </div>
          )}

          {/* AI Review */}
          {review && (
            <div className={styles.aiReview}>
              <div className={styles.reviewTitle}>🤖 AI Code Review</div>
              {review.correctness  && <div className={styles.reviewItem}><strong>Correctness:</strong> {review.correctness}</div>}
              {review.efficiency   && <div className={styles.reviewItem}><strong>Efficiency:</strong> {review.efficiency}</div>}
              {review.style        && <div className={styles.reviewItem}><strong>Style:</strong> {review.style}</div>}
              {review.suggestions && review.suggestions.length > 0 && (
                <div className={styles.reviewItem}>
                  <strong>Suggestions:</strong>
                  <ul className={styles.suggList}>
                    {review.suggestions.map((s: string, i: number) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
