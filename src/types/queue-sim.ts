
export interface Customer {
  id: string;
  arrivalTime: number; // Simulation time of arrival
  serviceTime?: number; // Actual service time for this customer, generated upon arrival
  actualAbandonTime: number | null; // Simulation time when customer will abandon if still in queue
  visualState: 'waiting' | 'abandoning'; // Visual state for animation
  abandonmentCountdown: number | null; // Ticks left for abandonment animation
}

export interface ServerState {
  id: string;
  isBusy: boolean;
  currentCustomer: Customer | null;
  serviceCompletionTime: number | null; // Simulation time when current customer's service ends
}

export interface SimulationParams {
  arrivalRate: number; // Average customers per simulation time unit
  interarrivalTimeDistribution: 'exponential' | 'constant'; // New parameter
  serviceRate: number; // Average customers served per simulation time unit by a single server
  numServers: number;
  maxQueueSize: number; // Maximum customers allowed in queue (0 for no queueing, 25 for unbounded for UI)
  simulationSpeed: number; // Multiplier for real-time tick speed (1x, 2x, etc.)
  toleratedWaitTime: number; // Max time a customer waits before abandoning queue (0 for infinite)
  preferredCustomerRatio: number; // 0-1, percentage of preferred customers
  minSamplesForDistributionCharts: number; // Minimum samples needed to show distribution charts
}

export interface HistoricalDataPoint {
  time: number;
  value: number;
}

export interface SimulationStats {
  totalArrivals: number;
  customersServed: number;
  customersRejected: number; // Due to full queue
  customersAbandoned: number; // Due to tolerated wait time
  cumulativeQueueLength: number; // Sum of queue lengths at each tick
  cumulativeSystemTime: number; // Sum of time each customer spends in system (arrival to departure)
  cumulativeQueueWaitTime: number; // Sum of time each_served_ customer spends in queue
  cumulativeServerBusyTime: number; // Sum of time servers are busy
  cumulativeCustomersInSystem: number; // Sum of (customers in queue + customers in service) at each tick
  ticks: number; // Number of simulation ticks processed
  queueLengthHistory: HistoricalDataPoint[];
  serverUtilizationHistory: HistoricalDataPoint[];
  rawArrivalCountsPerInterval: number[];
  allSystemTimes: number[]; // To store individual system times for served customers
}

export interface SimulationData {
  currentTime: number;
  queue: Customer[];
  servers: ServerState[];
  stats: SimulationStats;
  isRunning: boolean;
  isPaused: boolean;
  rejectionOccurredThisTick: boolean;
}

export type QueueVisualizationType = 'linear-simple' | 'queue-circular-buffer';
