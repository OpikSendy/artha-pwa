import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: Infinity,
      gcTime: 1000 * 60 * 30,
      refetchOnWindowFocus: false,
    },
  },
});

export const arthaKeys = {
  all: ["artha"] as const,
  pockets: ["artha", "pockets"] as const,
  transactions: ["artha", "transactions"] as const,
  monthly: (year: number) => ["artha", "monthly", year] as const,
  debts: ["artha", "debts"] as const,
  budgets: (yearMonth: string) => ["artha", "budgets", yearMonth] as const,
  report: (yearMonth: string) => ["artha", "report", yearMonth] as const,
  authState: ["artha", "authState"] as const,
  settings: ["artha", "settings"] as const,
  cards: ["artha", "cards"] as const,
  tierProgress: ["artha", "tierProgress"] as const,
};

export function invalidateArthaQueries() {
  return queryClient.invalidateQueries({ queryKey: arthaKeys.all });
}
