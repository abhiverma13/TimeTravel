import { GooglePlacesClient } from '../../src/activities/placesClient';
import { OpenWeatherClient } from '../../src/disruptions/weatherClient';

// A JSON response as fetch returns it
function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
}

afterEach(() => {
  jest.restoreAllMocks();
});

describe('GooglePlacesClient', () => {
  // Input: a Text Search response whose place has only an id, a name and a location
  // Expected behavior: every field Google left out gets its empty value
  // Expected output: no address, no types, no rating, 0 ratings, no opening hours and no price level
  test('A place with only its required fields', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue(
      jsonResponse({ places: [{ id: 'place-plain', displayName: { text: 'Plain Place' }, location: { latitude: 49.28, longitude: -123.12 } }] }),
    );

    const places = await new GooglePlacesClient('test-key').searchText('plain in Vancouver');

    expect(places).toEqual([
      {
        placeId: 'place-plain',
        name: 'Plain Place',
        address: '',
        location: { lat: 49.28, lng: -123.12 },
        types: [],
        rating: null,
        userRatingCount: 0,
        openingPeriods: undefined,
        priceLevel: undefined,
      },
    ]);
  });

  // Input: a Text Search response with no places at all, then a Place Details response without a business status
  // Expected behavior: no places, and an unknown status rather than a guess
  // Expected output: [] and null
  test('Responses that leave out what is optional', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValueOnce(jsonResponse({})).mockResolvedValueOnce(jsonResponse({}));
    const client = new GooglePlacesClient('test-key');

    expect(await client.searchText('nothing in Vancouver')).toEqual([]);
    expect(await client.businessStatus('place-plain')).toBeNull();
  });
});

describe('OpenWeatherClient', () => {
  // Input: a forecast whose 3-hour slot has no chance of rain and no weather conditions
  // Expected behavior: the missing values default to no rain and an unknown condition
  // Expected output: one slot with precipitationChance 0 and condition "Unknown"
  test('A forecast slot without conditions', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue(jsonResponse({ city: { timezone: -28800 }, list: [{ dt: 1_800_000_000 }] }));

    const forecast = await new OpenWeatherClient('test-key').forecast({ lat: 49.28, lng: -123.12 });

    expect(forecast.utcOffsetSeconds).toBe(-28800);
    expect(forecast.slots).toHaveLength(1);
    expect(forecast.slots[0]).toMatchObject({ precipitationChance: 0, condition: 'Unknown' });
  });
});
