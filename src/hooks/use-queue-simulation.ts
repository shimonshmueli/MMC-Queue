
'use client';

import type { SimulationParams, SimulationData, Customer, ServerState, SimulationStats } from '@/types/queue-sim';
import { useState, useEffect, useCallback, useRef } from 'react';

const SIMULATION_TICK_INTERVAL_MS = 100;
const SIMULATION_TIME_PER_TICK = 0.1;
const ANIMATION_TICKS_FOR_ABANDONMENT = 5;
const MAX_HISTORY_TICKS = 500;
const OBSERVATION_INTERVAL_DURATION = 1.0; // For arrival distribution chart
const MAX_RAW_ARRIVAL_COUNTS = 500; // Max entries for arrival distribution history
const MAX_ALL_SYSTEM_TIMES_ENTRIES = 1000; // Max entries for system time distribution

let customerIdCounter = 0;

const initialParams: SimulationParams = {
  arrivalRate: 1,
  interarrivalTimeDistribution: 'exponential',
  serviceRate: 0.5,
  numServers: 1,
  maxQueueSize: 10,
  simulationSpeed: 1,
  toleratedWaitTime: 0,
  preferredCustomerRatio: 0,
  minSamplesForDistributionCharts: 50,
};

const initialStats: SimulationStats = {
  totalArrivals: 0,
  customersServed: 0,
  customersRejected: 0,
  customersAbandoned: 0,
  cumulativeQueueLength: 0,
  cumulativeSystemTime: 0,
  cumulativeQueueWaitTime: 0,
  cumulativeServerBusyTime: 0,
  cumulativeCustomersInSystem: 0,
  ticks: 0,
  queueLengthHistory: [],
  serverUtilizationHistory: [],
  rawArrivalCountsPerInterval: [],
  allSystemTimes: [],
};

