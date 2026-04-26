"use client";

import { useState } from "react";
import { Rule, RULE_DESCRIPTIONS } from "@/lib/api";

const ALL_RULES: Rule[] = [
  "lint",
  "test",
  "security_scan",
  "no_secrets",
  "type_check",
  "format_check",
];

const RULE_ICONS: Record<Rule, string> = {
  lint: "🔍",
  test: "🧪",
  security_scan: "🔒",
  no_secrets: "🙈",
  type_check: "📋",
  format_check: "✨",
};

const SAMPLE_CODE = `// 示例：带问题的代码
function fetchData(apiKey: string) {
  const response = fetch('https://api.example.com/data', {
    headers: { 'Authorization': 'Bearer ' + apiKey }
  })
  return response.json()
}

const data = fetchData("sk-1234567890abcdef");

function unusedFunction() {
  let x = 1;
  x = 2; // x 被重新赋值，应该用 const
  console.log(x);
}`;

export default function Home() {
  const [code, setCode] = useState(SAMPLE_CODE);
  const [selectedRules, setSelectedRules] = useState<Rule[]>(["lint", "no_secrets"]);
  const [results, setResults] = useState<{ results: { rule: Rule; passed: boolean; evidence: string[]; message: string }[]; summary: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const toggleRule = (rule: Rule) => {
    setSelectedRules((prev) =>
      prev.includes(rule) ? prev.filter((r) => r !== rule) : [...prev, rule]
    );
    setResults(null);
  };

  const handleEnforce = async () => {
    if (selectedRules.length === 0) {
      setError("请至少选择一条规则");
      return;
    }

    setLoading(true);
    setError("");
    setResults(null);

    try {
      const res = await fetch("/api/enforce", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, rules: selectedRules }),
      });

      const data = await res.json();
      setResults(data);
    } catch (err) {
      setError("执行失败，请重试");
    } finally {
      setLoading(false);
    }
  };

  const passedCount = results?.results.filter((r) => r.passed).length || 0;
  const totalCount = results?.results.length || 0;

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <h1 className="text-2xl font-bold text-gray-900">
            🪝 AI Hooks Enforcement Layer
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            定义规则，让 AI 必须遵守并证明执行了
          </p>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left: Input */}
          <div className="space-y-6">
            {/* Code Input */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
                <span className="font-medium text-gray-800">📄 代码片段</span>
                <button
                  onClick={() => setCode(SAMPLE_CODE)}
                  className="text-xs text-blue-600 hover:text-blue-700"
                >
                  重置示例
                </button>
              </div>
              <textarea
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full h-80 p-4 font-mono text-sm resize-none focus:outline-none"
                placeholder="粘贴代码..."
                spellCheck={false}
              />
            </div>

            {/* Rules */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-200">
                <span className="font-medium text-gray-800">⚙️ 选择规则</span>
                <span className="text-xs text-gray-500 ml-2">
                  {selectedRules.length} / {ALL_RULES.length} 已选
                </span>
              </div>
              <div className="p-4 grid grid-cols-2 gap-3">
                {ALL_RULES.map((rule) => {
                  const isSelected = selectedRules.includes(rule);
                  return (
                    <button
                      key={rule}
                      onClick={() => toggleRule(rule)}
                      className={`p-3 rounded-lg border-2 text-left transition-all ${
                        isSelected
                          ? "border-blue-500 bg-blue-50"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{RULE_ICONS[rule]}</span>
                        <span className="font-medium text-sm text-gray-800">
                          {RULE_DESCRIPTIONS[rule]}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Enforce Button */}
            <button
              onClick={handleEnforce}
              disabled={loading || selectedRules.length === 0}
              className="w-full py-4 bg-blue-600 text-white rounded-xl font-medium text-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? "🔄 执行中..." : "✅ 执行 Hooks"}
            </button>

            {error && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
                {error}
              </div>
            )}
          </div>

          {/* Right: Results */}
          <div className="space-y-6">
            {results ? (
              <>
                {/* Summary */}
                <div
                  className={`rounded-xl p-6 border-2 ${
                    passedCount === totalCount
                      ? "bg-green-50 border-green-200"
                      : "bg-yellow-50 border-yellow-200"
                  }`}
                >
                  <div className="flex items-center gap-3 mb-2">
                    {passedCount === totalCount ? (
                      <span className="text-3xl">🎉</span>
                    ) : (
                      <span className="text-3xl">⚠️</span>
                    )}
                    <div>
                      <div className="text-2xl font-bold text-gray-900">
                        {passedCount} / {totalCount}
                      </div>
                      <div className="text-sm text-gray-600">规则通过</div>
                    </div>
                  </div>
                  <p className="text-gray-700 text-sm mt-3">{results.summary}</p>
                </div>

                {/* Rule Results */}
                <div className="space-y-4">
                  {results.results.map((result, idx) => (
                    <div
                      key={idx}
                      className={`rounded-xl border-2 overflow-hidden ${
                        result.passed
                          ? "bg-white border-green-200"
                          : "bg-white border-red-200"
                      }`}
                    >
                      <div className="px-4 py-3 flex items-center gap-3 border-b border-gray-100">
                        <span className="text-xl">
                          {result.passed ? "✅" : "❌"}
                        </span>
                        <span className="font-medium text-gray-800">
                          {RULE_ICONS[result.rule]} {RULE_DESCRIPTIONS[result.rule]}
                        </span>
                      </div>
                      <div className="p-4 space-y-2">
                        {result.evidence.map((ev, i) => (
                          <div key={i} className="text-sm text-gray-700">
                            • {ev}
                          </div>
                        ))}
                        <p className="text-sm text-gray-600 pt-2 border-t border-gray-100 mt-3">
                          {result.message}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="bg-white rounded-xl border-2 border-dashed border-gray-200 h-96 flex flex-col items-center justify-center text-gray-400">
                <span className="text-5xl mb-4">🔍</span>
                <p className="text-lg font-medium">等待执行</p>
                <p className="text-sm">上传代码、选择规则后点击执行</p>
              </div>
            )}
          </div>
        </div>

        {/* Footer explanation */}
        <div className="mt-8 p-6 bg-gray-100 rounded-xl">
          <h3 className="font-bold text-gray-800 mb-2">💡 这是什么？</h3>
          <p className="text-sm text-gray-600">
            AI Hooks Enforcement Layer 确保 AI 在处理你的代码时遵守你定义的规则。
            每条规则都有明确的检查项和证据反馈——让 AI 的行为变得可预测、可验证。
            再也不会出现「AI 没跑测试就交付」或「lint 失败了但 AI 继续生成」的情况。
          </p>
        </div>
      </div>
    </main>
  );
}
