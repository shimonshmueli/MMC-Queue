
'use client';

import type { Customer as CustomerType } from '@/types/queue-sim';
import { User } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CustomerProps {
  customer: CustomerType;
  isBeingServed?: boolean;
}

export function Customer({ customer, isBeingServed = false }: CustomerProps) {
  return (
    <div
      title={`Customer ${customer.id}\nArrived: ${customer.arrivalTime.toFixed(1)} units`}
      className={cn(
        "flex flex-col items-center p-2 m-1 rounded-lg shadow-md transition-all duration-300 ease-in-out",
        isBeingServed ? "bg-accent/20 border-accent" : "bg-secondary border-secondary-foreground/50",
        "w-16 h-16 justify-center border"
      )}
    >
      <User className={cn("h-6 w-6", isBeingServed ? "text-accent-foreground" : "text-secondary-foreground")} />
      <span className={cn("text-xs mt-1 truncate", isBeingServed ? "text-accent-foreground" : "text-secondary-foreground")}>
        {customer.id}
      </span>
    </div>
  );
}
