import { runMonitoringCycle } from "./sourceMonitor";
import { runAgentCycleTick } from "./agentCycle";
import { runWeatherCycle } from "./weatherCycle";
import { runAlertsCycle } from "./alertsCycle";
import { createNotification } from "@/src/modules/notifications/mutations";

const MONITORING_INTERVAL_MS = 15 * 60 * 1000; // 15 minut, zgodnie ze specyfikacją
const AGENT_INTERVAL_MS = 60 * 1000; // 1 minuta — agenci AI reagują szybciej niż monitoring źródeł
const WEATHER_INTERVAL_MS = 60 * 60 * 1000; // 1 godzina
const ALERTS_INTERVAL_MS = 60 * 1000; // 1 minuta — wygaszanie nieaktualnych alertów

let isMonitoringRunning = false;
let isAgentCycleRunning = false;
let isWeatherRunning = false;
let shuttingDown = false;

function reportSystemProblem(context: string, err: unknown): void {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`[worker] Nieobsłużony błąd cyklu ${context}:`, err);
  try {
    createNotification({
      type: "problem_systemowy",
      title: `Błąd cyklu workera: ${context}`,
      message,
    });
  } catch {
    // Jeśli zapis powiadomienia się nie powiedzie, worker i tak ma działać dalej.
  }
}

async function monitoringTick() {
  if (isMonitoringRunning) {
    console.warn("[worker] Poprzedni cykl monitoringu wciąż trwa — pominięto to wywołanie.");
    return;
  }
  isMonitoringRunning = true;
  try {
    await runMonitoringCycle();
  } catch (err) {
    reportSystemProblem("monitoringu źródeł", err);
  } finally {
    isMonitoringRunning = false;
  }
}

async function agentTick() {
  // Tylko jedno zadanie agenta na raz (ograniczenie równoległości z prompt.md),
  // niezależnie od cyklu monitoringu źródeł.
  if (isAgentCycleRunning) return;
  isAgentCycleRunning = true;
  try {
    await runAgentCycleTick();
  } catch (err) {
    reportSystemProblem("agentów AI", err);
  } finally {
    isAgentCycleRunning = false;
  }
}

async function weatherTick() {
  if (isWeatherRunning) return;
  isWeatherRunning = true;
  try {
    await runWeatherCycle();
  } finally {
    isWeatherRunning = false;
  }
}

function alertsTick() {
  try {
    runAlertsCycle();
  } catch (err) {
    reportSystemProblem("alertów", err);
  }
}

console.log("[worker] Projekt BB — worker wystartował.");
console.log(`[worker] Monitoring źródeł: co ${MONITORING_INTERVAL_MS / 60000} minut.`);
console.log(`[worker] Agenci AI: co ${AGENT_INTERVAL_MS / 1000} sekund.`);
console.log(`[worker] Pogoda: co ${WEATHER_INTERVAL_MS / 60000} minut.`);
console.log(`[worker] Alerty (wygaszanie): co ${ALERTS_INTERVAL_MS / 1000} sekund.`);

void monitoringTick();
void agentTick();
void weatherTick();
alertsTick();

const monitoringHandle = setInterval(() => {
  if (!shuttingDown) void monitoringTick();
}, MONITORING_INTERVAL_MS);

const agentHandle = setInterval(() => {
  if (!shuttingDown) void agentTick();
}, AGENT_INTERVAL_MS);

const weatherHandle = setInterval(() => {
  if (!shuttingDown) void weatherTick();
}, WEATHER_INTERVAL_MS);

const alertsHandle = setInterval(() => {
  if (!shuttingDown) alertsTick();
}, ALERTS_INTERVAL_MS);

function shutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`[worker] Otrzymano sygnał ${signal}. Zatrzymywanie workera...`);
  clearInterval(monitoringHandle);
  clearInterval(agentHandle);
  clearInterval(weatherHandle);
  clearInterval(alertsHandle);
  process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
