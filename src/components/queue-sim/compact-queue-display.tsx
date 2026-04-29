
'use client';

import type { Customer } from '@/types/queue-sim';
import { cn } from '@/lib/utils';

interface CompactQueueDisplayProps {
  queue: Customer[];
  maxQueueSize: number;
  customersRejected: number;
  rejectionOccurredThisTick: boolean;
}

const VISUAL_QUEUE_SLOTS_MAX = 25; // Max number of slots to display visually if queue is large or infinite
const SLOT_DIAMETER = 'h-3 w-3'; // Size of the customer circle

export function CompactQueueDisplay({ queue, maxQueueSize, customersRejected, rejectionOccurredThisTick }: CompactQueueDisplayProps) {
  const effectiveMaxQueueSizeLabel = maxQueueSize === 0 ? '∞' : maxQueueSize;
  // Filter for customers that should occupy a visual slot (waiting or in animation phase)
  const waitingCustomers = queue.filter(c => c.visualState === 'waiting' || c.visualState === 'abandoning');

  let slotsToRenderCount;
  if (maxQueueSize === 0) { // Infinite queue
    slotsToRenderCount = VISUAL_QUEUE_SLOTS_MAX;
  } else { // Finite queue
    slotsToRenderCount = Math.min(maxQueueSize, VISUAL_QUEUE_SLOTS_MAX);
  }
  
  const numVisuallyOccupied = Math.min(waitingCustomers.length, slotsToRenderCount);

  return (
    <div className="w-full flex flex-col items-center my-4">
      <div className="flex items-end w-full">
        <div className="flex-grow">
          <p className="text-sm text-center mb-1 text-muted-foreground">
            Queue ({queue.filter(c => c.visualState === 'waiting').length} / {effectiveMaxQueueSizeLabel})
          </p>
          <div
            className={cn(
              "flex items-center justify-end h-8 w-full border rounded shadow-inner p-1 space-x-1",
              "bg-primary/10 dark:bg-primary/20 border-primary/30" 
            )}
            role="progressbar"
            aria-valuenow={queue.filter(c => c.visualState === 'waiting').length}
            aria-valuemin={0}
            aria-valuemax={maxQueueSize > 0 ? maxQueueSize : undefined} 
            title={`Current queue length: ${queue.filter(c => c.visualState === 'waiting').length}`}
          >
            {rejectionOccurredThisTick && (
              <div
                className={cn(
                  SLOT_DIAMETER,
                  "rounded-full border bg-destructive border-destructive-foreground animate-pulse"
                )}
                title={`Customer Rejected (Queue Full). Total rejections: ${customersRejected}`}
              />
            )}
            {Array.from({ length: slotsToRenderCount }).map((_, i) => {
              // Determine if this visual slot (from left, i=0 to slotsToRenderCount-1) should be shown as occupied
              // Occupied slots are the rightmost 'numVisuallyOccupied' slots
              const displayAsOccupied = i >= slotsToRenderCount - numVisuallyOccupied;
              
              let customer: Customer | undefined = undefined;
              let customerTitle = 'Empty slot';

              if (displayAsOccupied) {
                // Map visual slot index to waitingCustomers array index
                // Visual rightmost occupied slot (i = slotsToRenderCount - 1) should be waitingCustomers[0] (Head)
                // Visual leftmost occupied slot (i = slotsToRenderCount - numVisuallyOccupied) should be waitingCustomers[numVisuallyOccupied - 1] (Tail)
                const occupiedSlotVisualIndex = i - (slotsToRenderCount - numVisuallyOccupied); // 0 for leftmost occupied, numVisuallyOccupied-1 for rightmost
                const customerIndexInWaitingArray = (numVisuallyOccupied - 1) - occupiedSlotVisualIndex;


                if (customerIndexInWaitingArray >= 0 && customerIndexInWaitingArray < waitingCustomers.length) {
                  customer = waitingCustomers[customerIndexInWaitingArray];
                  customerTitle = `Customer ${customer.id}`;
                }
              }

              return (
                <div
                  key={`slot-${i}`}
                  className={cn(
                    SLOT_DIAMETER,
                    "rounded-full border",
                    displayAsOccupied && customer ? 'bg-foreground border-neutral-600 dark:border-neutral-400' : 'bg-muted/60 border-muted-foreground/50',
                    displayAsOccupied && customer && customer.visualState === 'abandoning' && 'customer-abandoning'
                  )}
                  title={customerTitle + (customer?.visualState === 'abandoning' ? ' (Abandoning)' : '')}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
