
'use client';

import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, XAxis, YAxis, Tooltip } from 'recharts';
import { useMemo } from 'react';

interface ArrivalDistributionChartProps {
  rawCounts: number[];
  meanArrivalRate: number;
  title: string;
  minSamplesRequired: number;
}

interface HistogramData {
  name: string; // e.g., "0 arrivals", "1 arrival"
  value: number; // frequency
  count: number; // numeric count for sorting/domain
}

export function ArrivalDistributionChart({ rawCounts, meanArrivalRate, title, minSamplesRequired }: ArrivalDistributionChartProps) {
  const histogramData = useMemo(() => {
    if (!rawCounts || rawCounts.length < minSamplesRequired) {
      return [];
    }

    const frequencyMap: Map<number, number> = new Map();
    let maxCount = 0;
    for (const count of rawCounts) {
      frequencyMap.set(count, (frequencyMap.get(count) || 0) + 1);
      if (count > maxCount) {
        maxCount = count;
      }
    }

    const data: HistogramData[] = [];
    for (let i = 0; i <= maxCount; i++) {
      data.push({
        name: `${i} arrival${i === 1 ? '' : 's'}`,
        value: frequencyMap.get(i) || 0,
        count: i,
      });
    }
    return data;
  }, [rawCounts, minSamplesRequired]);

  if (histogramData.length === 0) {
    const currentSamples = rawCounts ? rawCounts.length : 0;
    const neededSamples = minSamplesRequired - currentSamples;
    const message = currentSamples < minSamplesRequired 
      ? `Collecting data... Needs ${neededSamples > 0 ? neededSamples : 0} more sample interval(s) to display.`
      : "Run simulation to see distribution.";
      
    return (
      <div className="h-48 w-full flex flex-col items-center justify-center text-sm text-muted-foreground border border-dashed rounded-md p-4">
        <p className="font-medium mb-1">{title}</p>
        <p>{message}</p>
      </div>
    );
  }
  
  // Determine a dynamic X-axis domain to ensure the reference line is visible
  // and there's some padding around the max observed count.
  const xDomainMax = Math.max(Math.ceil(meanArrivalRate) + 2, Math.max(...histogramData.map(d => d.count)) + 1, 5);


  return (
    <div className="mb-3">
      <p className="text-sm text-muted-foreground mb-2 text-center font-medium">{title}</p>
      <div style={{ width: '100%', height: '200px' }}>
        <ResponsiveContainer>
          <BarChart data={histogramData} margin={{ top: 5, right: 0, left: -25, bottom: 5 }}> {/* Adjusted left margin for YAxis */}
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis 
              dataKey="name" 
              fontSize={10} 
              angle={-30} 
              textAnchor="end" 
              height={40}
              domain={[0, xDomainMax]}
              tickFormatter={(value, index) => histogramData[index]?.count.toString() ?? ''} // Show numeric count
            />
            <YAxis fontSize={10} allowDecimals={false} />
            <Tooltip
                contentStyle={{
                    backgroundColor: 'hsl(var(--background))',
                    borderColor: 'hsl(var(--border))',
                    borderRadius: 'var(--radius)',
                    fontSize: '12px',
                }}
                labelStyle={{ color: 'hsl(var(--foreground))', marginBottom: '4px', fontWeight: 'bold' }}
                itemStyle={{ color: 'hsl(var(--foreground))' }}
                formatter={(value: number, name: string, props) => [`${value} interval(s)`, `Count: ${props.payload.name}`]}
            />
            <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
            <ReferenceLine 
              x={meanArrivalRate} 
              stroke="hsl(var(--accent))" 
              strokeWidth={2}
              strokeDasharray="3 3"
              ifOverflow="extendDomain"
            >
                <YAxis yAxisId="refLabel" hide={true} />
                 {/* Recharts does not directly support label text rotation or complex styling.
                     A simple label is added. Advanced label styling would require custom SVG. */}
            </ReferenceLine>
          </BarChart>
        </ResponsiveContainer>
         <p className="text-xs text-center text-muted-foreground mt-1">
            Vertical dashed line indicates configured Mean Arrival Rate ({meanArrivalRate.toFixed(1)}).
          </p>
      </div>
    </div>
  );
}
