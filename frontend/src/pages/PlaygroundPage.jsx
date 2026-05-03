import { useEffect, useState } from "react";
import { Play, RefreshCw } from "lucide-react";
import { MobileShell } from "@/components/layout/MobileShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import api from "@/lib/api";
import { t } from "@/lib/i18n";

const templates = {
  html: "<h1>Hello KodeMamas</h1>\n<p>I can build websites!</p>",
  css: "h1 { color: teal; }\np { font-size: 18px; }",
  javascript: "const name = 'Mama';\nconsole.log('Welcome ' + name);",
  "visual-basic": "Dim name As String\nname = \"Mama\"\nMsgBox(name)",
};

const RESTRICTED_JS_PATTERN = /\b(fetch|XMLHttpRequest|WebSocket|EventSource|localStorage|sessionStorage|indexedDB|document\.cookie|navigator\.serviceWorker|importScripts|window\.open|postMessage\s*\(|while\s*\(\s*true\s*\)|for\s*\(\s*;\s*;\s*\))/i;

const sanitizeHtmlInput = (rawHtml) => {
  return rawHtml
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, "")
    .replace(/<object[\s\S]*?>[\s\S]*?<\/object>/gi, "")
    .replace(/<embed[\s\S]*?>/gi, "")
    .replace(/on\w+\s*=\s*"[^"]*"/gi, "")
    .replace(/on\w+\s*=\s*'[^']*'/gi, "")
    .replace(/on\w+\s*=\s*[^\s>]+/gi, "");
};

const buildSafeHtmlPreview = (sanitizedHtml) => `
<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data: https:; font-src data: https:;" />
    <style>
      body { font-family: Arial, sans-serif; padding: 12px; margin: 0; color: #264653; }
    </style>
  </head>
  <body>
    ${sanitizedHtml}
  </body>
</html>
`;

const buildSafeJavaScriptSandbox = (code, timeoutText, resultText) => {
  const escapedCode = JSON.stringify(code);
  const escapedTimeout = JSON.stringify(timeoutText);
  const escapedResult = JSON.stringify(resultText);
  const workerSource = [
    "self.console = {",
    "  log: (...args) => self.postMessage({ type: 'log', value: args.join(' ') })",
    "};",
    "self.onmessage = (event) => {",
    "  const userCode = event.data.code || '';",
    "  try {",
    "    const fn = new Function('\\\"use strict\\\";\\n' + userCode);",
    "    const result = fn();",
    "    self.postMessage({ type: 'result', value: result === undefined ? '' : String(result) });",
    "  } catch (err) {",
    "    self.postMessage({ type: 'error', value: err?.message || 'Unknown error' });",
    "  }",
    "};",
  ].join("\n");
  const escapedWorkerSource = JSON.stringify(workerSource);

  return `
<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      body { font-family: monospace; padding: 10px; margin: 0; background: #0f172a; color: #d1fae5; }
      #out { white-space: pre-wrap; line-height: 1.5; }
    </style>
  </head>
  <body>
    <div id="out">Running safely...</div>
    <script>
      const code = ${escapedCode};
      const timeoutLabel = ${escapedTimeout};
      const resultLabel = ${escapedResult};
      const out = document.getElementById('out');

      const workerScript = ${escapedWorkerSource};

      const blob = new Blob([workerScript], { type: 'application/javascript' });
      const worker = new Worker(URL.createObjectURL(blob));
      const logs = [];
      let finished = false;

      const timer = setTimeout(() => {
        if (finished) return;
        worker.terminate();
        out.textContent = timeoutLabel;
      }, 1200);

      worker.onmessage = (event) => {
        const data = event.data || {};
        if (data.type === 'log') {
          logs.push(data.value);
          return;
        }
        if (data.type === 'error') {
          clearTimeout(timer);
          finished = true;
          out.textContent = 'Error: ' + data.value;
          worker.terminate();
          return;
        }
        if (data.type === 'result') {
          clearTimeout(timer);
          finished = true;
          const chunks = [];
          if (logs.length) chunks.push(logs.join('\\n'));
          chunks.push(data.value ? ('Result: ' + data.value) : resultLabel);
          out.textContent = chunks.join('\\n');
          worker.terminate();
        }
      };

      worker.postMessage({ code });
    </script>
  </body>
</html>
`;
};

