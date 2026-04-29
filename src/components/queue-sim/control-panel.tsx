
'use client';

import type { SimulationParams, SimulationStats } from '@/types/queue-sim';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Play, Pause, RotateCcw, Settings2 } from 'lucide-react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Separator } from '../ui/separator';
import { ArrivalDistributionChart } from './arrival-distribution-chart';

interface ControlPanelProps {
  params: SimulationParams;
  simulationStats: SimulationStats;
  onParamsChange: (newParams: Partial<SimulationParams>) => void;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
  isRunning: boolean;
  isPaused: boolean;
}

export function ControlPanel({
  params,
  simulationStats,
  onParamsChange,
  onStart,
  onPause,
  onReset,
  isRunning,
  isPaused,
}: ControlPanelProps) {

  const handleSliderChange = (key: keyof SimulationParams, value: number[]) => {
    onParamsChange({ [key]: value[0] });
  };

  const handlePercentageSliderChange = (key: keyof SimulationParams, value: number[]) => {
    onParamsChange({ [key]: value[0] / 100 });
  };


  return (
    <div className="h-full flex flex-col">
      <div className="flex-grow space-y-6 pr-1">
        <div>
          <Label htmlFor="arrivalRate" className="text-sm">Arrival Rate (cust/unit time): {params.arrivalRate.toFixed(1)}</Label>
          <Slider
            id="arrivalRate"
            min={0.1} max={5} step={0.1}
            value={[params.arrivalRate]}
            onValueChange={(val) => handleSliderChange('arrivalRate', val)}
            className="my-2"
            disabled={isRunning && !isPaused}
          />
        </div>
        <div>
          <Label className="text-sm">Interarrival Time Distribution</Label>
          <RadioGroup
            value={params.interarrivalTimeDistribution}
            onValueChange={(value: 'exponential' | 'constant') => onParamsChange({ interarrivalTimeDistribution: value })}
            className="my-2 flex space-x-4" // Increased space-x for better visual separation
            disabled={isRunning && !isPaused}
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="exponential" id="exp-arrival" />
              <Label htmlFor="exp-arrival" className="text-sm font-normal">Exponential</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="constant" id="const-arrival" />
              <Label htmlFor="const-arrival" className="text-sm font-normal">Constant</Label>
            </div>
          </RadioGroup>
        </div>
        <div>
          <Label htmlFor="serviceRate" className="text-sm">Service Rate (cust/unit time): {params.serviceRate.toFixed(1)}</Label>
          <Slider
            id="serviceRate"
            min={0.1} max={5} step={0.1}
            value={[params.serviceRate]}
            onValueChange={(val) => handleSliderChange('serviceRate', val)}
            className="my-2"
            disabled={isRunning && !isPaused}
          />
        </div>
        <div>
          <Label htmlFor="numServers" className="text-sm">Number of Servers: {params.numServers}</Label>
          <Slider
            id="numServers"
            min={1} max={10} step={1}
            value={[params.numServers]}
            onValueChange={(val) => handleSliderChange('numServers', val)}
            className="my-2"
            disabled={isRunning && !isPaused}
          />
        </div>
        <div>
          <Label htmlFor="maxQueueSize" className="text-sm">Max Queue Size: {params.maxQueueSize === 0 ? '0 (no queue)' : params.maxQueueSize}</Label>
          <Slider
            id="maxQueueSize"
            min={0} max={25} step={1}
            value={[params.maxQueueSize]}
            onValueChange={(val) => handleSliderChange('maxQueueSize', val)}
            className="my-2"
            disabled={isRunning && !isPaused}
          />
        </div>

        <div className="flex space-x-2 pt-4">
          <Button onClick={onStart} disabled={isRunning && !isPaused} variant="default" className="flex-1 text-sm">
            <Play className="mr-2 h-4 w-4" /> {isPaused ? 'Resume' : 'Start'}
          </Button>
          <Button onClick={onPause} disabled={!isRunning || isPaused} variant="outline" className="flex-1 text-sm">
            <Pause className="mr-2 h-4 w-4" /> Pause
          </Button>
          <Button onClick={onReset} variant="destructive" className="flex-1 text-sm">
            <RotateCcw className="mr-2 h-4 w-4" /> Reset
          </Button>
        </div>

        <Separator className="my-6" />

        <Accordion type="single" collapsible className="w-full" defaultValue="advanced-settings">
          <AccordionItem value="advanced-settings">
            <AccordionTrigger className="text-base font-medium hover:no-underline py-3">
                <div className="flex items-center">
                    <Settings2 className="mr-2 h-5 w-5" />
                    Advanced Settings
                </div>
            </AccordionTrigger>
            <AccordionContent className="pt-4 space-y-6">
              <div>
                <Label htmlFor="toleratedWaitTime" className="text-sm">Tolerated Wait Time (units): {params.toleratedWaitTime === 0 ? 'Infinite' : params.toleratedWaitTime}</Label>
                <Slider
                  id="toleratedWaitTime"
                  min={0} max={50} step={1}
                  value={[params.toleratedWaitTime]}
                  onValueChange={(val) => handleSliderChange('toleratedWaitTime', val)}
                  className="my-2"
                  disabled={isRunning && !isPaused}
                />
              </div>
              <div>
                <Label htmlFor="preferredCustomerRatio" className="text-sm">Preferred Customer Ratio: {(params.preferredCustomerRatio * 100).toFixed(0)}%</Label>
                <Slider
                  id="preferredCustomerRatio"
                  min={0} max={100} step={1}
                  value={[params.preferredCustomerRatio * 100]}
                  onValueChange={(val) => handlePercentageSliderChange('preferredCustomerRatio', val)}
                  className="my-2"
                  disabled={isRunning && !isPaused}
                />
              </div>

              <ArrivalDistributionChart
                rawCounts={simulationStats.rawArrivalCountsPerInterval}
                meanArrivalRate={params.arrivalRate}
                title="Arrivals per Unit Time Distribution"
                minSamplesRequired={params.minSamplesForDistributionCharts}
              />
              <Separator className="my-4" />
              <div>
                <Label htmlFor="simulationSpeed" className="text-sm">Simulation Speed: {params.simulationSpeed.toFixed(1)}x</Label>
                <Slider
                  id="simulationSpeed"
                  min={0.1} max={5} step={0.1}
                  value={[params.simulationSpeed]}
                  onValueChange={(val) => handleSliderChange('simulationSpeed', val)}
                  className="my-2"
                />
              </div>
              <div>
                <Label htmlFor="minSamplesForDistributionCharts" className="text-sm">Min Samples for Charts: {params.minSamplesForDistributionCharts}</Label>
                <Slider
                  id="minSamplesForDistributionCharts"
                  min={10} max={200} step={10}
                  value={[params.minSamplesForDistributionCharts]}
                  onValueChange={(val) => handleSliderChange('minSamplesForDistributionCharts', val)}
                  className="my-2"
                  disabled={isRunning && !isPaused}
                />
              </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
    </div>
  );
}
