import { useEffect, useState } from 'react';
import { Variant, VariantsApi } from '@space-cow-media/spellbook-client';
import { fetchVariantsById } from 'lib/bracket/reasonVariants';
import { loadingErrorMessage } from 'lib/http/httpErrors';
import { apiConfiguration } from 'services/api.service';

interface Lookup {
  variants?: Variant[];
  error?: string;
}

/* The combos behind the reasons of a bracket, which only name their ids. */
export default function useVariantsById(ids: string[]): Lookup {
  const [lookup, setLookup] = useState<Lookup>({});

  useEffect(() => {
    setLookup({});
    if (!ids.length) {
      return;
    }
    let outdated = false;
    fetchVariantsById(new VariantsApi(apiConfiguration()), ids)
      .then((variants): Lookup => ({ variants }))
      .catch(async (error): Promise<Lookup> => {
        console.warn('Error fetching the combos behind a bracket', error);
        return { error: await loadingErrorMessage(error) };
      })
      .then((result) => {
        if (!outdated) {
          setLookup(result);
        }
      });
    return () => {
      outdated = true;
    };
  }, [ids]);

  return lookup;
}
