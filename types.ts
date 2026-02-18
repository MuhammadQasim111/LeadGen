
export type SalesRole = 'SDR' | 'AE' | 'Manager';
export type SalesModel = 'b2b' | 'b2c' | 'hybrid';
export type TrendDirection = 'up' | 'down' | 'flat';
export type RiskLevel = 'low' | 'medium' | 'high';
export type Outlook = 'likely_improve' | 'stable' | 'likely_decline';

export interface OrgContext {
  industry: string;
  sales_model: SalesModel;
  sales_cycle_days: number;
  team_size: number;
}

export interface TimeWindow {
  start_date: string;
  end_date: string;
  comparison_window: 'previous_period' | 'previous_month' | 'previous_quarter';
}

export interface RepMetrics {
  rep_id: string;
  name: string;
  role: SalesRole;
  region: string;
  revenue_generated: number;
  deals_closed: number;
  deals_lost: number;
  conversion_rate: number;
  avg_deal_size: number;
  calls_made: number;
  emails_sent: number;
  meetings_booked: number;
  follow_up_time_hours: number;
}

export interface TeamAggregates {
  avg_revenue: number;
  avg_conversion_rate: number;
  avg_follow_up_time_hours: number;
}

export interface HistoricalTrends {
  revenue_trend: TrendDirection;
  conversion_trend: TrendDirection;
  activity_trend: TrendDirection;
}

export interface SalesIntelInput {
  organization_context: OrgContext;
  time_window: TimeWindow;
  rep_metrics: RepMetrics;
  team_aggregates: TeamAggregates;
  historical_trends: HistoricalTrends;
}

export interface SalesIntelResponse {
  status: 'success' | 'insufficient_data';
  missing_fields?: string[];
  performance_summary: string;
  leaderboard_insight: string;
  coaching_actions: string[];
  risk_level: RiskLevel;
  risk_reason: string;
  next_period_outlook: Outlook;
  confidence_basis: string;
}
