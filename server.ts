import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import {
  createApplicationIpRateLimitMiddleware,
  createApplicationSecurityMiddleware,
} from './server/applicationSecurity.ts';
import { saqlainVerificationRouter } from './server/saqlainVerificationRoutes.ts';
import { saqlainGatekeeperRouter } from './server/saqlainGatekeeperRoutes.ts';
import { saqlainHeartbeatRouter } from './server/saqlainHeartbeatRoutes.ts';
import { saqlainTaskQueueRouter } from './server/saqlainTaskQueueRoutes.ts';
import { createSaqlainSecuritySummaryHandler } from './server/saqlainSecuritySummaryRoutes.ts';
import { saqlainWebsiteDiagnosticsHandler } from './server/saqlainWebsiteDiagnosticsRoutes.ts';
import {
  saqlainDefenseEngine,
  startSaqlainBackgroundSentinel,
  stopSaqlainBackgroundSentinel,
} from './server/saqlainAdvancedDefense.ts';
import { saqlainDefenseRouter } from './server/saqlainDefenseRoutes.ts';
import {
  generateChatResponse,
  generateProjectIntelligence,
  generateAI_BOQ,
  generateRenderPrompt,
  searchProfessionalsWithGoogle,
  fetchLiveMaterialPricesWithGoogle,
  getDomainFallbackResponse,
  getDomainFallbackAgentResponse,
  generateSpeechAudio,
  generateCompanyWithAi,
  generateLiveEnquiryQuote,
  parseMaterialStandardsFromPDFOrText,
  translateArchitecturalText,
  generateMaterialPriceAlerts,
  processVoiceCommandWithGemini,
  processAudioWithGemini,
  processNaturalVoiceChat,
  analyzeConstructionSiteVisualAudit,
  runSiteAuditAgentAssistant,
  generateProjectBriefWithAi,
  generateMediaPostDraft,
  generateMediaAdKit,
} from './server/apiService';
import { runSuperAgentOrchestration } from './server/superAgentService';
import { runClaritySearchEngine } from './server/claritySearchService.ts';
import {
  getBackendEnginesStatusSnapshot,
  runDualCyberQuantumSweep,
  runGousiyaPlanCyberAudit,
  runQuantumCyberClarity,
  type QuantumProbePreset,
} from './server/quantumCyberEngine.ts';
import { gousiyaFullProtectionEngine } from './server/gousiyaFullProtectionEngine.ts';
import { voiceSessionManager, type VoiceSessionStatus } from './server/voiceSessionManager.ts';

const app = express();
app.disable('x-powered-by');

const trustedProxyHops = process.env.TRUST_PROXY_HOPS?.trim();
if (trustedProxyHops) {
  const hops = Number(trustedProxyHops);
  if (!Number.isInteger(hops) || hops < 1 || hops > 5) {
    throw new Error('TRUST_PROXY_HOPS must be an integer from 1 to 5 and match the verified proxy chain');
  }
  app.set('trust proxy', hops);
} else {
  app.set('trust proxy', false);
}

// Baseline security headers (preserve iframe embed compatibility for preview hosts)
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=(self)');
  if (req.path.startsWith('/api/')) {
    res.setHeader('Cache-Control', 'no-store');
  }
  next();
});

app.use(createApplicationIpRateLimitMiddleware());
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));

// Convert body-parser failures into clear client errors without exposing internals.
app.use((err: any, _req: Request, res: Response, next: NextFunction) => {
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body is too large' });
  }
  if (err instanceof SyntaxError && 'body' in err) {
    return res.status(400).json({ error: 'Invalid JSON request body' });
  }
  return next(err);
});

// Active autonomous Saqlain multi-agent threat inspection, file quarantine & outbound DLP scrubber
app.use(saqlainDefenseEngine.createExpressMiddleware());

// Saqlain Cyber Agent security routes (fail-closed inside each router/handler)
app.use('/api/security/defense', saqlainDefenseRouter);
app.use('/api/security/gatekeeper', saqlainGatekeeperRouter);
app.use('/api/security/task-queue', saqlainTaskQueueRouter);
app.use('/api/security/heartbeats', saqlainHeartbeatRouter);
app.use('/api/security/verification', saqlainVerificationRouter);
app.post('/api/security/saqlain/summary', createSaqlainSecuritySummaryHandler());

