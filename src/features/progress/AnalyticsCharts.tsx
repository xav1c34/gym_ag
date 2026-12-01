import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { formatNumber } from '@/utils/validation';

export interface ChartSeriesPoint {
  label: string;
  value: number;
  secondaryValue?: number | null;
  meta?: unknown;
}

interface SimpleTrendChartProps {
  data: ChartSeriesPoint[];
  unit: string;
  primaryLabel: string;
  secondaryLabel?: string;
  onPointSelect?: (point: ChartSeriesPoint) => void;
}

export function SimpleTrendChart({
  data,
  unit,
  primaryLabel,
  secondaryLabel,
  onPointSelect
}: SimpleTrendChartProps) {
  if (data.length === 0) return null;

  return (
    <div className="h-56 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
          onClick={(state) => {
            const idx = state?.activeTooltipIndex;
            if (typeof idx === 'number' && data[idx] && onPointSelect) {
              onPointSelect(data[idx]!);
            }
          }}
        >
          <CartesianGrid stroke="var(--border-subtle)" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="label"
            stroke="var(--text-secondary)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="var(--text-secondary)"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            domain={['auto', 'auto']}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-subtle)',
              borderRadius: '12px',
              color: 'var(--text-primary)',
              fontSize: '12px'
            }}
            formatter={(val, name) => [
              `${formatNumber(Number(val ?? 0))} ${unit}`,
              String(name)
            ]}
          />
          <Line
            type="monotone"
            dataKey="value"
            name={primaryLabel}
            stroke="var(--accent)"
            strokeWidth={2.5}
            dot={{ r: 4, fill: 'var(--accent)', strokeWidth: 0 }}
            activeDot={{ r: 6, fill: 'var(--accent)', stroke: 'var(--bg-primary)', strokeWidth: 2 }}
          />
          {secondaryLabel && (
            <Line
              type="monotone"
              dataKey="secondaryValue"
              name={secondaryLabel}
              stroke="var(--warning)"
              strokeWidth={2}
              strokeDasharray="4 4"
              dot={false}
              connectNulls
            />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export default SimpleTrendChart;
