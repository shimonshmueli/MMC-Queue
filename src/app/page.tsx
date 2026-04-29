
'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image'; // Corrected import for next/image component
import { ControlPanel } from '@/components/queue-sim/control-panel';
import { CompactSimulationView } from '@/components/queue-sim/compact-simulation-view';
import { QueueStats } from '@/components/queue-sim/queue-stats';
import { useQueueSimulation } from '@/hooks/use-queue-simulation';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlignJustify, ListOrdered } from 'lucide-react';
import type { QueueVisualizationType } from '@/types/queue-sim';

export default function QueueSimPage() {
  const {
    params,
    simulationData,
    updateParams,
    startSimulation,
    pauseSimulation,
    resetSimulation,
    manualCustomerArrival,
    manualServiceCompletion,
  } = useQueueSimulation();

  const [queueVisualization, setQueueVisualization] = useState<QueueVisualizationType>('linear-simple');

  const toggleQueueVisualization = () => {
    setQueueVisualization(prev => {
      if (prev === 'linear-simple') return 'queue-circular-buffer';
      return 'linear-simple'; 
    });
  };

  const canShowDetailedView = params.maxQueueSize > 0;

  useEffect(() => {
    if (!canShowDetailedView && queueVisualization === 'queue-circular-buffer') {
      setQueueVisualization('linear-simple');
    }
  }, [canShowDetailedView, queueVisualization]);


  const getToggleIconAndTitle = () => {
    if (!canShowDetailedView && queueVisualization === 'queue-circular-buffer') {
      return { icon: <AlignJustify className="h-5 w-5" />, title: 'Switch to Simple Linear View (Detailed view disabled)' };
    }

    switch (queueVisualization) {
      case 'linear-simple':
        return { icon: <ListOrdered className="h-5 w-5" />, title: canShowDetailedView ? 'Switch to Queue Circular Buffer View' : 'Queue Circular Buffer view requires Max Queue Size > 0' };
      case 'queue-circular-buffer':
        return { icon: <AlignJustify className="h-5 w-5" />, title: 'Switch to Simple Linear View' };
      default:
        return { icon: <AlignJustify className="h-5 w-5" />, title: 'Switch to Simple Linear View' };
    }
  };
  
  const { icon: toggleIcon, title: toggleTitle } = getToggleIconAndTitle();

  return (
    <div className="grid grid-cols-1 md:grid-cols-[1fr_1.5fr_1fr] h-screen max-h-screen overflow-hidden gap-4 p-4 bg-background text-foreground">
      {/* Column 1: Parameters */}
      <Card className="p-4 rounded-lg shadow-xl flex flex-col overflow-hidden bg-card text-card-foreground">
        <h2 className="text-xl font-semibold mb-4 text-center md:text-left">Parameters</h2>
        <div className="overflow-y-auto flex-grow">
          <ControlPanel
            params={params}
            simulationStats={simulationData.stats} 
            onParamsChange={updateParams}
            onStart={startSimulation}
            onPause={pauseSimulation}
            onReset={resetSimulation}
            isRunning={simulationData.isRunning}
            isPaused={simulationData.isPaused}
          />
        </div>
      </Card>

      {/* Column 2: Visualization */}
      <Card className="p-4 rounded-lg shadow-xl flex flex-col overflow-hidden items-center bg-card text-card-foreground">
        <div className="flex justify-between items-center w-full mb-4">
          <h2 className="text-xl font-semibold text-center md:text-left">M/M/c Queue Simulation</h2>
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleQueueVisualization}
            disabled={!canShowDetailedView && queueVisualization === 'linear-simple'} 
            title={toggleTitle}
          >
            {toggleIcon}
          </Button>
        </div>
        <div className="overflow-y-auto w-full flex-grow flex flex-col items-center justify-center">
          <CompactSimulationView 
            simulationData={simulationData} 
            maxConfiguredQueueSize={params.maxQueueSize}
            numConfiguredServers={params.numServers}
            rejectionOccurredThisTick={simulationData.rejectionOccurredThisTick}
            onManualArrival={manualCustomerArrival}
            onManualDeparture={manualServiceCompletion}
            isRunning={simulationData.isRunning}
            isPaused={simulationData.isPaused}
            queueVisualization={canShowDetailedView ? queueVisualization : 'linear-simple'}
          />
        </div>
        <div className="mt-auto pt-4 w-full max-w-md self-center">
          <Image
            src="/queue-illustration.png"
            alt="Illustration of people in a queue with service counters"
            data-ai-hint="people queue"
            width={600}
            height={200}
            className="rounded-md object-cover w-full h-auto"
            priority={false} 
          />
        </div>
      </Card>

      {/* Column 3: Metrics */}
      <Card className="p-4 rounded-lg shadow-xl flex flex-col overflow-hidden bg-card text-card-foreground">
        <h2 className="text-xl font-semibold mb-4 text-center md:text-left">Metrics</h2>
        <div className="overflow-y-auto flex-grow">
          <QueueStats 
            stats={simulationData.stats} 
            currentTime={simulationData.currentTime} 
            queueLength={simulationData.queue.length}
            numServers={params.numServers} 
            minSamplesForDistributionCharts={params.minSamplesForDistributionCharts}
          />
        </div>
      </Card>
    </div>
  );
}
    