const applicationSecurityGuard = createApplicationSecurityMiddleware();
app.post('/api/website/diagnostics', applicationSecurityGuard, saqlainWebsiteDiagnosticsHandler);

// Enforce strict Firebase project-level guard on all app /api/* endpoints when configured
const isServerFirebaseGuardConfigured = Boolean(
  process.env.FIREBASE_PROJECT_ID?.trim() &&
    process.env.FIREBASE_WEB_API_KEY?.trim() &&
    process.env.SAQLAIN_PROJECT_MEMBERSHIPS_JSON?.trim(),
);
if (isServerFirebaseGuardConfigured) {
  app.use((req, res, next) => {
    if (req.path === '/api/contact' || req.path === '/api/health') {
      return next();
    }
    return applicationSecurityGuard(req, res, next);
  });
}

// Health endpoints for Cloud Run container probes and load balancers
app.get('/healthz', (_req, res) => {
  res.status(200).send('OK');
});

app.get('/ping', (_req, res) => {
  res.status(200).send('pong');
});

// Official Contact details for Ar. S. Gouse
export const OFFICIAL_CONTACT = {
  name: 'Ar. S. Gouse',
  phone: '+91 8073947241',
  rawPhone: '8073947241',
  whatsapp: '+918073947241',
  whatsappUrl: 'https://wa.me/918073947241',
  email: 'sgouse14@gmail.com',
  company: 'Gouse AI Architecture & UrbanNest Co-Living',
  location: 'Bangalore, Karnataka, India',
};

// Contact endpoint for frontend & external integrations
app.get('/api/contact', (_req, res) => {
  res.json(OFFICIAL_CONTACT);
});

// Health endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    agent: 'Gouse AI - Architecture & Construction Intelligence',
    owner: 'Ar. S. Gouse',
    phone: '+91 8073947241',
    whatsapp: '+918073947241',
    email: 'sgouse14@gmail.com',
    version: '4.0.0',
    model: 'gemini-4-hydrogen',
    models: ['gemini-4-hydrogen', 'gemini-3.8-flash-lite-tts'],
    features: [
      'chat',
      'multilingual_voice',
      'tts_gemini',
      'intelligence',
      'boq_generator',
      'render_prompts',
      'marketplace',
      'materials',
    ],
  });
});

// Chat endpoint with multi-lingual specialist support and dual Gemini / ChatGPT engine integration
app.post('/api/chat', async (req, res) => {
  try {
    const { message, specialist, projectContext, language, boqContext, projectData, engine, aiEngine } = req.body;
    const selectedEngine = (engine || aiEngine || 'gemini') as 'gemini' | 'hydrogen' | 'chatgpt' | 'hybrid';
    const result = await generateChatResponse(
      message || '',
      specialist || 'general',
      projectContext || '',
      language || 'en-IN',
      boqContext,
      projectData,
      selectedEngine
    );
    if (typeof result === 'object' && result !== null) {
      res.json(result);
    } else {
      res.json({ response: result });
    }
  } catch (_err) {
    const fallback = getDomainFallbackAgentResponse(
      req.body?.message || '',
      req.body?.specialist || 'general',
      req.body?.projectContext,
      req.body?.language,
      req.body?.boqContext,
      req.body?.projectData,
      (req.body?.engine || req.body?.aiEngine || 'gemini') as 'gemini' | 'hydrogen' | 'chatgpt' | 'hybrid'
    );
    res.json(fallback);
  }
});

// Unified 8-Agent Super Orchestrator endpoint
app.post('/api/agent/super-run', async (req, res) => {
  try {
    const result = await runSuperAgentOrchestration({
      objective: req.body?.objective || 'Run complete project audit and cost optimization',
      mode: req.body?.mode || 'auto_orchestrate',
      executionPolicy: req.body?.executionPolicy,
      triggerReason: req.body?.triggerReason,
      projectData: req.body?.projectData,
      boqItems: req.body?.boqItems,
      language: req.body?.language || 'en-IN',
      useLiveMarketData: req.body?.useLiveMarketData !== false,
      attachment: req.body?.attachment,
    });
    res.json(result);
  } catch (err: any) {
    console.error('[Server] Super agent orchestration error:', err);
    res.status(500).json({ error: err?.message || 'Super agent execution failed' });
  }
});

