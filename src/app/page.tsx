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

const ALL_PROVIDERS = ["Claude", "Copilot", "MiniMax"];

const PROVIDER_ICONS: Record<string, string> = {
  Claude: "🔵",
  Copilot: "🟢",
  MiniMax: "🟣",
};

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

interface RuleResult {
  rule: Rule;
  passed: boolean;
  evidence: string[];
  message: string;
}

interface ProviderResult {
  provider: string;
  results: RuleResult[];
  summary: string;
  passedCount: number;
}

export default function Home() {
  const [code, setCode] = useState(SAMPLE_CODE);
  const [selectedRules, setSelectedRules] = useState<Rule[]>(["lint", "no_secrets"]);
  const [selectedProviders, setSelectedProviders] = useState<string[]>(["Claude", "Copilot"]);
  const [results, setResults] = useState<ProviderResult[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copiedIndex, setCopiedIndex] = useState<{ provider: number; rule: number } | null>(null);

  const toggleRule = (rule: Rule) => {
    setSelectedRules((prev) =>
      prev.includes(rule) ? prev.filter((r) => r !== rule) : [...prev, rule]
    );
    setResults(null);
  };

  const toggleProvider = (provider: string) => {
    setSelectedProviders((prev) =>
      prev.includes(provider) ? prev.filter((p) => p !== provider) : [...prev, provider]
    );
    setResults(null);
  };

  const handleEnforce = async () => {
    if (selectedRules.length === 0) {
      setError("请至少选择一条规则");
      return;
    }
    if (selectedProviders.length === 0) {
      setError("请至少选择一个 AI 供应商");
      return;
    }

    setLoading(true);
    setError("");
    setResults(null);

    try {
      const res = await fetch("/api/enforce", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, rules: selectedRules, providers: selectedProviders }),
      });

      const data = await res.json();
      setResults(data.results || []);
    } catch (err) {
      setError("执行失败，请重试");
    } finally {
      setLoading(false);
    }
  };

  const copyEvidence = (evidence: string[], providerIdx: number, ruleIdx: number) => {
    navigator.clipboard.writeText(evidence.join("\n"));
    setCopiedIndex({ provider: providerIdx, rule: ruleIdx });
    setTimeout(() => setCopiedIndex(null), 1500);
  };

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <h1 className="text-2xl font-bold text-gray-900">
            🪝 AI Hooks Enforcement Layer
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            跨供应商规则执行——让所有 AI 都遵守你的规则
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

            {/* Providers */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-200">
                <span className="font-medium text-gray-800">🤖 AI 供应商</span>
                <span className="text-xs text-gray-500 ml-2">
                  {selectedProviders.length} / {ALL_PROVIDERS.length} 已选
                </span>
              </div>
              <div className="p-4 grid grid-cols-3 gap-3">
                {ALL_PROVIDERS.map((provider) => {
                  const isSelected = selectedProviders.includes(provider);
                  return (
                    <button
                      key={provider}
                      onClick={() => toggleProvider(provider)}
                      className={`p-3 rounded-lg border-2 text-center transition-all ${
                        isSelected
                          ? "border-blue-500 bg-blue-50"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <div className="text-2xl mb-1">{PROVIDER_ICONS[provider]}</div>
                      <span className="font-medium text-sm text-gray-800">{provider}</span>
                    </button>
                  );
                })}
              </div>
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
              disabled={loading || selectedRules.length === 0 || selectedProviders.length === 0}
              className="w-full py-4 bg-blue-600 text-white rounded-xl font-medium text-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? "🔄 并行执行中..." : "✅ 执行跨供应商 Hooks"}
            </button>

            {error && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
                {error}
              </div>
            )}
          </div>

          {/* Right: Results */}
          <div className="space-y-4">
            {results && results.length > 0 ? (
              <>
                {/* Provider Summary Cards */}
                <div className="grid grid-cols-3 gap-3">
                  {results.map((providerResult, idx) => (
                    <div
                      key={idx}
                      className={`rounded-xl p-4 border-2 ${
                        providerResult.passedCount === selectedRules.length
                          ? "bg-green-50 border-green-200"
                          : providerResult.passedCount > 0
                          ? "bg-yellow-50 border-yellow-200"
                          : "bg-red-50 border-red-200"
                      }`}
                    >
                      <div className="text-2xl mb-1">{PROVIDER_ICONS[providerResult.provider]}</div>
                      <div className="font-bold text-gray-900">
                        {providerResult.passedCount} / {selectedRules.length}
                      </div>
                      <div className="text-xs text-gray-600">{providerResult.provider}</div>
                    </div>
                  ))}
                </div>

                {/* Rule-by-Rule Comparison */}
                <div className="space-y-4">
                  {selectedRules.map((rule, ruleIdx) => {
                    const allPassed = results.every((r) =>
                      r.results.find((res) => res.rule === rule)?.passed
                    );
                    const anyFailed = results.some((r) =>
                      r.results.find((res) => res.rule === rule) && !r.results.find((res) => res.rule === rule)?.passed
                    );

                    return (
                      <div
                        key={ruleIdx}
                        className={`rounded-xl border-2 overflow-hidden ${
                          allPassed
                            ? "bg-white border-green-300"
                            : anyFailed
                            ? "bg-white border-yellow-300"
                            : "bg-white border-red-300"
                        }`}
                      >
                        <div className="px-4 py-3 border-b border-gray-100 flex items-center gap-2">
                          <span className="text-xl">{RULE_ICONS[rule]}</span>
                          <span className="font-semibold text-gray-800">
                            {RULE_DESCRIPTIONS[rule]}
                          </span>
                          <span className="ml-auto text-xs">
                            {allPassed
                              ? "✅ 全部通过"
                              : anyFailed
                              ? "⚠️ 部分失败"
                              : "❌ 全部失败"}
                          </span>
                        </div>

                        <div className="divide-y divide-gray-100">
                          {results.map((providerResult, providerIdx) => {
                            const ruleResult = providerResult.results.find(
                              (res) => res.rule === rule
                            );
                            const isCopied =
                              copiedIndex?.provider === providerIdx &&
                              copiedIndex?.rule === ruleIdx;

                            return (
                              <div key={providerIdx} className="px-4 py-3">
                                <div className="flex items-center gap-2 mb-2">
                                  <span className="text-lg">
                                    {PROVIDER_ICONS[providerResult.provider]}
                                  </span>
                                  <span className="font-medium text-sm text-gray-700">
                                    {providerResult.provider}
                                  </span>
                                  <span
                                    className={`ml-auto text-xs px-2 py-1 rounded ${
                                      ruleResult?.passed
                                        ? "bg-green-100 text-green-700"
                                        : "bg-red-100 text-red-700"
                                    }`}
                                  >
                                    {ruleResult?.passed ? "✅ 通过" : "❌ 失败"}
                                  </span>
                                </div>
                                <div className="space-y-1 ml-8">
                                  {ruleResult?.evidence.map((ev, i) => (
                                    <div key={i} className="text-xs text-gray-600">
                                      • {ev}
                                    </div>
                                  ))}
                                </div>
                                <button
                                  onClick={() =>
                                    ruleResult &&
                                    copyEvidence(ruleResult.evidence, providerIdx, ruleIdx)
                                  }
                                  className="ml-8 mt-2 text-xs text-gray-400 hover:text-gray-600"
                                >
                                  {isCopied ? "✓ 已复制" : "📋 复制证据"}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="bg-white rounded-xl border-2 border-dashed border-gray-200 h-96 flex flex-col items-center justify-center text-gray-400">
                <span className="text-5xl mb-4">🔍</span>
                <p className="text-lg font-medium">等待执行</p>
                <p className="text-sm">选择供应商、规则后点击执行</p>
              </div>
            )}
          </div>
        </div>

        {/* Footer explanation */}
        <div className="mt-8 p-6 bg-gray-100 rounded-xl">
          <h3 className="font-bold text-gray-800 mb-2">💡 跨供应商的意义</h3>
          <p className="text-sm text-gray-600">
            Claude Code Hooks 只能覆盖 Claude，Copilot 没有 hooks 系统。
            真正的痛点是：当你的团队同时使用多个 AI 工具时，没有任何办法让它们遵守同一套规则。
            我们的 enforcement layer 让所有 AI 供应商都遵守你定义的规则——而不是各行其是。
          </p>
        </div>
      </div>
    </main>
  );
}
