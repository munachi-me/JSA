import { BarChart3, Database, LayoutDashboard, Layers3, Sparkles, TrendingUp } from "lucide-react";
import { LogoMark } from "@/components/brand/Logo";

const bars = [38, 55, 44, 67, 50, 78, 61, 89, 70, 82, 58, 94];

export function ProductPreview() {
  return (
    <div className="site-preview" role="img" aria-label="Illustrative preview of the JSA workspace showing KPI cards, a bar chart and insights">
      <div className="site-preview-frame" aria-hidden="true">
        <div className="site-preview-top">
          <div className="site-preview-brand"><span className="site-preview-mark"><LogoMark /></span><strong>JSA <small>WORKSPACE</small></strong></div>
          <span className="site-preview-status"><i /> Dataset ready</span>
        </div>
        <div className="site-preview-body">
          <aside className="site-preview-sidebar">
            <span className="is-active"><Layers3 size={12} /> Overview</span>
            <span><Database size={12} /> Datasets</span>
            <span><BarChart3 size={12} /> Analysis</span>
            <span><LayoutDashboard size={12} /> Reports</span>
            <small>LOCAL WORKSPACE</small>
          </aside>
          <div className="site-preview-main">
            <div className="site-preview-title">
              <div><small>WORKSPACE / OVERVIEW</small><strong>Good data. Clear direction.</strong></div>
              <span>Last 30 days</span>
            </div>
            <div className="site-preview-kpis">
              <div><small>Total records</small><strong>12,480</strong><span><TrendingUp size={10} /> 8.4%</span></div>
              <div><small>Avg. order value</small><strong>$84.20</strong><span><TrendingUp size={10} /> 3.1%</span></div>
              <div><small>Active segments</small><strong>08</strong><span className="neutral">Across 4 groups</span></div>
            </div>
            <div className="site-preview-charts">
              <div className="site-preview-chart">
                <div className="site-preview-chart-head"><span>Performance over time</span><small>Illustrative data</small></div>
                <div className="site-preview-bars">{bars.map((height, index) => <span key={index} style={{ height: `${height}%` }} />)}</div>
                <div className="site-preview-labels"><span>Wk 1</span><span>Wk 2</span><span>Wk 3</span><span>Wk 4</span></div>
              </div>
              <div className="site-preview-insights">
                <div className="site-preview-chart-head"><span><Sparkles size={11} /> Insights</span></div>
                <div><i className="dot-accent" /><p><strong>Revenue is trending up</strong><small>Review the latest period.</small></p></div>
                <div><i className="dot-success" /><p><strong>One segment stands out</strong><small>Compare group metrics.</small></p></div>
                <div><i className="dot-warning" /><p><strong>Room to investigate</strong><small>Check values before acting.</small></p></div>
              </div>
            </div>
            <div className="site-preview-foot"><span><i /> Interface preview</span><span>Illustrative data · Not a live workspace</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}