// Multi-lingual Voice TTS endpoint powered by Gemini (gemini-3.1-flash-tts-preview)
app.post('/api/voice/tts', async (req, res) => {
  try {
    const { text, specialist, voiceName, language } = req.body;
    const specialistVoiceMap: Record<string, string> = {
      general: 'Zephyr',
      design: 'Puck',
      code: 'Charon',
      documentation: 'Fenrir',
      quantity: 'Kore',
      sustainability: 'Zephyr',
      structural: 'Fenrir',
      interior: 'Kore',
    };
    const chosenVoice = voiceName || specialistVoiceMap[specialist || 'general'] || 'Zephyr';
    const audioResult = await generateSpeechAudio(text || '', chosenVoice, language);

    if (audioResult) {
      res.json(audioResult);
    } else {
      res.json({
        audioBase64: null,
        notice: 'Browser speech synthesis fallback active',
      });
    }
  } catch (_err) {
    res.json({
      audioBase64: null,
      notice: 'Browser speech synthesis fallback active',
    });
  }
});

// Intelligent Voice Command Parser via Gemini (gemini-4-hydrogen)
app.post('/api/voice/process-command', async (req, res) => {
  try {
    const result = await processVoiceCommandWithGemini(req.body);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to process voice command', details: err?.message });
  }
});

// Multimodal Voice Audio Processor via Gemini (gemini-4-hydrogen)
app.post('/api/voice/gemini-audio', async (req, res) => {
  try {
    const result = await processAudioWithGemini(req.body);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to process voice audio', details: err?.message });
  }
});

// Natural Conversational Voice Chat endpoint (Gemini 4 Hydrogen + Gemini 3.8 Flash Lite TTS)
app.post('/api/voice/natural-chat', async (req, res) => {
  try {
    const result = await processNaturalVoiceChat(req.body || {});
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to process natural voice chat', details: err?.message });
  }
});

