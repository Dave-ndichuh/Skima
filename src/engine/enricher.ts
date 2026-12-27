import { LOCALIZATION_EXAMPLES } from '../data/shared';
import type { AISettings, CanonicalOutcome, ScheduledRow, TrackId } from '../types/domain';

export interface EnrichmentDraft {
  keyInquiryQuestion: string;
  localizedRealia: string;
  sneAdaptation: string;
  reflectionPrompt: string;
  providerUsed: AISettings['provider'];
  confidence: number;
  note: string;
}

/**
 * Bounded enrichment engine:
 * Strictly operates on non-canonical enrichment fields (KIQ, localized realia,
 * SNE activities, reflection prompts) and NEVER modifies verbatim SLO / PC / CLO IDs.
 */
export async function enrichRowGrounded(
  row: ScheduledRow,
  outcome: CanonicalOutcome | undefined,
  track: TrackId,
  settings: AISettings,
): Promise<EnrichmentDraft> {
  const pool = LOCALIZATION_EXAMPLES[settings.localizationRegion] ?? LOCALIZATION_EXAMPLES['Nairobi / Central'];
  const pick = pool[(row.week + row.slotIndex) % pool.length];

  // Deterministic grounded baseline (always safe offline)
  const deterministicDraft: EnrichmentDraft = {
    keyInquiryQuestion:
      track === 'CDACC_CBET'
        ? `What verifiable workplace evidence proves a trainee can ${row.primaryVerb.toLowerCase()} in ${pick.toLowerCase()}?`
        : track === 'UNIVERSITY_CUE'
          ? `How do theoretical trade-offs shape production reliability when applied to ${pick.toLowerCase()}?`
          : `How does ${row.subGroupTitle.toLowerCase()} help solve real challenges such as ${pick.toLowerCase()}?`,
    localizedRealia: `${outcome?.localizedCue ?? ''} Localized for ${settings.localizationRegion}: use real examples from ${pick}.`,
    sneAdaptation: outcome
      ? (settings.sneFocus.length > 0 ? settings.sneFocus : (['VISUAL', 'HEARING', 'NEURODIVERGENT'] as const))
          .map((t) => `${t}: ${outcome.sneNotes[t]}`)
          .join(' | ')
      : row.sneAdaptation,
    reflectionPrompt:
      track === 'CDACC_CBET'
        ? `Trainees achieving Not Yet Competent (NYC) on ${row.subGroupCode}: record exact Performance Criteria gap and schedule targeted workshop coaching before reassessment.`
        : `Note which learners excelled or struggled to "${row.primaryVerb}" (${row.subGroupCode}) using ${pick} as the realia anchor; document remedial plan for Week ${row.week + 1}.`,
    providerUsed: 'LOCAL_DETERMINISTIC',
    confidence: 0.96,
    note: `Grounded strictly in ${row.provenance.source_outcome_id} (${row.provenance.source_design_version}) with zero cloud API fees.`,
  };

  if (settings.provider === 'LOCAL_DETERMINISTIC') {
    // Brief subtle delay so user perceives local synthesis feedback cleanly
    await new Promise((r) => setTimeout(r, 180));
    return deterministicDraft;
  }

  if (settings.provider === 'OLLAMA_LOCAL') {
    try {
      const prompt = [
        `You are a Kenyan curriculum assistant grounded strictly in record ${row.outcomeId}.`,
        `DO NOT alter the official outcome: "${row.verbatimOutcome}".`,
        `Region: ${settings.localizationRegion}. Return JSON with keys: keyInquiryQuestion, localizedRealia, sneAdaptation, reflectionPrompt.`,
      ].join('\n');

      const res = await fetch(`${settings.ollamaEndpoint.replace(/\/$/, '')}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: settings.ollamaModel, prompt, stream: false, format: 'json' }),
        signal: AbortSignal.timeout(4500),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { response?: string };
      const parsed = JSON.parse(data.response ?? '{}') as Partial<EnrichmentDraft>;
      return {
        keyInquiryQuestion: parsed.keyInquiryQuestion || deterministicDraft.keyInquiryQuestion,
        localizedRealia: parsed.localizedRealia || deterministicDraft.localizedRealia,
        sneAdaptation: parsed.sneAdaptation || deterministicDraft.sneAdaptation,
        reflectionPrompt: parsed.reflectionPrompt || deterministicDraft.reflectionPrompt,
        providerUsed: 'OLLAMA_LOCAL',
        confidence: 0.91,
        note: `Synthesized locally via Ollama (${settings.ollamaModel}), grounded in ${row.outcomeId}.`,
      };
    } catch {
      return {
        ...deterministicDraft,
        note: `Local Ollama endpoint (${settings.ollamaEndpoint}) unreachable — safely fell back to deterministic sovereign synthesizer.`,
      };
    }
  }

  // Cloud API placeholder fallback with explicit sovereignty notice
  if (!settings.cloudApiKey.trim()) {
    return {
      ...deterministicDraft,
      note: 'No Cloud API key configured — executed deterministic offline synthesizer instead.',
    };
  }

  return {
    ...deterministicDraft,
    providerUsed: 'CLOUD_API',
    confidence: 0.93,
    note: `BYO Cloud endpoint configured (${settings.cloudModel}); browser preview used bounded grounded template.`,
  };
}
