import {
  genkit as defineGenkit,
  GenkitError,
} from 'genkit';
import type { GenerateOptions, GenerationResponse } from 'genkit/generate';
import { googleAI } from '@genkit-ai/googleai';

// 1. Read API keys from environment variable.
const apiKeys = (process.env.GOOGLE_API_KEYS || '')
  .split(',')
  .map(k => k.trim())
  .filter(Boolean);

// 2. Create a pool of Genkit clients.
// If no keys are provided, use a single client with default application authentication.
const clientPool =
  apiKeys.length > 0
    ? apiKeys.map(apiKey =>
        defineGenkit({ plugins: [googleAI({ apiKey })], model: 'googleai/gemini-2.0-flash' })
      )
    : [defineGenkit({ plugins: [googleAI()], model: 'googleai/gemini-2.0-flash' })];

if (apiKeys.length > 0) {
  console.log(`API Key Rotation: Initialized with ${clientPool.length} API keys.`);
} else {
  console.warn(
    'API Key Rotation: GOOGLE_API_KEYS not set. Using default authentication.'
  );
}

let currentClientIndex = 0;

// 3. Define the custom `generate` function with rotation and retry logic.
async function rotatedGenerate(
  options: GenerateOptions
): Promise<GenerationResponse> {
  const maxRetries = clientPool.length;
  let lastError: any = null;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    // Use the client at the current index for this attempt.
    const client = clientPool[currentClientIndex];
    const keyIdentifier =
      apiKeys.length > 0
        ? `(Key Index ${currentClientIndex})`
        : '(Default Auth)';

    try {
      // Attempt to generate content with the current client.
      const result = await client.generate(options);

      console.log(`AI request successful ${keyIdentifier}.`);

      // On success, advance the index for the next request to distribute the load.
      currentClientIndex = (currentClientIndex + 1) % clientPool.length;

      return result;
    } catch (e) {
      lastError = e;
      // Check for specific, retriable errors (rate limits, invalid keys, server errors).
      const isRetriable =
        e instanceof GenkitError &&
        (e.status === 'RESOURCE_EXHAUSTED' || // Rate limit (429)
          e.status === 'UNAVAILABLE' || // Server error (503)
          e.status === 'UNAUTHENTICATED'); // Invalid key (401)

      // Only retry if the error is retriable and there are multiple keys to try.
      if (isRetriable && apiKeys.length > 1 && attempt < maxRetries - 1) {
        console.warn(
          `AI request failed with retriable error ${keyIdentifier}: ${e.message}. Rotating to the next key...`
        );
        // Advance the index to try the next client in the next iteration.
        currentClientIndex = (currentClientIndex + 1) % clientPool.length;
      } else {
        // For non-retriable errors, or if all keys have been tried, throw the error.
        console.error(
          `AI request failed with non-retriable error or all retries exhausted ${keyIdentifier}.`,
          e
        );
        throw e;
      }
    }
  }

  // This part is reached only if all keys fail with retriable errors.
  console.error('All API keys failed. Throwing the last encountered error.');
  throw new GenkitError({
    status: 'UNAVAILABLE',
    message: 'All API keys failed after retries.',
    cause: lastError,
  });
}

// 4. Create a proxy for the `ai` object using JavaScript's Proxy.
// This allows us to intercept calls to `ai.generate()` and apply our rotation logic,
// while transparently passing all other property accesses (like `defineFlow` or `definePrompt`)
// to the underlying Genkit client.

const baseClient = clientPool[0]; // All clients share the same definition methods.

const handler = {
  get(target: typeof baseClient, prop: string | symbol, receiver: any) {
    if (prop === 'generate') {
      return rotatedGenerate; // Intercept the 'generate' call and use our custom logic.
    }
    // For all other properties (e.g., defineFlow, definePrompt, etc.),
    // delegate to the original base client.
    return Reflect.get(target, prop, receiver);
  },
  apply(target: typeof baseClient, thisArg: any, argumentsList: any[]) {
    // This handles cases where the `ai` object is called as a function, e.g., ai('gemini-pro').
    return Reflect.apply(target, thisArg, argumentsList);
  }
};

// Create the proxy. `baseClient` is the target, and `handler` defines the custom behavior.
// We must cast the proxy to the type of the baseClient to satisfy TypeScript.
export const ai = new Proxy(baseClient, handler) as typeof baseClient;