// Real-time Voice Session State Manager endpoints (start / summary / state / end)
app.post('/api/voice/session/start', (req, res) => {
  try {
    const started = voiceSessionManager.startSession(req.body || {});
    res.json({
      sessionId: started.session.sessionId,
      greeting: started.greeting,
      summary: started.summary,
      transcript: started.session.transcript,
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to start voice session', details: err?.message });
  }
});

app.get('/api/voice/session/summary', (req, res) => {
  const sessionId = typeof req.query.sessionId === 'string' ? req.query.sessionId : '';
  const projectId = typeof req.query.projectId === 'string' ? req.query.projectId : undefined;
  if (sessionId) {
    const session = voiceSessionManager.getSession(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Voice session not found' });
    }
    return res.json({
      summary: voiceSessionManager.getSummaryContext(sessionId),
      transcript: session.transcript,
    });
  }
  return res.json({ sessions: voiceSessionManager.listSessions(projectId) });
});

app.post('/api/voice/session/state', (req, res) => {
  const { sessionId, language, agentId, voiceName, status, interrupted } = req.body || {};
  if (!sessionId || typeof sessionId !== 'string') {
    return res.status(400).json({ error: 'sessionId is required' });
  }
  let session = voiceSessionManager.getSession(sessionId);
  if (!session) {
    return res.status(404).json({ error: 'Voice session not found' });
  }
  if (typeof language === 'string' && language.trim()) {
    session = voiceSessionManager.setLanguage(sessionId, language) || session;
  }
  if (typeof agentId === 'string' && agentId.trim()) {
    session = voiceSessionManager.setAgent(sessionId, agentId, voiceName) || session;
  }
  if (interrupted === true) {
    session = voiceSessionManager.recordInterruption(sessionId) || session;
  }
  if (typeof status === 'string' && status.trim()) {
    const allowed: VoiceSessionStatus[] = ['CONNECTED', 'LISTENING', 'THINKING', 'SPEAKING', 'PAUSED', 'ENDED'];
    const normalizedStatus = status.trim().toUpperCase() as VoiceSessionStatus;
    if (allowed.includes(normalizedStatus)) {
      session = voiceSessionManager.setStatus(sessionId, normalizedStatus) || session;
    }
  }
  return res.json({
    summary: voiceSessionManager.getSummaryContext(sessionId),
    transcript: session.transcript,
  });
});

app.post('/api/voice/session/end', (req, res) => {
  const { sessionId } = req.body || {};
  if (!sessionId || typeof sessionId !== 'string') {
    return res.status(400).json({ error: 'sessionId is required' });
  }
  const summary = voiceSessionManager.endSession(sessionId);
  if (!summary) {
    return res.status(404).json({ error: 'Voice session not found' });
  }
  return res.json({ summary });
});

// AI Project Brief Auto-Draft endpoint (gemini-4-hydrogen)
app.post('/api/projects/ai-brief', async (req, res) => {
  try {
    const result = await generateProjectBriefWithAi(req.body || {});
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to draft project brief' });
  }
});

// Realstate Media: AI Post Caption & Hashtag Generator
app.post('/api/media/generate-post', async (req, res) => {
  try {
    const result = await generateMediaPostDraft(req.body || {});
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to draft social media post' });
  }
});

// Realstate Media: AI Ad Campaign Creative & Targeting Kit Generator
app.post('/api/media/generate-ad-kit', async (req, res) => {
  try {
    const result = await generateMediaAdKit(req.body || {});
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to generate ad campaign kit' });
  }
});

// Autonomous Multi-lingual Translation Endpoint
app.post('/api/translate', async (req, res) => {
  try {
    const { text, targetLanguage, sourceLanguage } = req.body;
    const result = await translateArchitecturalText(
      text || '',
      targetLanguage || 'kn-IN',
      sourceLanguage || 'auto'
    );
    res.json(result);
  } catch (err: any) {
    res.status(500).json({
      error: 'Failed to translate',
      translatedText: req.body?.text || '',
      targetLanguage: req.body?.targetLanguage || 'kn-IN',
    });
  }
});

// Autonomous Material Price Radar & Live Alerts Endpoint
app.post('/api/materials/radar-alerts', async (req, res) => {
  try {
    const { projectData } = req.body;
    const alerts = await generateMaterialPriceAlerts(projectData);
    res.json({ alerts, timestamp: new Date().toISOString() });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to generate price alerts' });
  }
});

// Project intelligence
app.post('/api/intelligence', async (req, res) => {
  try {
    const { projectName, projectType, description, focus, filesText } = req.body;
    const result = await generateProjectIntelligence(
      projectName || 'Architectural Project',
      projectType || 'Architecture',
      description || '',
      focus || 'Comprehensive Architectural & Technical Audit',
      filesText || ''
    );
    res.json(result);
  } catch (_err) {
    res.json({
      title: `Architectural Intelligence Report: ${req.body.projectName || 'Project'}`,
      analysis: `## 1. Executive Summary & Project Brief\nPreliminary architectural advisory for ${req.body.projectName || 'Active Proposal'}. Primary typology: ${req.body.projectType || 'Architecture'}.\n\n## 2. Spatial Programming & Design Rationale\n- Optimize internal circulation and maximize passive solar daylighting along the North-South axis.\n- Establish acoustic separation between active living/office zones and quiet concentration spaces.\n\n## 3. Structural, Materials & BOQ Overview\n- M25/M30 grade RCC structural grid with Fe550D TMT reinforcement.\n- Autoclaved Aerated Concrete (AAC) blocks for optimal thermal insulation and reduced dead load.\n- Recommended baseline contingency reserve: 7.5% - 10%.\n\n## 4. Statutory Code & Life-Safety Considerations\n- Verify municipal FAR/FSI utilization and required perimeter setbacks for fire tender access.\n- Ensure clear egress travel distance conforms to National Building Code (NBC) Part 4.\n\n## 5. Next Steps\n- Proceed with structural grid coordination and detailed MEP shaft alignment.`,
      timestamp: new Date().toISOString(),
    });
  }
});

// BOQ generator
app.post('/api/boq/generate', async (req, res) => {
  try {
    const { description, projectType, builtUpAreaSqFt, qualityTier, image, mimeType, model } = req.body;
    const result = await generateAI_BOQ(
      description || '',
      projectType || 'Architecture',
      builtUpAreaSqFt ? Number(builtUpAreaSqFt) : undefined,
      qualityTier || 'Standard',
      image,
      mimeType,
      model || 'gemini-4-hydrogen'
    );
    res.json(result);
  } catch (_err) {
    const area = req.body.builtUpAreaSqFt ? Number(req.body.builtUpAreaSqFt) : 3000;
    const fallback = await generateAI_BOQ(
      req.body.description || 'Architectural project',
      req.body.projectType || 'Architecture',
      area,
      req.body.qualityTier || 'Standard',
      req.body.image,
      req.body.mimeType,
      req.body.model || 'gemini-4-hydrogen'
    );
    res.json(fallback);
  }
});

// Render prompt
app.post('/api/architecture/render-prompt', async (req, res) => {
  try {
    const { description, style } = req.body;
    const prompt = await generateRenderPrompt(description || '', style || 'photorealistic');
    res.json({ prompt });
  } catch (_err) {
    res.json({
      prompt: `Ultra-photorealistic architectural render of ${req.body.description || 'contemporary architectural pavilion'}, style: ${req.body.style || 'photorealistic'}, warm golden-hour lighting, 24mm tilt-shift lens perspective, tactile textures, refined materials`,
    });
  }
});

// Vision / image analysis & Site Visit Visual Audit Agent endpoint via Gemini (gemini-4-hydrogen)
app.post('/api/architecture/analyze-image', async (req, res) => {
  try {
    const {
      image,
      imageBase64,
      mimeType,
      filename,
      focus,
      projectName,
      projectType,
      projectContext,
      zoneFloor,
      gpsCoordinates,
      inspectorName,
      engineerNotes,
      projectMilestones,
    } = req.body;
    const photoData = image || imageBase64;

    const auditResult = await analyzeConstructionSiteVisualAudit({
      image: photoData,
      mimeType,
      filename: filename || 'site_visit_capture.jpg',
      focus: focus || 'structural progress, RCC framing, rebar binding, masonry alignment, safety compliance',
      projectName: projectName || 'Gouse AI Construction Site',
      projectType: projectType || 'Residential / Commercial',
      projectContext: projectContext || 'Bangalore, Karnataka',
      zoneFloor,
      gpsCoordinates,
      inspectorName,
      engineerNotes,
      projectMilestones: Array.isArray(projectMilestones) ? projectMilestones : undefined,
    });

    res.json({
      ...auditResult,
      analysis: auditResult.rawAnalysis || auditResult.summary,
      filename: auditResult.filename,
    });
  } catch (err: any) {
    const msg = err?.message || 'Site visual audit failed';
    const status = msg.includes('GEMINI_API_KEY is not configured') ? 503 : 500;
    res.status(status).json({
      error: msg,
    });
  }
});

// Multimodal Site Audit Agent Co-Pilot endpoint (Q&A, pins, snags, RFIs, Contractor Directives)
app.post('/api/architecture/site-audit-agent', async (req, res) => {
  try {
    const {
      image,
      mimeType,
      userPrompt,
      agentAction,
      projectName,
      projectType,
      location,
      zoneFloor,
      auditResult,
      openSnags,
      history,
    } = req.body || {};

    if (!userPrompt || typeof userPrompt !== 'string' || !userPrompt.trim()) {
      res.status(400).json({ error: 'userPrompt is required for Site Audit Agent interaction.' });
      return;
    }

    const result = await runSiteAuditAgentAssistant({
      image,
      mimeType,
      userPrompt: userPrompt.trim(),
      agentAction,
      projectName,
      projectType,
      location,
      zoneFloor,
      auditResult,
      openSnags,
      history,
    });

    res.json(result);
  } catch (err: any) {
    const msg = err?.message || 'Site Audit Agent assistant request failed';
    const status = msg.includes('GEMINI_API_KEY is not configured') ? 503 : 500;
    res.status(status).json({ error: msg });
  }
});

// Google Search Grounded Professionals Search
app.post('/api/search/professionals', async (req, res) => {
  try {
    const { query, professionalType, location } = req.body;
    const data = await searchProfessionalsWithGoogle({
      query: query || '',
      professionalType: professionalType || 'all',
      location: location || 'Bangalore, India',
    });
    res.json(data);
  } catch (_err) {
    console.log('[Server] Serving verified regional directory for professionals.');
    const data = await searchProfessionalsWithGoogle({
      query: '',
      professionalType: 'all',
      location: 'Bangalore, India',
    });
    res.json({ ...data, quotaNotice: 'Serving verified regional directory.' });
  }
});

app.get('/api/search/professionals', async (req, res) => {
  try {
    const query = (req.query.query as string) || '';
    const professionalType = (req.query.type as string) || 'all';
    const location = (req.query.location as string) || 'Bangalore, India';
    const data = await searchProfessionalsWithGoogle({ query, professionalType, location });
    res.json(data);
  } catch (_err) {
    console.log('[Server] Serving verified regional directory for professionals.');
    const data = await searchProfessionalsWithGoogle({ query: '', professionalType: 'all', location: 'Bangalore, India' });
    res.json({ ...data, quotaNotice: 'Serving verified regional directory.' });
  }
});

// Unified Backend Engines runtime telemetry (Clarity Engine + Dual-Cyber Quantum Engine)
app.get('/api/backend/engines-status', (_req, res) => {
  res.json(getBackendEnginesStatusSnapshot());
});

// Ultra-Efficient Clarity Search Engine endpoint
app.post('/api/search/clarity', async (req, res) => {
  try {
    const result = await runClaritySearchEngine(req.body || {});
    res.json(result);
  } catch (err: any) {
    const statusCode = Number(err?.statusCode) || 502;
    res.status(statusCode).json({
      error: err?.message || 'Clarity Search Engine request failed.',
    });
  }
});

// Super-Fast Dual-Cyber Quantum Engine (Saqlain + Gouse/Gousiya)
const ALLOWED_QUANTUM_PROBE_PRESETS = new Set<QuantumProbePreset>([
  'none',
  'sqli',
  'xss',
  'ssrf',
  'prompt_injection',
  'path_traversal',
  'pdf_exploit',
  'clean_sample',
]);

app.post('/api/cyber/quantum-sweep', async (req, res) => {
  try {
    const rawPreset = typeof req.body?.probePreset === 'string' ? req.body.probePreset.trim() : 'none';
    const probePreset: QuantumProbePreset = ALLOWED_QUANTUM_PROBE_PRESETS.has(rawPreset as QuantumProbePreset)
      ? (rawPreset as QuantumProbePreset)
      : 'none';
    const sandboxProbeHex =
      typeof req.body?.sandboxProbeHex === 'string' &&
      /^[0-9a-fA-F]{2,8192}$/.test(req.body.sandboxProbeHex.trim())
        ? req.body.sandboxProbeHex.trim()
        : undefined;
    const runStressBenchmark = req.body?.runStressBenchmark === true;
    const report = await runDualCyberQuantumSweep({
      probePreset,
      sandboxProbeHex,
      runStressBenchmark,
    });
    res.json(report);
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Dual-Cyber Quantum Sweep failed.' });
  }
});

app.post('/api/cyber/quantum-clarity', async (req, res) => {
  try {
    const query = typeof req.body?.query === 'string' ? req.body.query.trim().slice(0, 600) : '';
    const rawPreset = typeof req.body?.probePreset === 'string' ? req.body.probePreset.trim() : 'none';
    const probePreset: QuantumProbePreset = ALLOWED_QUANTUM_PROBE_PRESETS.has(rawPreset as QuantumProbePreset)
      ? (rawPreset as QuantumProbePreset)
      : 'none';
    const clarity = await runQuantumCyberClarity({ query, probePreset });
    res.json(clarity);
  } catch (err: any) {
    const statusCode = Number(err?.statusCode) || 502;
    res.status(statusCode).json({ error: err?.message || 'Quantum Cyber AI Clarity failed.' });
  }
});

// Gousiya Advanced Cyber: Architectural Plan Sealing, Verification & Ledger
app.get('/api/cyber/gousiya/plan-ledger', (_req, res) => {
  res.json(gousiyaFullProtectionEngine.getPlanProtectionLedger());
});

app.post('/api/cyber/gousiya/plan-seal', async (req, res) => {
  try {
    const planName = typeof req.body?.planName === 'string' ? req.body.planName.trim() : '';
    if (!planName) {
      return res.status(400).json({ error: 'planName is required to seal the architectural plan.' });
    }
    const report = await runGousiyaPlanCyberAudit({
      planId: typeof req.body?.planId === 'string' ? req.body.planId : `plan-${Date.now()}`,
      planName,
      projectType: typeof req.body?.projectType === 'string' ? req.body.projectType : undefined,
      location: typeof req.body?.location === 'string' ? req.body.location : undefined,
      floorsCount: typeof req.body?.floorsCount === 'number' ? req.body.floorsCount : undefined,
      totalBuiltUpAreaSqFt:
        typeof req.body?.totalBuiltUpAreaSqFt === 'number' ? req.body.totalBuiltUpAreaSqFt : undefined,
      milestoneCount: typeof req.body?.milestoneCount === 'number' ? req.body.milestoneCount : undefined,
      cadFileName: typeof req.body?.cadFileName === 'string' ? req.body.cadFileName : undefined,
      contingencyPercent:
        typeof req.body?.contingencyPercent === 'number' ? req.body.contingencyPercent : undefined,
      planNotes: typeof req.body?.planNotes === 'string' ? req.body.planNotes : undefined,
    });
    res.json(report);
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Gousiya Plan Seal failed.' });
  }
});

app.post('/api/cyber/gousiya/plan-verify', async (req, res) => {
  try {
    const planName = typeof req.body?.planName === 'string' ? req.body.planName.trim() : '';
    const expectedSha3Digest =
      typeof req.body?.expectedSha3Digest === 'string' ? req.body.expectedSha3Digest.trim() : '';
    if (!planName || !expectedSha3Digest) {
      return res
        .status(400)
        .json({ error: 'planName and expectedSha3Digest are required for plan integrity verification.' });
    }
    const report = await runGousiyaPlanCyberAudit({
      planId: typeof req.body?.planId === 'string' ? req.body.planId : `plan-${Date.now()}`,
      planName,
      projectType: typeof req.body?.projectType === 'string' ? req.body.projectType : undefined,
      location: typeof req.body?.location === 'string' ? req.body.location : undefined,
      floorsCount: typeof req.body?.floorsCount === 'number' ? req.body.floorsCount : undefined,
      totalBuiltUpAreaSqFt:
        typeof req.body?.totalBuiltUpAreaSqFt === 'number' ? req.body.totalBuiltUpAreaSqFt : undefined,
      milestoneCount: typeof req.body?.milestoneCount === 'number' ? req.body.milestoneCount : undefined,
      cadFileName: typeof req.body?.cadFileName === 'string' ? req.body.cadFileName : undefined,
      contingencyPercent:
        typeof req.body?.contingencyPercent === 'number' ? req.body.contingencyPercent : undefined,
      planNotes: typeof req.body?.planNotes === 'string' ? req.body.planNotes : undefined,
      expectedSha3Digest,
    });
    res.json(report);
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Gousiya Plan Verification failed.' });
  }
});

// Live Material Prices endpoint
app.post('/api/materials/live-prices', async (req, res) => {
  try {
    const { location, category, customQuery, forceRefresh } = req.body;
    const data = await fetchLiveMaterialPricesWithGoogle({
      location: location || 'Bangalore / South India',
      category: category || 'all',
      customQuery: customQuery || '',
      forceRefresh: Boolean(forceRefresh),
    });
    res.json(data);
  } catch (_err) {
    console.log('[Server] Serving regional benchmark pricing for materials.');
    const data = await fetchLiveMaterialPricesWithGoogle({
      location: 'Bangalore / South India',
      category: 'all',
      customQuery: '',
    });
    res.json({ ...data, quotaNotice: 'Serving regional benchmark pricing.' });
  }
});

app.get('/api/materials/live-prices', async (req, res) => {
  try {
    const location = (req.query.location as string) || 'Bangalore / South India';
    const category = (req.query.category as string) || 'all';
    const customQuery = (req.query.query as string) || '';
    const data = await fetchLiveMaterialPricesWithGoogle({ location, category, customQuery });
    res.json(data);
  } catch (_err) {
    console.log('[Server] Serving regional benchmark pricing for materials.');
    const data = await fetchLiveMaterialPricesWithGoogle({
      location: 'Bangalore / South India',
      category: 'all',
      customQuery: '',
    });
    res.json({ ...data, quotaNotice: 'Serving regional benchmark pricing.' });
  }
});

// Gouse AI: Add / Generate Company endpoint
app.post('/api/companies/ai-generate', async (req, res) => {
  try {
    const { prompt, category, location } = req.body;
    const company = await generateCompanyWithAi({
      prompt: prompt || 'Modern Architecture Studio',
      category: category || 'architect',
      location: location || 'Bangalore, India',
    });
    res.json(company);
  } catch (err: any) {
    console.error('Error generating company with AI:', err);
    res.status(500).json({ error: err.message || 'Failed to generate company profile' });
  }
});

// Gouse AI: Live Enquiry & Quote generation endpoint
app.post('/api/enquiries/live-quote', async (req, res) => {
  try {
    const { enquiryId, professionalName, company, professionalType, projectTitle, message, budget, clientName } = req.body;
    const quote = await generateLiveEnquiryQuote({
      enquiryId,
      professionalName,
      company,
      professionalType,
      projectTitle: projectTitle || 'Architectural & Construction Project Scope',
      message: message || 'Request for Quotation and Scope Execution',
      budget,
      clientName,
    });
    res.json(quote);
  } catch (err: any) {
    console.error('Error generating live quote:', err);
    res.status(500).json({ error: err.message || 'Failed to generate live quote' });
  }
});

// Gouse AI: Parse Material & Standards from PDF / Technical Datasheet endpoint
app.post('/api/materials/parse-pdf-specs', async (req, res) => {
  try {
    const { pdfBase64, text, fileName, mimeType } = req.body;
    const extractedStandards = await parseMaterialStandardsFromPDFOrText({
      pdfBase64,
      text,
      fileName,
      mimeType,
    });
    res.json(extractedStandards);
  } catch (err: any) {
    console.error('Error parsing material standards from PDF/text:', err);
    res.status(500).json({ error: err.message || 'Failed to parse material standards' });
  }
});

// Unknown API paths must not fall through to the SPA HTML response.
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

// Determine production static assets path
const distPath = fs.existsSync(path.join(process.cwd(), 'dist', 'index.html'))
  ? path.join(process.cwd(), 'dist')
  : fs.existsSync(path.join(__dirname, 'index.html'))
    ? __dirname
    : path.join(__dirname, '..', 'dist');

const resolvedDist = fs.existsSync(distPath) ? distPath : process.cwd();
app.use(express.static(resolvedDist));

// Client-side routing fallback
app.get('*', (_req, res) => {
  const indexPath = path.join(resolvedDist, 'index.html');
  if (fs.existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    res.status(200).send('<!doctype html><html><head><title>Gouse AI</title></head><body>Gouse AI Workspace is preparing...</body></html>');
  }
});

// Configure ports: bind to port 3000 (standard container proxy port) AND Cloud Run's PORT if specified
const primaryPort = 3000;
const envPort = process.env.PORT ? parseInt(process.env.PORT, 10) : null;

const portsToListen = new Set<number>();
portsToListen.add(primaryPort);
if (envPort && !isNaN(envPort) && envPort > 0) {
  portsToListen.add(envPort);
}

const activeServers: any[] = [];

for (const port of portsToListen) {
  try {
    const s = app.listen(port, '0.0.0.0', () => {
      console.log(`Gouse AI Server running on http://0.0.0.0:${port}`);
    });
    s.on('error', (err: any) => {
      console.warn(`[Server] Non-fatal listener notice on port ${port}: ${err.message}`);
    });
    activeServers.push(s);
  } catch (err: any) {
    console.warn(`[Server] Failed to initialize listener on port ${port}:`, err);
  }
}

startSaqlainBackgroundSentinel(60_000);

// Graceful container shutdown on Cloud Run revision rotation
process.on('SIGTERM', () => {
  console.log('[Server] SIGTERM received, closing active connections.');
  stopSaqlainBackgroundSentinel();
  activeServers.forEach((s) => s.close?.());
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('[Server] SIGINT received, terminating gracefully.');
  stopSaqlainBackgroundSentinel();
  activeServers.forEach((s) => s.close?.());
  process.exit(0);
});
