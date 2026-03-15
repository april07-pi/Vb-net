import { useEffect, useState } from "react";
import { Play, RefreshCw } from "lucide-react";
import { MobileShell } from "@/components/layout/MobileShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import api from "@/lib/api";

const templates = {
  html: "<h1>Hello KodeMamas</h1>\n<p>I can build websites!</p>",
  css: "h1 { color: teal; }\np { font-size: 18px; }",
  javascript: "const name = 'Mama';\nconsole.log('Welcome ' + name);",
  "visual-basic": "Dim name As String\nname = \"Mama\"\nMsgBox(name)",
};

export const PlaygroundPage = ({ user, onLogout }) => {
  const [languageOptions, setLanguageOptions] = useState([
    { id: "html", label: "HTML" },
    { id: "css", label: "CSS" },
    { id: "javascript", label: "JavaScript" },
    { id: "visual-basic", label: "Visual Basic" },
  ]);
  const [language, setLanguage] = useState("html");
  const [code, setCode] = useState(templates.html);
  const [output, setOutput] = useState("Your output will appear here.");
  const [outputMode, setOutputMode] = useState("text");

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
    setCode(templates[language]);
    setOutput("Template reset.");
    setOutputMode("text");
  };

  const runCode = () => {
    if (language === "html") {
      setOutput(code);
      setOutputMode("html");
      return;
    }

    if (language === "javascript") {
      try {
        const result = Function(`"use strict"; ${code}`)();
        setOutput(result !== undefined ? String(result) : "JavaScript ran successfully. Check browser console too.");
      } catch (error) {
        setOutput(`Error: ${error.message}`);
      }
      setOutputMode("text");
      return;
    }

    if (language === "css") {
      setOutput("CSS looks good! Pair this with HTML in the HTML playground template to style your page.");
      setOutputMode("text");
      return;
    }

    if (code.toLowerCase().includes("msgbox") && code.toLowerCase().includes("dim")) {
      setOutput("Visual Basic structure looks good! Your code uses variables and a message box.");
    } else {
      setOutput("Tip: Use Dim for variables and MsgBox to show output.");
    }
    setOutputMode("text");
  };

  return (
    <MobileShell title="Coding Playground" subtitle="Practice HTML, JavaScript & Visual Basic" user={user} onLogout={onLogout}>
      <Card className="rounded-2xl border-none shadow-sm" data-testid="playground-editor-card">
        <CardHeader>
          <CardTitle className="text-lg">Try your code</CardTitle>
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
              <Play className="mr-2 h-4 w-4" /> Run Code
            </Button>
            <Button variant="outline" onClick={resetTemplate} className="min-h-[44px] rounded-full" data-testid="playground-reset-button">
              <RefreshCw className="mr-2 h-4 w-4" /> Reset Template
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-none shadow-sm" data-testid="playground-output-card">
        <CardHeader>
          <CardTitle className="text-lg">Output</CardTitle>
        </CardHeader>
        <CardContent>
          {outputMode === "html" ? (
            <iframe title="HTML Playground Output" srcDoc={output} className="h-52 w-full rounded-xl border border-stone-200 bg-white" data-testid="playground-output-iframe" />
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
