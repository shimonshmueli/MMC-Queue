
'use client';

import type { ServerState } from '@/types/queue-sim';
import { cn } from '@/lib/utils';

interface CompactServerDisplayProps {
  servers: ServerState[];
  maxConfiguredServers: number; 
}

export function CompactServerDisplay({ servers, maxConfiguredServers }: CompactServerDisplayProps) {
  return (
    <div className="flex flex-col items-center my-4">
      <p className="text-sm text-center mb-2 text-muted-foreground">
        Servers ({servers.filter(s => s.isBusy).length} / {maxConfiguredServers} busy)
      </p>
      <div className="flex flex-col space-y-1.5">
        {Array.from({ length: maxConfiguredServers }).map((_, i) => {
          const server = servers[i];
          const isBusy = server ? server.isBusy : false;
          const customerId = server && server.currentCustomer ? server.currentCustomer.id : null;
          
          return (
            <div
              key={`server-indicator-${i}`}
              title={server ? (isBusy ? `Server ${server.id} - Busy with ${customerId}` : `Server ${server.id} - Idle`) : `Server ${i+1} (not initialized)`}
              className={cn(
                "w-5 h-5 rounded-full border-2 shadow-md",
                isBusy 
                  ? "bg-[hsl(var(--server-busy-background))] border-[hsl(var(--server-busy-border))]" 
                  : "bg-[hsl(var(--server-idle-background))] border-[hsl(var(--server-idle-border))]",
                !server && "bg-gray-200 border-gray-300 opacity-60" // Uninitialized server style
              )}
            />
          );
        })}
      </div>
    </div>
  );
}