export function useQueueSimulation() {
  const [params, setParams] = useState<SimulationParams>(initialParams);
  const [simulationData, setSimulationData] = useState<SimulationData>({
    currentTime: 0,
    queue: [],
    servers: Array.from({ length: initialParams.numServers }, (_, i) => ({
      id: `server-${i + 1}`,
      isBusy: false,
      currentCustomer: null,
      serviceCompletionTime: null,
    })),
    stats: { ...initialStats },
    isRunning: false,
    isPaused: false,
    rejectionOccurredThisTick: false,
  });

  const nextCustomerArrivalTimeRef = useRef<number>(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const currentObservationIntervalStartTimeRef = useRef<number>(0);
  const arrivalsInCurrentIntervalRef = useRef<number>(0);


  const generateInterArrivalTime = useCallback(() => {
    if (params.arrivalRate <= 0) return Infinity;
    if (params.interarrivalTimeDistribution === 'constant') {
      return Math.max(0.01, 1 / params.arrivalRate);
    }
    // Exponential distribution
    let baseInterval = -Math.log(1.0 - Math.random()) / params.arrivalRate;
    return Math.max(0.01, baseInterval);
  }, [params.arrivalRate, params.interarrivalTimeDistribution]);

  const generateServiceTime = useCallback(() => {
    if (params.serviceRate <= 0) return Infinity;
    let baseServiceTime = -Math.log(1.0 - Math.random()) / params.serviceRate;
    return Math.max(0.01, baseServiceTime);
  }, [params.serviceRate]);

  const resetSimulationState = useCallback((currentParams: SimulationParams) => {
    customerIdCounter = 0;
    // Correctly use the provided currentParams to generate the first interarrival time
    let firstInterarrivalTime;
    if (currentParams.arrivalRate <= 0) {
        firstInterarrivalTime = Infinity;
    } else if (currentParams.interarrivalTimeDistribution === 'constant') {
        firstInterarrivalTime = Math.max(0.01, 1 / currentParams.arrivalRate);
    } else { // exponential
        firstInterarrivalTime = Math.max(0.01, -Math.log(1.0 - Math.random()) / currentParams.arrivalRate);
    }
    nextCustomerArrivalTimeRef.current = firstInterarrivalTime;

    currentObservationIntervalStartTimeRef.current = 0;
    arrivalsInCurrentIntervalRef.current = 0;
    setSimulationData({
      currentTime: 0,
      queue: [],
      servers: Array.from({ length: currentParams.numServers }, (_, i) => ({
        id: `server-${i + 1}`,
        isBusy: false,
        currentCustomer: null,
        serviceCompletionTime: null,
      })),
      stats: {
        ...initialStats,
        queueLengthHistory: [],
        serverUtilizationHistory: [],
        rawArrivalCountsPerInterval: [],
        allSystemTimes: [],
      },
      isRunning: false,
      isPaused: false,
      rejectionOccurredThisTick: false,
    });
  }, []); // Removed generateInterArrivalTime from deps, as it's now inlined or uses currentParams

  const createNewCustomer = (arrivalTime: number): Customer => {
    const newIdCounter = ++customerIdCounter;
    const actualAbandonTime = params.toleratedWaitTime > 0
      ? arrivalTime + params.toleratedWaitTime
      : null;
    return {
      id: `cust-${newIdCounter}`,
      arrivalTime: arrivalTime,
      serviceTime: generateServiceTime(),
      actualAbandonTime,
      visualState: 'waiting',
      abandonmentCountdown: null,
    };
  };

  const simulationStep = useCallback(() => {
    setSimulationData(prevData => {
      const newData: SimulationData = JSON.parse(JSON.stringify(prevData));
      newData.currentTime += SIMULATION_TIME_PER_TICK;
      newData.stats.ticks++;
      newData.rejectionOccurredThisTick = false;

      const nextStepQueue: Customer[] = [];
      let newTotalQueueLengthForStat = 0;

      for (const customer of newData.queue) {
        let stillInQueue = true;
        const updatedCustomer = {...customer};

        if (updatedCustomer.visualState === 'abandoning') {
          if(updatedCustomer.abandonmentCountdown !== null) {
            updatedCustomer.abandonmentCountdown--;
          }
          if (updatedCustomer.abandonmentCountdown !== null && updatedCustomer.abandonmentCountdown <= 0) {
            stillInQueue = false;
            // Note: customersAbandoned is incremented when they *start* abandoning
          }
        } else if (
          params.toleratedWaitTime > 0 &&
          updatedCustomer.actualAbandonTime !== null &&
          newData.currentTime >= updatedCustomer.actualAbandonTime
        ) {
          updatedCustomer.visualState = 'abandoning';
          updatedCustomer.abandonmentCountdown = ANIMATION_TICKS_FOR_ABANDONMENT;
          newData.stats.customersAbandoned++;
        }

        if (stillInQueue) {
          nextStepQueue.push(updatedCustomer);
          if(updatedCustomer.visualState === 'waiting') {
             newTotalQueueLengthForStat++;
          }
        }
      }
      newData.queue = nextStepQueue;
      newData.stats.cumulativeQueueLength += newTotalQueueLengthForStat;

      newData.servers.forEach(server => {
        if (server.isBusy) {
          newData.stats.cumulativeServerBusyTime += SIMULATION_TIME_PER_TICK;
        }
      });

      newData.servers.forEach(server => {
        if (server.isBusy && server.currentCustomer && server.serviceCompletionTime !== null && newData.currentTime >= server.serviceCompletionTime) {
          newData.stats.customersServed++;
          const systemTime = newData.currentTime - server.currentCustomer.arrivalTime;
          newData.stats.cumulativeSystemTime += systemTime;
          newData.stats.allSystemTimes.push(systemTime);
          if (newData.stats.allSystemTimes.length > MAX_ALL_SYSTEM_TIMES_ENTRIES) {
            newData.stats.allSystemTimes.shift();
          }

          server.isBusy = false;
          server.currentCustomer = null;
          server.serviceCompletionTime = null;
        }
      });

      let assignableIdleServers = newData.servers.filter(s => !s.isBusy);
      if (assignableIdleServers.length > 1) { // Only shuffle if there's more than one choice
        for (let i = assignableIdleServers.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [assignableIdleServers[i], assignableIdleServers[j]] = [assignableIdleServers[j], assignableIdleServers[i]];
        }
      }
      

      for (const idleServer of assignableIdleServers) {
        if (newData.queue.length > 0) {
          const firstWaitingCustomerIndex = newData.queue.findIndex(c => c.visualState === 'waiting');
          if (firstWaitingCustomerIndex !== -1) {
            const customerFromQueue = newData.queue.splice(firstWaitingCustomerIndex, 1)[0];

            const serverToAssign = newData.servers.find(s => s.id === idleServer.id);
            if (serverToAssign) {
              serverToAssign.isBusy = true;
              serverToAssign.currentCustomer = customerFromQueue;
              serverToAssign.serviceCompletionTime = newData.currentTime + (customerFromQueue.serviceTime ?? 0);

              const queueWaitTime = newData.currentTime - customerFromQueue.arrivalTime;
              newData.stats.cumulativeQueueWaitTime += queueWaitTime;
            }
          } else {
            break;
          }
        } else {
          break;
        }
      }

      if (newData.currentTime >= nextCustomerArrivalTimeRef.current) {
        newData.stats.totalArrivals++;
        arrivalsInCurrentIntervalRef.current++;
        // Use nextCustomerArrivalTimeRef.current for customer's arrivalTime if constant, to avoid drift.
        // For exponential, newData.currentTime is fine as it's inherently stochastic.
        const customerArrivalTime = params.interarrivalTimeDistribution === 'constant' 
                                    ? nextCustomerArrivalTimeRef.current 
                                    : newData.currentTime;
        const newCustomer = createNewCustomer(customerArrivalTime);
        
        const interArrivalTime = generateInterArrivalTime(); // Get the interval for the *next* arrival
        if (params.interarrivalTimeDistribution === 'constant') {
          // For constant, advance from the *scheduled* time to maintain regularity
          nextCustomerArrivalTimeRef.current += interArrivalTime;
        } else {
          // For exponential, schedule based on the *actual* current time of this arrival
          nextCustomerArrivalTimeRef.current = newData.currentTime + interArrivalTime;
        }


        const allIdleServersForNewArrival = newData.servers.filter(s => !s.isBusy);
        if (allIdleServersForNewArrival.length > 0) {
            let chosenServerForNewArrival = allIdleServersForNewArrival[0];
            if (allIdleServersForNewArrival.length > 1) {
                 const randomIndex = Math.floor(Math.random() * allIdleServersForNewArrival.length);
                 chosenServerForNewArrival = allIdleServersForNewArrival[randomIndex];
            }
          const serverToAssign = newData.servers.find(s => s.id === chosenServerForNewArrival.id);
          if(serverToAssign){
            serverToAssign.isBusy = true;
            serverToAssign.currentCustomer = newCustomer;
            serverToAssign.serviceCompletionTime = customerArrivalTime + (newCustomer.serviceTime ?? 0); // Use customerArrivalTime
          }
        } else {
          if (params.maxQueueSize === 0 && params.numServers > 0) {
            newData.stats.customersRejected++;
            newData.rejectionOccurredThisTick = true;
          } else if (newData.queue.filter(c => c.visualState === 'waiting').length < params.maxQueueSize) {
             newData.queue.push(newCustomer);
          } else {
            newData.stats.customersRejected++;
            newData.rejectionOccurredThisTick = true;
          }
        }
      }

      if (newData.currentTime >= currentObservationIntervalStartTimeRef.current + OBSERVATION_INTERVAL_DURATION) {
        newData.stats.rawArrivalCountsPerInterval.push(arrivalsInCurrentIntervalRef.current);
        if (newData.stats.rawArrivalCountsPerInterval.length > MAX_RAW_ARRIVAL_COUNTS) {
          newData.stats.rawArrivalCountsPerInterval.shift();
        }
        arrivalsInCurrentIntervalRef.current = 0;
        currentObservationIntervalStartTimeRef.current += OBSERVATION_INTERVAL_DURATION;
      }

      const currentQueueLength = newData.queue.filter(c => c.visualState === 'waiting').length;
      newData.stats.queueLengthHistory.push({ time: newData.currentTime, value: currentQueueLength });
      if (newData.stats.queueLengthHistory.length > MAX_HISTORY_TICKS) {
        newData.stats.queueLengthHistory.shift();
      }

      const busyServersCount = newData.servers.filter(s => s.isBusy).length;
      const currentServerUtilization = params.numServers > 0 ? (busyServersCount / params.numServers) * 100 : 0;
      newData.stats.serverUtilizationHistory.push({ time: newData.currentTime, value: currentServerUtilization });
      if (newData.stats.serverUtilizationHistory.length > MAX_HISTORY_TICKS) {
        newData.stats.serverUtilizationHistory.shift();
      }

      const customersCurrentlyInWaitingQueue = newData.queue.filter(c => c.visualState === 'waiting').length;
      const customersCurrentlyBeingServed = newData.servers.filter(s => s.isBusy).length;
      newData.stats.cumulativeCustomersInSystem += (customersCurrentlyInWaitingQueue + customersCurrentlyBeingServed);


      return newData;
    });
  }, [params, generateInterArrivalTime, generateServiceTime, createNewCustomer]); // Added createNewCustomer


  const startSimulation = useCallback(() => {
    if (simulationData.isRunning && !simulationData.isPaused) return;

    if (!simulationData.isPaused) { // Starting fresh or after reset
        resetSimulationState(params); // This will set the first nextCustomerArrivalTimeRef
        // Ensure currentObservationIntervalStartTimeRef and arrivalsInCurrentIntervalRef are reset by resetSimulationState
    } else { // Resuming from pause
      // If arrivalRate was 0 and is now >0, or if next arrival was Infinity, schedule a new one.
      // Also, re-evaluate if interarrivalTimeDistribution changed during pause.
      const needsNewArrivalScheduled = (nextCustomerArrivalTimeRef.current === Infinity && params.arrivalRate > 0) || 
                                      (params.interarrivalTimeDistribution === 'constant'); // Re-anchor constant schedule

      if (needsNewArrivalScheduled) {
         let nextInterval;
         if (params.arrivalRate <= 0) {
            nextInterval = Infinity;
         } else if (params.interarrivalTimeDistribution === 'constant') {
            nextInterval = Math.max(0.01, 1 / params.arrivalRate);
             // For constant, anchor to current time + interval, or if specific logic dictates, align to grid
             nextCustomerArrivalTimeRef.current = simulationData.currentTime + nextInterval;
         } else { // exponential
            nextInterval = Math.max(0.01, -Math.log(1.0 - Math.random()) / params.arrivalRate);
            nextCustomerArrivalTimeRef.current = simulationData.currentTime + nextInterval;
         }
      }
      
      // Adjust currentObservationIntervalStartTimeRef if currentTime has moved past its next boundary
      if (simulationData.currentTime >= currentObservationIntervalStartTimeRef.current + OBSERVATION_INTERVAL_DURATION) {
        currentObservationIntervalStartTimeRef.current = Math.floor(simulationData.currentTime / OBSERVATION_INTERVAL_DURATION) * OBSERVATION_INTERVAL_DURATION;
        arrivalsInCurrentIntervalRef.current = 0; 
      }
    }

    setSimulationData(prev => ({ ...prev, isRunning: true, isPaused: false }));

    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      simulationStep();
    }, SIMULATION_TICK_INTERVAL_MS / params.simulationSpeed);
  }, [simulationData.isRunning, simulationData.isPaused, simulationData.currentTime, params, resetSimulationState, simulationStep]); // Removed generateInterArrivalTime from deps


  const pauseSimulation = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setSimulationData(prev => ({ ...prev, isRunning: false, isPaused: true }));
  }, []);

  const resetSimulation = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    resetSimulationState(params);
  }, [params, resetSimulationState]);

  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  const updateParams = useCallback((newParams: Partial<SimulationParams>) => {
    setParams(prevFullParams => {
        const updatedHookParams = {...prevFullParams, ...newParams};
        // If the simulation is not running and numServers changes, reset.
        // Also, if distribution type changes while not running, reset might be good for nextCustomerArrivalTimeRef.
        if (!simulationData.isRunning && 
            ( (newParams.numServers !== undefined && newParams.numServers !== prevFullParams.numServers) ||
              (newParams.interarrivalTimeDistribution !== undefined && newParams.interarrivalTimeDistribution !== prevFullParams.interarrivalTimeDistribution) ||
              (newParams.arrivalRate !== undefined && newParams.arrivalRate !== prevFullParams.arrivalRate && prevFullParams.interarrivalTimeDistribution === 'constant')
            )
           ) {
            resetSimulationState(updatedHookParams);
        }
        return updatedHookParams;
    });
  }, [resetSimulationState, simulationData.isRunning]);

  useEffect(() => {
    if (simulationData.isRunning && !simulationData.isPaused) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      intervalRef.current = setInterval(simulationStep, SIMULATION_TICK_INTERVAL_MS / params.simulationSpeed);
    }
  }, [params.simulationSpeed, simulationData.isRunning, simulationData.isPaused, simulationStep]);

  const manualCustomerArrival = useCallback(() => {
    if (simulationData.isRunning && !simulationData.isPaused) return;
    setSimulationData(prevData => ({...prevData, rejectionOccurredThisTick: false }));


    setSimulationData(prevData => {
      const newData: SimulationData = JSON.parse(JSON.stringify(prevData));
      // Reset rejection flag for this manual operation
      newData.rejectionOccurredThisTick = false;


      newData.stats.totalArrivals++;
      const newCustomer = createNewCustomer(newData.currentTime);

      const idleServers = newData.servers.filter(s => !s.isBusy);
      if (idleServers.length > 0) {
        let chosenServer = idleServers[0];
        if (idleServers.length > 1) {
            const randomIndex = Math.floor(Math.random() * idleServers.length);
            chosenServer = idleServers[randomIndex];
        }
        const serverToAssign = newData.servers.find(s => s.id === chosenServer.id);
        if (serverToAssign) {
            serverToAssign.isBusy = true;
            serverToAssign.currentCustomer = newCustomer;
            serverToAssign.serviceCompletionTime = newData.currentTime + (newCustomer.serviceTime ?? 0);
        }
      } else {
         if (params.maxQueueSize === 0 && params.numServers > 0) {
            newData.stats.customersRejected++;
            newData.rejectionOccurredThisTick = true;
          } else if (newData.queue.filter(c => c.visualState === 'waiting').length < params.maxQueueSize) {
           newData.queue.push(newCustomer);
        } else {
          newData.stats.customersRejected++;
          newData.rejectionOccurredThisTick = true;
        }
      }
      return newData;
    });
  }, [simulationData.isRunning, simulationData.isPaused, params.maxQueueSize, params.numServers, createNewCustomer, simulationData.currentTime]);

  const manualServiceCompletion = useCallback(() => {
    if (simulationData.isRunning && !simulationData.isPaused) return;
    setSimulationData(prevData => ({...prevData, rejectionOccurredThisTick: false }));


    setSimulationData(prevData => {
      const newData: SimulationData = JSON.parse(JSON.stringify(prevData));
      // Reset rejection flag (though less relevant for departures)
      newData.rejectionOccurredThisTick = false;


      const busyServers = newData.servers.filter(s => s.isBusy);
      let serverToFree: ServerState | undefined = undefined;

      if (busyServers.length > 0) {
        let chosenBusyServer = busyServers[0];
        if (busyServers.length > 1) {
            const randomIndex = Math.floor(Math.random() * busyServers.length);
            chosenBusyServer = busyServers[randomIndex];
        }
        serverToFree = newData.servers.find(s => s.id === chosenBusyServer.id);
      }


      if (serverToFree && serverToFree.currentCustomer) {
        newData.stats.customersServed++;
        const systemTime = newData.currentTime - serverToFree.currentCustomer.arrivalTime;
        newData.stats.cumulativeSystemTime += systemTime;
        newData.stats.allSystemTimes.push(systemTime);
        if (newData.stats.allSystemTimes.length > MAX_ALL_SYSTEM_TIMES_ENTRIES) {
          newData.stats.allSystemTimes.shift();
        }

        serverToFree.isBusy = false;
        serverToFree.currentCustomer = null;
        serverToFree.serviceCompletionTime = null;

        const firstWaitingCustomerIndex = newData.queue.findIndex(c => c.visualState === 'waiting');
        if (firstWaitingCustomerIndex !== -1) {
            const customerFromQueue = newData.queue.splice(firstWaitingCustomerIndex, 1)[0];

            serverToFree.isBusy = true;
            serverToFree.currentCustomer = customerFromQueue;
            const serviceTime = customerFromQueue.serviceTime ?? generateServiceTime(); // Use existing serviceTime or generate if somehow missing
            serverToFree.currentCustomer.serviceTime = serviceTime; 
            serverToFree.serviceCompletionTime = newData.currentTime + serviceTime;

            const queueWaitTime = newData.currentTime - customerFromQueue.arrivalTime;
            newData.stats.cumulativeQueueWaitTime += queueWaitTime;
        }
      }
      return newData;
    });
  }, [simulationData.isRunning, simulationData.isPaused, generateServiceTime, simulationData.currentTime]);

  return {
    params,
    simulationData,
    updateParams,
    startSimulation,
    pauseSimulation,
    resetSimulation,
    manualCustomerArrival,
    manualServiceCompletion,
  };
}

    