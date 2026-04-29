
'use client';

import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

interface SystemTimeDistributionChartProps {
  allSystemTimes: number[];
  title: string;
  minSamplesRequired: number;
}

interface HistogramDataPoint {
  name: string; // Bin label e.g., "0.0-0.5"
  value: number; // Frequency in this bin
  timeStart: number;
  timeEnd: number;
}

const determineBinWidth = (maxVal: number): number => {
  if (maxVal <= 0) return 0.5; // Default for no data or zero max
  if (maxVal <= 2.5) return 0.25;
  if (maxVal <= 5) return 0.5;
  if (maxVal <= 10) return 1.0;
  if (maxVal <= 25) return 2.5;
  return Math.ceil(maxVal / 10); // Aim for roughly 10 bins if very large, rounding to nearest integer
};


export function SystemTimeDistributionChart({ allSystemTimes, title, minSamplesRequired }: SystemTimeDistributionChartProps) {
  const chartData = useMemo(() => {
    if (!allSystemTimes || allSystemTimes.length < minSamplesRequired) {
      return [];
    }

    const maxObservedTime = Math.max(...allSystemTimes, 0);
    const binWidth = determineBinWidth(maxObservedTime);
    
    // Ensure numEffectiveBins is at least 1, even if maxObservedTime is 0 (e.g. all times are 0)
    // or if maxObservedTime is very small leading to binWidth > maxObservedTime.
    const numEffectiveBins = maxObservedTime === 0 && binWidth > 0 ? 1 : Math.max(1, Math.ceil(maxObservedTime / binWidth));


    const histogram: HistogramDataPoint[] = Array.from({ length: numEffectiveBins }, (_, i) => {
      const start = i * binWidth;
      const end = (i + 1) * binWidth;
      return {
        name: `${start.toFixed(2)}-${end.toFixed(2)}`,
        value: 0,
        timeStart: start,
        timeEnd: end,
      };
    });

    allSystemTimes.forEach(time => {
      let binIndex = Math.floor(time / binWidth);
      // Ensure the time falls into a valid bin, especially for time === maxObservedTime
      if (time === maxObservedTime && maxObservedTime > 0) { // If time is exactly the max, put it in the last bin
         binIndex = Math.max(0, numEffectiveBins - 1);
      } else {
         binIndex = Math.min(binIndex, numEffectiveBins - 1); // General case, cap at last bin
      }
      
      if (histogram[binIndex]) {
        histogram[binIndex].value++;
      } else if (numEffectiveBins === 1 && binIndex === 0){ // Handles case where all times are 0 or fall into one small bin
         histogram[0].value++;
      }
    });

    return histogram;
  }, [allSystemTimes, minSamplesRequired]);

  if (chartData.length === 0) {
    const currentSamples = allSystemTimes ? allSystemTimes.length : 0;
    const neededSamples = minSamplesRequired - currentSamples;
    const message = currentSamples < minSamplesRequired 
      ? `Not enough data... Needs ${neededSamples > 0 ? neededSamples : 0} more served customer(s) to display.`
      : "Run simulation to see distribution.";

    return (
      <div className="h-52 w-full flex flex-col items-center justify-center text-sm text-muted-foreground border border-dashed rounded-md p-4">
        <p className="font-medium mb-1">{title}</p>
        <p>{message}</p>
      </div>
    );
  }
  
  const yDomainMax = Math.max(...chartData.map(d => d.value), 1); // Ensure Y axis is at least 1

  return (
    <div className="mb-3">
      <p className="text-sm text-muted-foreground mb-2 text-center font-medium">{title}</p>
      <div style={{ width: '100%', height: '200px' }}>
        <ResponsiveContainer>
          <BarChart data={chartData} margin={{ top: 5, right: 10, left: -15, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis 
              dataKey="name" 
              fontSize={10} 
              angle={-30}
              textAnchor="end"
              height={40}
              interval={0} // Show all labels if space permits, otherwise Recharts handles it
              label={{ value: "System Time Bins (units)", position: "insideBottom", offset: -5, fontSize: 10 }}
            />
            <YAxis 
              fontSize={10}
              allowDecimals={false}
              domain={[0, yDomainMax]}
              label={{ value: "Frequency", angle: -90, position: "insideLeft", offset: 5, fontSize: 10 }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(var(--background))',
                borderColor: 'hsl(var(--border))',
                borderRadius: 'var(--radius)',
                fontSize: '12px',
              }}
              labelStyle={{ color: 'hsl(var(--foreground))', marginBottom: '4px', fontWeight: 'bold' }}
              itemStyle={{ color: 'hsl(var(--foreground))' }}
              formatter={(value: number) => [`${value} customer(s)`, `Frequency`]}
              labelFormatter={(label) => `Time Bin: ${label}`}
            />
            <Bar dataKey="value" fill="hsl(var(--chart-4))" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
