
'use client';

import type { SimulationStats } from '@/types/queue-sim';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';
import { MiniTrendChart } from './mini-trend-chart';
import { SystemTimeDistributionChart } from './system-time-distribution-chart'; 

interface QueueStatsProps {
  stats: SimulationStats;
  currentTime: number;
  queueLength: number; // This is the current length of customers in 'waiting' state
  numServers: number;
  minSamplesForDistributionCharts: number;
}

export function QueueStats({ stats, currentTime, queueLength, numServers, minSamplesForDistributionCharts }: QueueStatsProps) {
  const avgQueueWaitTime = stats.customersServed > 0 ? stats.cumulativeQueueWaitTime / stats.customersServed : 0;
  const avgSystemTime = stats.customersServed > 0 ? stats.cumulativeSystemTime / stats.customersServed : 0;
  const customerRejectedPercent = stats.totalArrivals > 0 ? (stats.customersRejected / stats.totalArrivals) * 100 : 0;
  const customerAbandonedPercent = stats.totalArrivals > 0 ? (stats.customersAbandoned / stats.totalArrivals) * 100 : 0;
  const avgCustomersInQueue = stats.ticks > 0 ? stats.cumulativeQueueLength / stats.ticks : 0;
  const avgCustomersInSystem = stats.ticks > 0 ? stats.cumulativeCustomersInSystem / stats.ticks : 0;
  
  const totalAvailableServerTime = numServers * currentTime;
  const serverUtilization = totalAvailableServerTime > 0 ? (stats.cumulativeServerBusyTime / totalAvailableServerTime) * 100 : 0;

  return (
    <div className="w-full">
      <div className="space-y-2 text-sm pr-1">
        <div className="flex justify-between"><span>Current Time:</span> <span>{currentTime.toFixed(1)} units</span></div>
        <div className="flex justify-between"><span>Total Arrivals:</span> <span>{stats.totalArrivals}</span></div>
        <div className="flex justify-between"><span>Customers Served:</span> <span>{stats.customersServed}</span></div>
        <div className={cn("flex justify-between", stats.customersRejected > 0 && "text-destructive font-semibold")}>
          <span>Customers Rejected:</span> <span>{stats.customersRejected} ({customerRejectedPercent.toFixed(1)}%)</span>
        </div>
        <div className={cn("flex justify-between", stats.customersAbandoned > 0 && "text-destructive font-semibold")}>
          <span>Customers Abandoned:</span> <span>{stats.customersAbandoned} ({customerAbandonedPercent.toFixed(1)}%)</span>
        </div>
        <div className="flex justify-between"><span>Current Queue Length:</span> <span>{queueLength}</span></div>
        <div className="flex justify-between"><span>Avg. Customers in Queue:</span> <span>{avgCustomersInQueue.toFixed(2)}</span></div>
        <div className="flex justify-between"><span>Avg. Customers in System:</span> <span>{avgCustomersInSystem.toFixed(2)}</span></div>
        <div className="flex justify-between"><span>Avg. Time in Queue:</span> <span>{avgQueueWaitTime.toFixed(2)} units</span></div>
        <div className="flex justify-between"><span>Avg. Time in System:</span> <span>{avgSystemTime.toFixed(2)} units</span></div>
        <div className="flex justify-between"><span>Server Utilization:</span> <span>{serverUtilization.toFixed(1)}%</span></div>
      </div>

      <Separator className="my-4" />
      
      <div className="text-sm">
        <h3 className="text-sm font-medium mb-2 text-center text-muted-foreground">Trends (Last 50 Time Units)</h3>
        <MiniTrendChart 
          data={stats.queueLengthHistory} 
          title="Queue Length" 
          color="hsl(var(--chart-1))" 
          yAxisDomain={[0, 'auto']}
        />
        <MiniTrendChart 
          data={stats.serverUtilizationHistory} 
          title="Server Utilization (%)" 
          color="hsl(var(--chart-3))"
          yAxisDomain={[0, 100]}
        />
      </div>

      <Separator className="my-4" />

      <SystemTimeDistributionChart 
        allSystemTimes={stats.allSystemTimes}
        title="Time in System Distribution (Histogram)"
        minSamplesRequired={minSamplesForDistributionCharts}
      />

      <p className="text-xs text-muted-foreground pt-4">
        Metrics are calculated based on the current simulation run. Resetting the simulation will clear these statistics.
      </p>
    </div>
  );
}
