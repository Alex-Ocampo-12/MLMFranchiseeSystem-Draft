import { MockScenario } from "@/enums";
import type { MockDatabase } from "@/types/domain";
import { createFixtures } from "./fixtures";
let database = createFixtures();
let revision = 0;
let scenario = MockScenario.Normal;
const listeners = new Set<() => void>();
const emit = () => {
  revision += 1;
  listeners.forEach((listener) => listener());
};
export const mockDb = {
  read: () => database,
  revision: () => revision,
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  update: (mutate: (db: MockDatabase) => MockDatabase) => {
    database = mutate(database);
    emit();
  },
  reset: () => {
    database = createFixtures();
    scenario = MockScenario.Normal;
    emit();
  },
  scenario: () => scenario,
  setScenario: (value: MockScenario) => {
    scenario = value;
    emit();
  },
};
export async function mockRequest(signal?: AbortSignal) {
  await new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new Error("Request cancelled"));
      return;
    }
    const abort = () => {
      clearTimeout(timer);
      reject(new Error("Request cancelled"));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", abort);
      resolve();
    }, 220);
    signal?.addEventListener("abort", abort, { once: true });
  });
  if (signal?.aborted) throw new Error("Request cancelled");
  if (scenario === MockScenario.Error)
    throw new Error(
      "Unable to load records. Please try again.",
    );
}
