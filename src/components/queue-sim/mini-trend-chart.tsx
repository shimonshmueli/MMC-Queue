
'use client';

import { Area, AreaChart, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import type { HistoricalDataPoint } from '@/types/queue-sim';

interface MiniTrendChartProps {
  data: HistoricalDataPoint[];
  title: string;
  color: string; // HSL color string e.g. "hsl(var(--chart-1))"
  dataKey?: string; // default 'value'
  yAxisDomain?: [number | string, number | string];
}

export function MiniTrendChart({ data, title, color, dataKey = 'value', yAxisDomain }: MiniTrendChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="h-16 w-full flex items-center justify-center text-xs text-muted-foreground border border-dashed rounded-md">
        {title}: No data
      </div>
    );
  }
  
  const processedData = data.map(d => ({
    time: d.time,
    [dataKey]: Number.isFinite(d.value) ? d.value : 0 
  }));

  return (
    <div className="mb-3">
      <p className="text-xs text-muted-foreground mb-1 text-center">{title}</p>
      <div style={{ width: '100%', height: '50px' }}> {/* Fixed height for mini charts */}
        <ResponsiveContainer>
          <AreaChart data={processedData}>
            <XAxis dataKey="time" hide={true} />
            <YAxis hide={true} domain={yAxisDomain || ['auto', 'auto']} />
            <Area
              dataKey={dataKey}
              type="monotone"
              stroke={color}
              fill={color}
              fillOpacity={0.3}
              strokeWidth={2}
              isAnimationActive={false} // More responsive for fast updates
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