const analyzeVisualBasicCode = (code) => {
  const checks = {
    hasDim: /\bDim\s+[A-Za-z_][A-Za-z0-9_]*\s+As\s+[A-Za-z]+/i.test(code),
    hasAssignment: /\b[A-Za-z_][A-Za-z0-9_]*\s*=\s*.+/i.test(code),
    hasMsgBox: /\bMsgBox\s*\(/i.test(code),
    hasCondition: /\bIf\b[\s\S]*\bThen\b[\s\S]*(\bEnd\s+If\b)?/i.test(code),
    hasMath: /[+\-*/]/.test(code),
  };

  const score = Object.values(checks).reduce((sum, pass) => sum + (pass ? 20 : 0), 0);
  let level = "Starter";
  if (score >= 80) level = "Strong";
  else if (score >= 60) level = "Developing";

  return { checks, score, level };
};

export const PlaygroundPage = ({ user, onLogout, onLanguageChange }) => {
  const [languageOptions, setLanguageOptions] = useState([
    { id: "html", label: "HTML" },
    { id: "css", label: "CSS" },
    { id: "javascript", label: "JavaScript" },
    { id: "visual-basic", label: "Visual Basic" },
  ]);
  const [language, setLanguage] = useState("html");
  const [code, setCode] = useState(templates.html);
  const [output, setOutput] = useState("");
  const [sandboxDoc, setSandboxDoc] = useState("");
  const [sandboxPermissions, setSandboxPermissions] = useState("");
  const [outputMode, setOutputMode] = useState("text");
  const lang = user?.language || localStorage.getItem("kodemamas_language") || "en";

  useEffect(() => {
    setOutput(t(lang, "playground.placeholder"));
  }, [lang]);

  useEffect(() => {
    const loadProgrammingLanguages = async () => {
      try {
        const response = await api.get("/playground/languages");
        if (Array.isArray(response.data) && response.data.length) {
          setLanguageOptions(response.data);
        }
      } catch {
        // keep fallback list
      }
    };
    loadProgrammingLanguages();
  }, []);

  const resetTemplate = () => {
    setCode(templates[language] || templates.html);
    setOutput(t(lang, "playground.resetDone"));
    setSandboxDoc("");
    setSandboxPermissions("");
    setOutputMode("text");
  };

  const runCode = () => {
    if (language === "html") {
      const sanitized = sanitizeHtmlInput(code);
      setSandboxDoc(buildSafeHtmlPreview(sanitized));
      setSandboxPermissions("");
      setOutput(t(lang, "playground.sandboxHtmlSafe"));
      setOutputMode("sandbox");
      return;
    }

    if (language === "javascript") {
      if (RESTRICTED_JS_PATTERN.test(code)) {
        setOutput(t(lang, "playground.sandboxBlocked"));
        setOutputMode("text");
        return;
      }
      setSandboxDoc(buildSafeJavaScriptSandbox(code, t(lang, "playground.sandboxTimeout"), t(lang, "playground.sandboxResult")));
      setSandboxPermissions("allow-scripts");
      setOutputMode("sandbox");
      return;
    }

    if (language === "css") {
      setOutput(t(lang, "playground.cssTip"));
      setOutputMode("text");
      return;
    }

    const result = analyzeVisualBasicCode(code);
    const hints = [];
    if (!result.checks.hasDim) hints.push(t(lang, "playground.vbNeedDim"));
    if (!result.checks.hasAssignment) hints.push(t(lang, "playground.vbNeedAssign"));
    if (!result.checks.hasMsgBox) hints.push(t(lang, "playground.vbNeedOutput"));
    if (!result.checks.hasCondition) hints.push(t(lang, "playground.vbNeedCondition"));
    if (!result.checks.hasMath) hints.push(t(lang, "playground.vbNeedMath"));

    const checklist = [
      `${result.checks.hasDim ? "✅" : "❌"} ${t(lang, "playground.vbCheckDim")}`,
      `${result.checks.hasAssignment ? "✅" : "❌"} ${t(lang, "playground.vbCheckAssign")}`,
      `${result.checks.hasMsgBox ? "✅" : "❌"} ${t(lang, "playground.vbCheckOutput")}`,
      `${result.checks.hasCondition ? "✅" : "❌"} ${t(lang, "playground.vbCheckCondition")}`,
      `${result.checks.hasMath ? "✅" : "❌"} ${t(lang, "playground.vbCheckMath")}`,
    ];

    const outputLines = [
      t(lang, "playground.vbScore", { score: result.score }),
      t(lang, "playground.vbLevel", { level: result.level }),
      t(lang, "playground.vbChecklist"),
      ...checklist,
    ];

    if (hints.length) {
      outputLines.push(t(lang, "playground.vbHint", { hint: hints[0] }));
    } else {
      outputLines.push(t(lang, "playground.vbGood"));
    }

    setOutput(outputLines.join("\n"));
    setSandboxDoc("");
    setSandboxPermissions("");
    setOutputMode("text");
  };

  return (
    <MobileShell title={t(lang, "playground.title")} subtitle={t(lang, "playground.subtitle")} user={user} onLogout={onLogout} onLanguageChange={onLanguageChange}>
      <Card className="rounded-2xl border-none shadow-sm" data-testid="playground-editor-card">
        <CardHeader>
          <CardTitle className="text-lg">{t(lang, "playground.try")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <select
            value={language}
            onChange={(event) => {
              setLanguage(event.target.value);
              setCode(templates[event.target.value] || templates.html);
            }}
            className="min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
            data-testid="playground-language-select"
          >
            {languageOptions.map((option) => (
              <option key={option.id} value={option.id} data-testid={`playground-language-option-${option.id}`}>
                {option.label}
              </option>
            ))}
          </select>

          <Textarea value={code} onChange={(event) => setCode(event.target.value)} className="min-h-[220px] rounded-xl bg-[#264653] font-mono text-xs text-white" data-testid="playground-code-input" />

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Button onClick={runCode} className="min-h-[44px] rounded-full bg-primary text-white" data-testid="playground-run-button">
              <Play className="mr-2 h-4 w-4" /> {t(lang, "playground.run")}
            </Button>
            <Button variant="outline" onClick={resetTemplate} className="min-h-[44px] rounded-full" data-testid="playground-reset-button">
              <RefreshCw className="mr-2 h-4 w-4" /> {t(lang, "playground.reset")}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-none shadow-sm" data-testid="playground-output-card">
        <CardHeader>
          <CardTitle className="text-lg">{t(lang, "playground.output")}</CardTitle>
        </CardHeader>
        <CardContent>
          {outputMode === "sandbox" ? (
            <iframe
              title="Secure Playground Output"
              srcDoc={sandboxDoc}
              sandbox={sandboxPermissions}
              className="h-56 w-full rounded-xl border border-stone-200 bg-white"
              data-testid="playground-output-iframe"
            />
          ) : (
            <pre className="min-h-[130px] whitespace-pre-wrap rounded-xl bg-stone-900 p-3 text-xs text-green-300" data-testid="playground-output-text">
              {output}
            </pre>
          )}
        </CardContent>
      </Card>
    </MobileShell>
  );
};
