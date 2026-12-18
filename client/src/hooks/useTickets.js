import { useCallback, useEffect, useState } from 'react';
import { fetchTickets } from '../api/tickets.api.js';
import { getApiError } from '../utils/apiError.js';

export function useTickets(params) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ key: null, tickets: [], meta: null, error: '' });

  const serializedParams = JSON.stringify(params);
  const requestKey = `${serializedParams}|${attempt}`;

  useEffect(() => {
    let ignore = false;
    const parsedParams = JSON.parse(serializedParams);

    fetchTickets(parsedParams)
      .then(({ tickets, meta }) => {
        if (ignore) return;
        setResult({ key: requestKey, tickets, meta, error: '' });
      })
      .catch((requestError) => {
        if (ignore) return;
        setResult({
          key: requestKey,
          tickets: [],
          meta: null,
          error: getApiError(requestError).message,
        });
      });

    return () => {
      ignore = true;
    };
  }, [serializedParams, requestKey]);

  const refetch = useCallback(() => setAttempt((value) => value + 1), []);
  const loading = result.key !== requestKey;

  return {
    tickets: loading ? [] : result.tickets,
    meta: loading ? null : result.meta,
    loading,
    error: loading ? '' : result.error,
    refetch,
  };
}
