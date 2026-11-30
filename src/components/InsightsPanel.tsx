import { AlertTriangle, Lightbulb, Sparkles } from 'lucide-react';
import type { MonthlyInsight } from '../types/finance';

interface InsightsPanelProps {
  insights: MonthlyInsight[];
  usedModel: 'gemini' | 'local';
}

export function InsightsPanel({ insights, usedModel }: InsightsPanelProps) {
  if (insights.length === 0) return null;

  return (
    <section className="insights-grid" aria-label="Insights financeiros">
      {insights.map((insight, idx) => (
        <article key={idx} className="insight-card">
          <div className={`insight-tag ${insight.type}`}>
            {insight.type === 'warning' ? (
              <AlertTriangle size={13} />
            ) : insight.type === 'tip' ? (
              <Lightbulb size={13} />
            ) : (
              <Sparkles size={13} />
            )}
            <span>
              {usedModel === 'gemini' ? 'Insight Gemini IA' : 'Análise Inteligente'}
            </span>
          </div>
          <h3 className="insight-title">{insight.title}</h3>
          <p className="insight-detail">{insight.detail}</p>
        </article>
      ))}
    </section>
  );
}
