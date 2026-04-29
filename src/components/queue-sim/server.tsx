'use client';

import type { ServerState as ServerStateType } from '@/types/queue-sim';
import { Server as ServerIcon } from 'lucide-react';
import { Customer } from './customer';
import { cn } from '@/lib/utils';

interface ServerProps {
  server: ServerStateType;
}

export function Server({ server }: ServerProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center p-3 m-2 rounded-lg shadow-lg border transition-all duration-300 ease-in-out",
        server.isBusy ? "bg-primary/10 border-primary" : "bg-secondary/50 border-secondary-foreground/30",
        "min-w-[100px] min-h-[120px]"
      )}
    >
      <ServerIcon className={cn("h-8 w-8 mb-2", server.isBusy ? "text-primary" : "text-secondary-foreground/80")} />
      <span className={cn("text-sm font-medium mb-2", server.isBusy ? "text-primary" : "text-secondary-foreground/80")}>
        {server.id}
      </span>
      <div className="h-16 w-16 flex items-center justify-center">
        {server.isBusy && server.currentCustomer ? (
          <Customer customer={server.currentCustomer} isBeingServed />
        ) : (
          <span className="text-xs text-muted-foreground">Idle</span>
        )}
      </div>
    </div>
  );
}
