import axios from 'axios';
import { z } from 'zod';

// Works with any OpenAI-compatible chat completions API: LM Studio or Ollama
// locally, or a hosted provider in production.
const getConfig = () => ({
  baseUrl: (process.env.AI_BASE_URL || '').replace(/\/+$/, ''),
  model: process.env.AI_MODEL || '',
  apiKey: process.env.AI_API_KEY || ''
});

export const isAIConfigured = () => {
  const { baseUrl, model } = getConfig();
  return Boolean(baseUrl && model);
};

const list = z
  .union([z.array(z.string()), z.string().transform((s) => [s])])
  .refine((items) => items.length > 0);

const diagnosisSchema = z.object({
  causes: list,
  severity: z
    .string()
    .transform((s) => s.trim().toLowerCase())
    .pipe(z.enum(['low', 'medium', 'high'])),
  solutions: list,
  estimatedCost: z.string().default('Unknown'),
  safetyImplications: z.string().default('Unknown')
});

export const parseDiagnosis = (content) => {
  const json = content?.match(/\{[\s\S]*\}/)?.[0];
  if (!json) throw new Error('No JSON found in the AI response');
  return diagnosisSchema.parse(JSON.parse(json));
};

const SYSTEM_PROMPT = `You are an expert automotive technician. Diagnose the car problem the user describes.
Reply with only a JSON object in this format:
{
  "causes": ["specific possible causes, most likely first"],
  "severity": "low" | "medium" | "high",
  "solutions": ["step-by-step recommendations"],
  "estimatedCost": "cost range in USD",
  "safetyImplications": "whether it is safe to keep driving, and why"
}`;

export const generateDiagnosis = async ({ symptom, details, carDetails }) => {
  const { baseUrl, model, apiKey } = getConfig();

  const { data } = await axios.post(
    `${baseUrl}/chat/completions`,
    {
      model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: `Car: ${carDetails.year} ${carDetails.make} ${carDetails.model}\nProblem: ${symptom}\nDetails: ${details}`
        }
      ],
      temperature: 0.3,
      max_tokens: 1000
    },
    {
      headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
      timeout: Number(process.env.AI_TIMEOUT_MS) || 20000
    }
  );

  return parseDiagnosis(data?.choices?.[0]?.message?.content);
};
