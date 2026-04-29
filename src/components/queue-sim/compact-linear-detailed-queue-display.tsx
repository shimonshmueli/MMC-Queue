
'use client';

import type { Customer } from '@/types/queue-sim';
import { cn } from '@/lib/utils';
import { useState, useEffect, useRef } from 'react';

const SLOT_DIAMETER = 12; // px, for the customer circle (like h-3 w-3)
const SLOT_UNIT_WIDTH = SLOT_DIAMETER + 8; // px, effective width for each slot unit (circle + some spacing for distribution)
const SLOT_FRAME_HEIGHT = 32; // px, target height for the frame (like h-8)
const POINTER_AREA_HEIGHT_EXTERNAL = 24; // px, for H/T pointers below slots

// Upward pointing triangle SVG component
const UpTriangle = ({ className, fill }: { className?: string; fill?: string }) => (
  <svg width="10" height="8" viewBox="0 0 12 10" className={className} fill={fill || "currentColor"}>
    <polygon points="6,0 12,10 0,10" />
  </svg>
);

interface CompactLinearDetailedQueueDisplayProps {
  queue: Customer[];
  bufferCapacity: number;
  customersRejected: number;
  rejectionOccurredThisTick: boolean;
}


export function CompactLinearDetailedQueueDisplay({
  queue,
  bufferCapacity,
  customersRejected,
  rejectionOccurredThisTick,
}: CompactLinearDetailedQueueDisplayProps) {
  const [displayHeadSlot, setDisplayHeadSlot] = useState(0);
  const prevQueueRef = useRef<Customer[]>([]);
  const prevBufferCapacityRef = useRef<number>(bufferCapacity);

  useEffect(() => {
    if (bufferCapacity <= 0) return;

    if (bufferCapacity !== prevBufferCapacityRef.current) {
      setDisplayHeadSlot(0);
      prevBufferCapacityRef.current = bufferCapacity;
      prevQueueRef.current = [];
      return;
    }

    const prevFullQ = prevQueueRef.current;
    const currWaitingQ = queue.filter(c => c.visualState === 'waiting');
    const prevWaitingQ = prevFullQ.filter(c => c.visualState === 'waiting');


    if (prevWaitingQ.length > currWaitingQ.length) {
        let itemsRemovedFromFront = 0;
        if (currWaitingQ.length === 0) {
            itemsRemovedFromFront = prevWaitingQ.length;
        } else {
            const firstCurrWaitingId = currWaitingQ[0].id;
            const originalIdxInPrev = prevWaitingQ.findIndex(c => c.id === firstCurrWaitingId);
            if (originalIdxInPrev !== -1) {
                itemsRemovedFromFront = originalIdxInPrev;
            } else {
                let goneCount = 0;
                for (const oldCust of prevWaitingQ) {
                    if (!currWaitingQ.find(c => c.id === oldCust.id)) {
                        goneCount++;
                    } else {
                        break;
                    }
                }
                itemsRemovedFromFront = goneCount;
            }
        }

        if (itemsRemovedFromFront > 0) {
          setDisplayHeadSlot(prev => (prev + itemsRemovedFromFront) % bufferCapacity);
        }
    }
    prevQueueRef.current = [...queue];
  }, [queue, bufferCapacity]);


  if (bufferCapacity <= 0) {
    return (
      <div className="w-full flex flex-col items-center my-4 p-2 border border-dashed rounded text-muted-foreground">
        Queue Circular Buffer view not applicable: Max Queue Size must be greater than 0.
        <CompactQueueDisplayInfo
          viewName="Queue Circular Buffer"
          queueLength={queue.filter(c => c.visualState === 'waiting').length}
          maxQueueSize={bufferCapacity}
          rejectionOccurredThisTick={rejectionOccurredThisTick} // Pass down for context if needed by info
          customersRejected={customersRejected}
        />
      </div>
    );
  }

  const physicalSlots: Array<{ physicalIndex: number; customer: Customer | null }> =
    Array.from({ length: bufferCapacity }).map((_, i) => ({ physicalIndex: i, customer: null }));

  const waitingCustomers = queue.filter(c => c.visualState === 'waiting');
  for (let i = 0; i < waitingCustomers.length; i++) {
    const customer = waitingCustomers[i];
    const physicalSlotIndex = (displayHeadSlot + i) % bufferCapacity;
    physicalSlots[physicalSlotIndex].customer = customer;
  }

  queue.forEach(qCustomer => {
    if (qCustomer.visualState === 'abandoning') {
      const prevCustomerInstance = prevQueueRef.current.find(pc => pc.id === qCustomer.id);

      if (prevCustomerInstance) {
        let prevCustomerLogicalSlotIndex = -1;
        let logicalSlotCounter = 0;
        // Determine the logical slot index in the previous queue state,
        // considering only customers that would occupy a visual slot.
        for (let i = 0; i < prevQueueRef.current.length; i++) {
          const prevCust = prevQueueRef.current[i];
          if (prevCust.visualState === 'waiting' || prevCust.visualState === 'abandoning') {
            if (prevCust.id === qCustomer.id) {
              prevCustomerLogicalSlotIndex = logicalSlotCounter;
              break;
            }
            logicalSlotCounter++;
          }
        }
        
        if (prevCustomerLogicalSlotIndex !== -1) {
            let effectivePrevDisplayHeadSlot = displayHeadSlot;
            const currentWaitingQFromQueueProp = queue.filter(c => c.visualState === 'waiting');
            const prevWaitingQFromPrevRef = prevQueueRef.current.filter(c => c.visualState === 'waiting');

            if (prevWaitingQFromPrevRef.length > currentWaitingQFromQueueProp.length) {
                let itemsDequeuedFromWaiting = 0;
                if (currentWaitingQFromQueueProp.length === 0 && prevWaitingQFromPrevRef.length > 0) {
                    itemsDequeuedFromWaiting = prevWaitingQFromPrevRef.length;
                } else if (currentWaitingQFromQueueProp.length > 0) {
                    const firstCurrWaitingId = currentWaitingQFromQueueProp[0].id;
                    const idxInPrev = prevWaitingQFromPrevRef.findIndex(c => c.id === firstCurrWaitingId);
                    if (idxInPrev > 0) {
                        itemsDequeuedFromWaiting = idxInPrev;
                    } else if (idxInPrev === -1) {
                        let gone = 0;
                        for(const oldC of prevWaitingQFromPrevRef) {
                            if (!currentWaitingQFromQueueProp.find(newC => newC.id === oldC.id)) gone++;
                            else break;
                        }
                        itemsDequeuedFromWaiting = gone;
                    }
                }
                effectivePrevDisplayHeadSlot = (displayHeadSlot - itemsDequeuedFromWaiting + bufferCapacity) % bufferCapacity;
            }

            const physicalSlotIndexForAnimation = (effectivePrevDisplayHeadSlot + prevCustomerLogicalSlotIndex) % bufferCapacity;
            
            // Ensure abandoning customer is placed, even if a waiting customer is there
             if (physicalSlots[physicalSlotIndexForAnimation]) {
                // If the slot is empty or we want to prioritize showing the abandoning customer:
                if (!physicalSlots[physicalSlotIndexForAnimation].customer || physicalSlots[physicalSlotIndexForAnimation].customer?.id !== qCustomer.id) {
                    // If the slot is taken by another *waiting* customer, the abandoning customer might animate "behind" it.
                    // For this view, we'll place it if the slot is null OR if the existing customer in that slot isn't the one abandoning.
                    // This ensures the abandoning customer gets rendered if it's not already there.
                    const currentSlotContent = physicalSlots[physicalSlotIndexForAnimation].customer;
                    if (!currentSlotContent || currentSlotContent.id !== qCustomer.id) {
                         // Only assign if it's not already the same customer (e.g., if it was a waiting customer that just started abandoning this tick)
                         physicalSlots[physicalSlotIndexForAnimation].customer = qCustomer;
                    } else if (currentSlotContent && currentSlotContent.id === qCustomer.id) {
                         // if it is the same customer, make sure its state is up to date
                         physicalSlots[physicalSlotIndexForAnimation].customer = qCustomer;
                    }
                } else {
                    physicalSlots[physicalSlotIndexForAnimation].customer = qCustomer; // Ensure its state is up-to-date
                }
            } else {
               console.warn("Attempted to place abandoning customer in non-existent slot during animation setup.")
            }
        }
      }
    }
  });


  const currentWaitingCount = waitingCustomers.length;
  const isEmpty = currentWaitingCount === 0;
  const isFull = bufferCapacity > 0 && currentWaitingCount >= bufferCapacity;

  const tPointerPhysicalSlot = isEmpty ? -1 : displayHeadSlot; // Dequeue pointer: points to the first customer
  const hPointerPhysicalSlot = isEmpty ? displayHeadSlot : (displayHeadSlot + currentWaitingCount) % bufferCapacity; // Enqueue pointer: points to the next empty slot


  return (
    <div className="w-full flex flex-col items-center my-4">
      <CompactQueueDisplayInfo
        viewName="Queue Circular Buffer"
        queueLength={currentWaitingCount}
        maxQueueSize={bufferCapacity}
        rejectionOccurredThisTick={rejectionOccurredThisTick} // Keep for potential internal use by Info
        customersRejected={customersRejected}
      />

      <div
        className={cn(
          "relative w-full bg-primary/10 dark:bg-primary/20 rounded-md shadow-inner overflow-x-auto flex items-center",
          "border border-primary/30" // Removed conditional destructive border
        )}
        style={{
          height: `${SLOT_FRAME_HEIGHT}px`,
          paddingLeft: '4px',
          paddingRight: '4px',
        }}
      >
        <div
          className="flex items-center w-full"
          style={{
            justifyContent: bufferCapacity > 1 ? 'space-between' : 'center',
          }}
        >
          {physicalSlots.map((slot) => (
            <div
              key={`linear-slot-visual-${slot.physicalIndex}`}
              className="flex items-center justify-center"
              style={{
                width: `${SLOT_UNIT_WIDTH}px`,
                height: `${SLOT_DIAMETER}px`,
              }}
              title={slot.customer ? `Customer ${slot.customer.id} in slot ${slot.physicalIndex}${slot.customer.visualState === 'abandoning' ? ' (Abandoning)' : ''}` : `Empty slot ${slot.physicalIndex}`}
            >
              <div
                className={cn(
                  "rounded-full border",
                  !slot.customer
                    ? 'bg-background border-muted-foreground/60' // Empty slot
                    : rejectionOccurredThisTick && isFull && slot.physicalIndex === hPointerPhysicalSlot 
                      ? 'bg-destructive border-destructive-foreground' // Rejected customer at H pos
                      : slot.customer.visualState === 'abandoning'
                        ? 'bg-foreground border-neutral-700 dark:border-neutral-300 customer-abandoning' // Abandoning customer
                        : 'bg-foreground border-neutral-700 dark:border-neutral-300', // Regular waiting customer
                  // Ensure abandoning animation class is added if customer is abandoning, even if it's the "red" one
                  (slot.customer?.visualState === 'abandoning') && 'customer-abandoning'
                )}
                style={{
                    width: `${SLOT_DIAMETER}px`,
                    height: `${SLOT_DIAMETER}px`,
                }}
              />
            </div>
          ))}
        </div>
      </div>

      {bufferCapacity > 0 && (
        <div
            className="flex items-start w-full mt-1"
            style={{
            justifyContent: bufferCapacity > 1 ? 'space-between' : 'center',
            height: `${POINTER_AREA_HEIGHT_EXTERNAL}px`,
            }}
        >
            {physicalSlots.map((_, physicalIndex) => (
            <div
                key={`pointer-unit-${physicalIndex}`}
                className="flex flex-col items-center justify-start pt-0.5"
                style={{
                    width: `${SLOT_UNIT_WIDTH}px`,
                    height: '100%',
                }}
            >
                {isEmpty && physicalIndex === hPointerPhysicalSlot && ( 
                    <div title={`H/T: Enqueue/Dequeue at slot ${hPointerPhysicalSlot}`} className="text-center">
                        <span className="text-xs font-bold text-muted-foreground">H/T</span>
                    </div>
                )}

                {isFull && physicalIndex === tPointerPhysicalSlot && ( // When full, T is displayHeadSlot, H also effectively displayHeadSlot
                    <div
                        className="flex flex-col items-center"
                        title={`H (Enqueue) & T (Dequeue) at slot ${tPointerPhysicalSlot}. Buffer Full.`}
                    >
                        <div className="relative" style={{width: '12px', height: '10px'}}>
                            {/* H pointer (accent color) is behind T (primary) when full and overlapping */}
                            <UpTriangle className="absolute top-0 left-0 fill-accent" /> 
                            <UpTriangle className="absolute top-0 left-0 fill-primary" style={{transform: 'translateX(1px) translateY(-1px)'}}/>
                        </div>
                        <div className="flex">
                             {/* H text (accent color) */}
                            <span className="text-xs font-bold text-accent mr-0.5">H</span>
                            <span className="text-xs font-bold text-primary ml-0.5">T</span>
                        </div>
                    </div>
                )}

                {!isEmpty && !isFull && (
                <>
                    {physicalIndex === hPointerPhysicalSlot && (
                    <div
                        className="flex flex-col items-center"
                        title={`H: Next enqueue at slot ${hPointerPhysicalSlot}`}
                    >
                        <UpTriangle className="fill-accent" /> 
                        <span className="text-xs font-bold text-accent">H</span>
                    </div>
                    )}
                    {physicalIndex === tPointerPhysicalSlot && (
                    <div
                        className="flex flex-col items-center"
                        title={`T: Next dequeue from slot ${tPointerPhysicalSlot}`}
                    >
                        <UpTriangle className="fill-primary" />
                        <span className="text-xs font-bold text-primary">T</span>
                    </div>
                    )}
                </>
                )}
            </div>
            ))}
        </div>
      )}
    </div>
  );
}

interface CompactQueueDisplayInfoProps {
  viewName: string;
  queueLength: number;
  maxQueueSize: number;
  rejectionOccurredThisTick: boolean; // Kept for potential future use if needed
  customersRejected: number; // Kept for potential future use if needed
}

function CompactQueueDisplayInfo({
  viewName,
  queueLength,
  maxQueueSize,
  // rejectionOccurredThisTick, // No longer directly used for "(Full!)" text here
  // customersRejected, // No longer directly used for "(Full!)" text here
}: CompactQueueDisplayInfoProps) {
  const effectiveMaxQueueSizeLabel = maxQueueSize === 0 ? '∞' : maxQueueSize;
  // const isActuallyFull = maxQueueSize > 0 && queueLength >= maxQueueSize; // No longer used for "(Full!)" text
  return (
    <p className="text-sm text-center mb-1 text-muted-foreground">
      {viewName} ({queueLength} / {effectiveMaxQueueSizeLabel})
      {/* Removed (Full!) text indicator from here */}
    </p>
  );
}
