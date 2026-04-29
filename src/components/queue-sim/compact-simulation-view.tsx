
'use client';

import type { SimulationData, QueueVisualizationType } from '@/types/queue-sim';
import { CompactQueueDisplay } from './compact-queue-display';
import { CompactLinearDetailedQueueDisplay } from './compact-linear-detailed-queue-display';
import { CompactServerDisplay } from './compact-server-display';
import { Button } from '@/components/ui/button';
import { UserPlus, UserMinus } from 'lucide-react';

interface CompactSimulationViewProps {
  simulationData: SimulationData;
  maxConfiguredQueueSize: number;
  numConfiguredServers: number; 
  rejectionOccurredThisTick: boolean;
  onManualArrival: () => void;
  onManualDeparture: () => void;
  isRunning: boolean;
  isPaused: boolean;
  queueVisualization: QueueVisualizationType;
}

export function CompactSimulationView({ 
  simulationData, 
  maxConfiguredQueueSize, 
  numConfiguredServers,
  rejectionOccurredThisTick,
  onManualArrival,
  onManualDeparture,
  isRunning,
  isPaused,
  queueVisualization,
}: CompactSimulationViewProps) {
  const { queue, servers, stats } = simulationData;

  const canManuallyOperate = (!isRunning || isPaused);
  const canManuallyDepart = canManuallyOperate && servers.some(s => s.isBusy);

  const renderQueue = () => {
    switch (queueVisualization) {
      case 'linear-simple':
        return (
          <CompactQueueDisplay 
            queue={queue} 
            maxQueueSize={maxConfiguredQueueSize} 
            customersRejected={stats.customersRejected} 
            rejectionOccurredThisTick={rejectionOccurredThisTick}
          />
        );
      case 'queue-circular-buffer':
        return (
          <CompactLinearDetailedQueueDisplay
            queue={queue}
            bufferCapacity={maxConfiguredQueueSize}
            customersRejected={stats.customersRejected}
            rejectionOccurredThisTick={rejectionOccurredThisTick}
          />
        );
      default: 
        return (
            <CompactQueueDisplay 
                queue={queue} 
                maxQueueSize={maxConfiguredQueueSize} 
                customersRejected={stats.customersRejected} 
                rejectionOccurredThisTick={rejectionOccurredThisTick}
            />
        );
    }
  };

  return (
    <div className="w-full max-w-lg flex flex-col items-center p-2 space-y-6">
      <CompactServerDisplay 
        servers={servers} 
        maxConfiguredServers={numConfiguredServers}
      />
      {renderQueue()}
      <div className="flex space-x-2 mt-4">
        <Button 
          onClick={onManualArrival} 
          disabled={!canManuallyOperate}
          variant="outline"
          size="sm"
        >
          <UserPlus className="mr-2 h-4 w-4" /> Manual Arrival
        </Button>
        <Button 
          onClick={onManualDeparture} 
          disabled={!canManuallyDepart}
          variant="outline"
          size="sm"
        >
          <UserMinus className="mr-2 h-4 w-4" /> Manual Depart
        </Button>
      </div>
    </div>
  );
}
