
'use client';

import type { SimulationData } from '@/types/queue-sim';
import { Customer } from './customer';
import { Server } from './server';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

interface SimulationViewProps {
  simulationData: SimulationData;
  maxConfiguredQueueSize: number;
}

export function SimulationView({ simulationData, maxConfiguredQueueSize }: SimulationViewProps) {
  const { queue, servers, stats } = simulationData;

  const isQueueFull = maxConfiguredQueueSize > 0 && queue.length >= maxConfiguredQueueSize;

  return (
    <div className="h-full flex flex-col bg-card p-6 rounded-lg shadow-xl">
      <h2 className="text-2xl font-semibold mb-6 text-primary">Simulation Area</h2>

      {/* Servers Area */}
      <div className="mb-8">
        <h3 className="text-xl font-medium mb-3 text-foreground/90">Servers</h3>
        {servers.length === 0 && <p className="text-muted-foreground">No servers configured.</p>}
        <ScrollArea className="w-full whitespace-nowrap rounded-md">
          <div className="flex pb-4 space-x-4">
            {servers.map((server) => (
              <Server key={server.id} server={server} />
            ))}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>

      <Separator className="my-4 bg-border/50" />

      {/* Queue Area */}
      <div>
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-xl font-medium text-foreground/90">Customer Queue</h3>
          <p className={cn("text-sm", isQueueFull && stats.customersRejected > 0 ? "text-destructive font-semibold" : "text-muted-foreground")}>
            Queue: {queue.length} / {maxConfiguredQueueSize > 0 ? maxConfiguredQueueSize : '0 (no queueing)'}
          </p>
        </div>
        {queue.length === 0 && servers.every(s => !s.isBusy) && (
          <p className="text-muted-foreground">Queue is empty and all servers are idle.</p>
        )}
         {queue.length === 0 && !servers.every(s => !s.isBusy) && (
          <p className="text-muted-foreground">Queue is empty. Customers are being served.</p>
        )}
        <ScrollArea 
          className={cn(
            "w-full whitespace-nowrap rounded-md p-2 min-h-[120px]",
            "border border-dashed border-secondary-foreground/30", // Base styles
            isQueueFull && stats.customersRejected > 0 && "border-solid border-destructive border-2" // Override when full and rejections are happening
          )}
        >
          <div className="flex pb-4 space-x-2">
            {queue.map((customer) => (
              <Customer key={customer.id} customer={customer} />
            ))}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
        {stats.customersRejected > 0 && (
          <p className="text-sm text-destructive mt-2 font-medium">
            {stats.customersRejected} customer(s) rejected due to full queue.
          </p>
        )}
      </div>
    </div>
  );
}
