import { CardDetail, CardsApi } from '@space-cow-media/spellbook-client';
import normalizeStringInput from 'lib/text/normalizeStringInput';
import { apiConfiguration } from 'services/api.service';

const requests = new Map<string, Promise<CardDetail | undefined>>();

// Exact names come first, but a name matching no card still returns the cards that contain it.
async function fetchCard(name: string): Promise<CardDetail | undefined> {
  const { results } = await new CardsApi(apiConfiguration()).cardsList({ q: name, limit: 1 });
  return results.find((card) => normalizeStringInput(card.name) === normalizeStringInput(name));
}

export default function cardByName(name: string): Promise<CardDetail | undefined> {
  const known = requests.get(name);
  if (known) {
    return known;
  }
  const request = fetchCard(name).catch((error) => {
    requests.delete(name);
    throw error;
  });
  requests.set(name, request);
  return request;
}
