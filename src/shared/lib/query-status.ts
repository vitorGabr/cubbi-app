type QueryProgress = {
  isPending: boolean;
  fetchStatus: 'fetching' | 'paused' | 'idle';
};

export function isWaitingForNetwork(query: QueryProgress): boolean {
  return query.isPending && query.fetchStatus === 'paused';
}

export function isFirstLoad(query: QueryProgress): boolean {
  return query.isPending && query.fetchStatus !== 'paused';
}
