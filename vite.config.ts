import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import express from 'express';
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
  scrubOutboundPayload,
  startSaqlainBackgroundSentinel,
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

function createSecurityDevSubApp() {
  const securityApp = express();
  securityApp.disable('x-powered-by');
  securityApp.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=(self)');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  securityApp.use(createApplicationIpRateLimitMiddleware());
  securityApp.use(express.json({ limit: '20mb' }));
  securityApp.use(saqlainDefenseEngine.createExpressMiddleware());
  securityApp.use('/api/security/defense', saqlainDefenseRouter);
  securityApp.use('/api/security/gatekeeper', saqlainGatekeeperRouter);
  securityApp.use('/api/security/task-queue', saqlainTaskQueueRouter);
  securityApp.use('/api/security/heartbeats', saqlainHeartbeatRouter);
  securityApp.use('/api/security/verification', saqlainVerificationRouter);
  securityApp.post('/api/security/saqlain/summary', createSaqlainSecuritySummaryHandler());
  securityApp.post(
    '/api/website/diagnostics',
    createApplicationSecurityMiddleware(),
    saqlainWebsiteDiagnosticsHandler,
  );
  return securityApp;
}

function getRequestBody(req: any): Promise<any> {
  if (req.body && typeof req.body === 'object') {
    return Promise.resolve(req.body);
  }
  return new Promise((resolve) => {
    let body = '';
    req.on('data', (chunk: any) => {
      body += chunk;
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
    if (typeof req.resume === 'function') {
      req.resume();
    }
  });
}

function sendJson(res: any, data: any, status = 200) {
  const { sanitized, redactions } = scrubOutboundPayload(data);
  if (redactions > 0) {
    saqlainDefenseEngine.recordDlpRedactions(redactions);
  }
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=(self)');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Saqlain-Defense', status >= 400 ? 'BLOCKED_OR_ERROR' : 'VERIFIED');
  res.end(JSON.stringify(sanitized));
}

function apiMiddlewarePlugin() {
  const securityApp = createSecurityDevSubApp();
  return {
    name: 'gouse-ai-api-middleware',
    configureServer(server: any) {
      startSaqlainBackgroundSentinel(60_000);
      server.middlewares.use(async (req: any, res: any, next: any) => {
        const url = req.url?.split('?')[0];

        if (!url?.startsWith('/api/')) {
          return next();
        }

        if (url.startsWith('/api/security/') || url === '/api/website/diagnostics') {
          return (securityApp as unknown as (r: any, s: any, n: any) => void)(req, res, next);
        }

        try {
          if (url !== '/api/health' && url !== '/api/contact') {
            const parsedUrl = new URL(req.url, 'http://localhost:3000');
            const queryObj = Object.fromEntries(parsedUrl.searchParams.entries());
            const body = req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH'
              ? await getRequestBody(req)
              : undefined;
            if (body !== undefined) {
              req.body = body;
            }
            const defenseCheck = saqlainDefenseEngine.inspectRequest({
              method: req.method,
              path: url,
              ip: req.socket?.remoteAddress,
              query: queryObj,
              body,
              headers: req.headers,
            });
            if (!defenseCheck.allowed) {
              if (defenseCheck.retryAfterSeconds) {
                res.setHeader('Retry-After', String(defenseCheck.retryAfterSeconds));
              }
              return sendJson(
                res,
                {
                  error: defenseCheck.error || 'Blocked by Saqlain Cyber Defense.',
                  code: defenseCheck.matches[0]?.code || 'SAQ_SECURITY_BLOCK',
                },
                defenseCheck.status,
              );
            }
          }
          if (url === '/api/contact') {
            return sendJson(res, {
              name: 'Ar. S. Gouse',
              role: 'Chief Architect & Director',
              phone: '+91 8073947241',
              rawPhone: '8073947241',
              whatsapp: '+918073947241',
              whatsappUrl: 'https://wa.me/918073947241',
              email: 'sgouse14@gmail.com',
              company: 'Gouse AI Architecture & UrbanNest Co-Living',
              location: 'Bangalore, Karnataka, India',
            });
          }

          if (url === '/api/health') {
            return sendJson(res, {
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
          }

          if (url === '/api/chat' && req.method === 'POST') {
            const body = await getRequestBody(req);
            const selectedEngine = (body.engine || body.aiEngine || 'gemini') as 'gemini' | 'hydrogen' | 'chatgpt' | 'hybrid';
            try {
              const result = await generateChatResponse(
                body.message || '',
                body.specialist || 'general',
                body.projectContext || '',
                body.language || 'en-IN',
                body.boqContext,
                body.projectData,
                selectedEngine
              );
              if (typeof result === 'object' && result !== null) {
                return sendJson(res, result);
              }
              return sendJson(res, { response: result });
            } catch (_err) {
              const fallback = getDomainFallbackAgentResponse(
                body.message || '',
                body.specialist || 'general',
                body.projectContext,
                body.language || 'en-IN',
                body.boqContext,
                body.projectData,
                selectedEngine
              );
              return sendJson(res, fallback);
            }
          }

          if (url === '/api/agent/super-run' && req.method === 'POST') {
            const body = await getRequestBody(req);
            const result = await runSuperAgentOrchestration({
              objective: body.objective || 'Run complete project audit and cost optimization',
              mode: body.mode || 'auto_orchestrate',
              executionPolicy: body.executionPolicy,
              triggerReason: body.triggerReason,
              projectData: body.projectData,
              boqItems: body.boqItems,
              language: body.language || 'en-IN',
              useLiveMarketData: body.useLiveMarketData !== false,
              attachment: body.attachment,
            });
            return sendJson(res, result);
          }

          if (url === '/api/voice/tts' && req.method === 'POST') {
            const body = await getRequestBody(req);
            try {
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
              const chosenVoice =
                body.voiceName || specialistVoiceMap[body.specialist || 'general'] || 'Zephyr';
              const audioResult = await generateSpeechAudio(
                body.text || '',
                chosenVoice,
                body.language
              );
              if (audioResult) {
                return sendJson(res, audioResult);
              }
              return sendJson(res, {
                audioBase64: null,
                notice: 'Browser speech synthesis fallback active',
              });
            } catch (_err) {
              return sendJson(res, {
                audioBase64: null,
                notice: 'Browser speech synthesis fallback active',
              });
            }
          }

          if (url === '/api/voice/process-command' && req.method === 'POST') {
            const body = await getRequestBody(req);
            try {
              const result = await processVoiceCommandWithGemini(body);
              return sendJson(res, result);
            } catch (err: any) {
              return sendJson(res, { error: 'Failed to process voice command', details: err?.message }, 500);
            }
          }

          if (url === '/api/voice/gemini-audio' && req.method === 'POST') {
            const body = await getRequestBody(req);
            try {
              const result = await processAudioWithGemini(body);
              return sendJson(res, result);
            } catch (err: any) {
              return sendJson(res, { error: 'Failed to process voice audio', details: err?.message }, 500);
            }
          }

          if (url === '/api/voice/natural-chat' && req.method === 'POST') {
            const body = await getRequestBody(req);
            try {
              const result = await processNaturalVoiceChat(body || {});
              return sendJson(res, result);
            } catch (err: any) {
              return sendJson(res, { error: 'Failed to process natural voice chat', details: err?.message }, 500);
            }
          }

          if (url === '/api/voice/session/start' && req.method === 'POST') {
            const body = await getRequestBody(req);
            const started = voiceSessionManager.startSession(body || {});
            return sendJson(res, {
              sessionId: started.session.sessionId,
              greeting: started.greeting,
              summary: started.summary,
              transcript: started.session.transcript,
            });
          }

          if (url.startsWith('/api/voice/session/summary') && req.method === 'GET') {
            const parsedUrl = new URL(req.url || url, 'http://localhost');
            const sessionId = parsedUrl.searchParams.get('sessionId') || '';
            const projectId = parsedUrl.searchParams.get('projectId') || undefined;
            if (sessionId) {
              const session = voiceSessionManager.getSession(sessionId);
              if (!session) {
                return sendJson(res, { error: 'Voice session not found' }, 404);
              }
              return sendJson(res, {
                summary: voiceSessionManager.getSummaryContext(sessionId),
                transcript: session.transcript,
              });
            }
            return sendJson(res, { sessions: voiceSessionManager.listSessions(projectId) });
          }

          if (url === '/api/voice/session/state' && req.method === 'POST') {
            const body = await getRequestBody(req);
            const { sessionId, language, agentId, voiceName, status, interrupted } = body || {};
            if (!sessionId || typeof sessionId !== 'string') {
              return sendJson(res, { error: 'sessionId is required' }, 400);
            }
            let session = voiceSessionManager.getSession(sessionId);
            if (!session) {
              return sendJson(res, { error: 'Voice session not found' }, 404);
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
            return sendJson(res, {
              summary: voiceSessionManager.getSummaryContext(sessionId),
              transcript: session.transcript,
            });
          }

          if (url === '/api/voice/session/end' && req.method === 'POST') {
            const body = await getRequestBody(req);
            const { sessionId } = body || {};
            if (!sessionId || typeof sessionId !== 'string') {
              return sendJson(res, { error: 'sessionId is required' }, 400);
            }
            const summary = voiceSessionManager.endSession(sessionId);
            if (!summary) {
              return sendJson(res, { error: 'Voice session not found' }, 404);
            }
            return sendJson(res, { summary });
          }

          if (url === '/api/projects/ai-brief' && req.method === 'POST') {
            const body = await getRequestBody(req);
            const result = await generateProjectBriefWithAi(body || {});
            return sendJson(res, result);
          }

          if (url === '/api/media/generate-post' && req.method === 'POST') {
            const body = await getRequestBody(req);
            const result = await generateMediaPostDraft(body || {});
            return sendJson(res, result);
          }

          if (url === '/api/media/generate-ad-kit' && req.method === 'POST') {
            const body = await getRequestBody(req);
            const result = await generateMediaAdKit(body || {});
            return sendJson(res, result);
          }

          if (url === '/api/intelligence' && req.method === 'POST') {
            const body = await getRequestBody(req);
            const result = await generateProjectIntelligence(
              body.projectName || 'Architectural Project',
              body.projectType || 'Architecture',
              body.description || '',
              body.focus || 'Comprehensive Architectural & Technical Audit',
              body.filesText || ''
            );
            return sendJson(res, result);
          }

          if (url === '/api/boq/generate' && req.method === 'POST') {
            const body = await getRequestBody(req);
            try {
              const result = await generateAI_BOQ(
                body.description || 'Standard residential building construction',
                body.projectType || 'Architecture',
                body.builtUpAreaSqFt ? Number(body.builtUpAreaSqFt) : undefined,
                body.qualityTier || 'Standard',
                body.image,
                body.mimeType,
                body.model || 'gemini-4-hydrogen'
              );
              return sendJson(res, result);
            } catch (_err) {
              const area = body.builtUpAreaSqFt ? Number(body.builtUpAreaSqFt) : 3000;
              const fallback = await generateAI_BOQ(
                body.description || 'Architectural project',
                body.projectType || 'Architecture',
                area,
                body.qualityTier || 'Standard',
                body.image,
                body.mimeType,
                body.model || 'gemini-4-hydrogen'
              );
              return sendJson(res, fallback);
            }
          }

          if (url === '/api/translate' && req.method === 'POST') {
            const body = await getRequestBody(req);
            try {
              const result = await translateArchitecturalText(
                body.text || '',
                body.targetLanguage || 'kn-IN',
                body.sourceLanguage || 'auto'
              );
              return sendJson(res, result);
            } catch (_err) {
              return sendJson(res, {
                error: 'Failed to translate',
                translatedText: body?.text || '',
                targetLanguage: body?.targetLanguage || 'kn-IN',
              }, 500);
            }
          }

          if (url === '/api/materials/radar-alerts' && req.method === 'POST') {
            const body = await getRequestBody(req);
            try {
              const alerts = await generateMaterialPriceAlerts(body.projectData);
              return sendJson(res, { alerts, timestamp: new Date().toISOString() });
            } catch (_err) {
              return sendJson(res, { error: 'Failed to generate price alerts' }, 500);
            }
          }

          if (url === '/api/enquiries/live-quote' && req.method === 'POST') {
            const body = await getRequestBody(req);
            const quote = await generateLiveEnquiryQuote({
              enquiryId: body.enquiryId,
              professionalName: body.professionalName,
              company: body.company,
              professionalType: body.professionalType,
              projectTitle: body.projectTitle || 'Architectural & Construction Project Scope',
              message: body.message || 'Request for Quotation and Scope Execution',
              budget: body.budget,
              clientName: body.clientName,
            });
            return sendJson(res, quote);
          }

          if (url === '/api/materials/parse-pdf-specs' && req.method === 'POST') {
            const body = await getRequestBody(req);
            const extractedStandards = await parseMaterialStandardsFromPDFOrText({
              pdfBase64: body.pdfBase64,
              text: body.text,
              fileName: body.fileName,
              mimeType: body.mimeType,
            });
            return sendJson(res, extractedStandards);
          }

          if (url === '/api/architecture/render-prompt' && req.method === 'POST') {
            const body = await getRequestBody(req);
            const prompt = await generateRenderPrompt(
              body.description || 'Modern architectural pavilion',
              body.style || 'photorealistic'
            );
            return sendJson(res, { prompt });
          }

          if (url === '/api/architecture/analyze-image' && req.method === 'POST') {
            const body = await getRequestBody(req);
            const photoData = body.image || body.imageBase64;
            const auditResult = await analyzeConstructionSiteVisualAudit({
              image: photoData,
              mimeType: body.mimeType,
              filename: body.filename || 'site_visit_capture.jpg',
              focus: body.focus || 'structural progress, RCC framing, rebar binding, masonry alignment, safety compliance',
              projectName: body.projectName || 'Gouse AI Active Site',
              projectType: body.projectType || 'Residential / Commercial',
              projectContext: body.projectContext || 'Bangalore, Karnataka',
              zoneFloor: body.zoneFloor,
              gpsCoordinates: body.gpsCoordinates,
              inspectorName: body.inspectorName,
              engineerNotes: body.engineerNotes,
              projectMilestones: Array.isArray(body.projectMilestones) ? body.projectMilestones : undefined,
            });
            return sendJson(res, {
              ...auditResult,
              analysis: auditResult.rawAnalysis || auditResult.summary,
              filename: auditResult.filename,
            });
          }

          if (url === '/api/architecture/site-audit-agent' && req.method === 'POST') {
            const body = await getRequestBody(req);
            if (!body?.userPrompt || typeof body.userPrompt !== 'string' || !body.userPrompt.trim()) {
              return sendJson(res, { error: 'userPrompt is required for Site Audit Agent interaction.' }, 400);
            }
            const result = await runSiteAuditAgentAssistant({
              image: body.image,
              mimeType: body.mimeType,
              userPrompt: body.userPrompt.trim(),
              agentAction: body.agentAction,
              projectName: body.projectName,
              projectType: body.projectType,
              location: body.location,
              zoneFloor: body.zoneFloor,
              auditResult: body.auditResult,
              openSnags: body.openSnags,
              history: body.history,
            });
            return sendJson(res, result);
          }

          if (url === '/api/search/professionals') {
            let params: any = {};
            if (req.method === 'POST') {
              params = await getRequestBody(req);
            } else {
              const parsedUrl = new URL(req.url, 'http://localhost:3000');
              params = {
                query: parsedUrl.searchParams.get('query') || '',
                professionalType: parsedUrl.searchParams.get('type') || 'all',
                location: parsedUrl.searchParams.get('location') || 'Bangalore, India',
              };
            }
            const data = await searchProfessionalsWithGoogle(params);
            return sendJson(res, data);
          }

          if (url === '/api/backend/engines-status' && req.method === 'GET') {
            return sendJson(res, getBackendEnginesStatusSnapshot());
          }

          if (url === '/api/search/clarity' && req.method === 'POST') {
            const body = await getRequestBody(req);
            try {
              const result = await runClaritySearchEngine(body || {});
              return sendJson(res, result);
            } catch (err: any) {
              const statusCode = Number(err?.statusCode) || 502;
              return sendJson(
                res,
                { error: err?.message || 'Clarity Search Engine request failed.' },
                statusCode,
              );
            }
          }

          if (url === '/api/cyber/quantum-sweep' && req.method === 'POST') {
            const body = await getRequestBody(req);
            const allowedPresets = new Set<QuantumProbePreset>([
              'none',
              'sqli',
              'xss',
              'ssrf',
              'prompt_injection',
              'path_traversal',
              'pdf_exploit',
              'clean_sample',
            ]);
            const rawPreset = typeof body?.probePreset === 'string' ? body.probePreset.trim() : 'none';
            const probePreset: QuantumProbePreset = allowedPresets.has(rawPreset as QuantumProbePreset)
              ? (rawPreset as QuantumProbePreset)
              : 'none';
            const sandboxProbeHex =
              typeof body?.sandboxProbeHex === 'string' &&
              /^[0-9a-fA-F]{2,8192}$/.test(body.sandboxProbeHex.trim())
                ? body.sandboxProbeHex.trim()
                : undefined;
            const runStressBenchmark = body?.runStressBenchmark === true;
            try {
              const report = await runDualCyberQuantumSweep({
                probePreset,
                sandboxProbeHex,
                runStressBenchmark,
              });
              return sendJson(res, report);
            } catch (err: any) {
              return sendJson(res, { error: err?.message || 'Dual-Cyber Quantum Sweep failed.' }, 400);
            }
          }

          if (url === '/api/cyber/quantum-clarity' && req.method === 'POST') {
            const body = await getRequestBody(req);
            const allowedPresets = new Set<QuantumProbePreset>([
              'none',
              'sqli',
              'xss',
              'ssrf',
              'prompt_injection',
              'path_traversal',
              'pdf_exploit',
              'clean_sample',
            ]);
            const rawPreset = typeof body?.probePreset === 'string' ? body.probePreset.trim() : 'none';
            const probePreset: QuantumProbePreset = allowedPresets.has(rawPreset as QuantumProbePreset)
              ? (rawPreset as QuantumProbePreset)
              : 'none';
            const query = typeof body?.query === 'string' ? body.query.trim().slice(0, 600) : '';
            try {
              const clarity = await runQuantumCyberClarity({ query, probePreset });
              return sendJson(res, clarity);
            } catch (err: any) {
              const statusCode = Number(err?.statusCode) || 502;
              return sendJson(
                res,
                { error: err?.message || 'Quantum Cyber AI Clarity failed.' },
                statusCode,
              );
            }
          }

          if (url === '/api/cyber/gousiya/plan-ledger' && req.method === 'GET') {
            return sendJson(res, gousiyaFullProtectionEngine.getPlanProtectionLedger());
          }

          if (url === '/api/cyber/gousiya/plan-seal' && req.method === 'POST') {
            const body = await getRequestBody(req);
            const planName = typeof body?.planName === 'string' ? body.planName.trim() : '';
            if (!planName) {
              return sendJson(res, { error: 'planName is required to seal the architectural plan.' }, 400);
            }
            try {
              const report = await runGousiyaPlanCyberAudit({
                planId: typeof body?.planId === 'string' ? body.planId : `plan-${Date.now()}`,
                planName,
                projectType: typeof body?.projectType === 'string' ? body.projectType : undefined,
                location: typeof body?.location === 'string' ? body.location : undefined,
                floorsCount: typeof body?.floorsCount === 'number' ? body.floorsCount : undefined,
                totalBuiltUpAreaSqFt:
                  typeof body?.totalBuiltUpAreaSqFt === 'number' ? body.totalBuiltUpAreaSqFt : undefined,
                milestoneCount: typeof body?.milestoneCount === 'number' ? body.milestoneCount : undefined,
                cadFileName: typeof body?.cadFileName === 'string' ? body.cadFileName : undefined,
                contingencyPercent:
                  typeof body?.contingencyPercent === 'number' ? body.contingencyPercent : undefined,
                planNotes: typeof body?.planNotes === 'string' ? body.planNotes : undefined,
              });
              return sendJson(res, report);
            } catch (err: any) {
              return sendJson(res, { error: err?.message || 'Gousiya Plan Seal failed.' }, 400);
            }
          }

          if (url === '/api/cyber/gousiya/plan-verify' && req.method === 'POST') {
            const body = await getRequestBody(req);
            const planName = typeof body?.planName === 'string' ? body.planName.trim() : '';
            const expectedSha3Digest =
              typeof body?.expectedSha3Digest === 'string' ? body.expectedSha3Digest.trim() : '';
            if (!planName || !expectedSha3Digest) {
              return sendJson(
                res,
                { error: 'planName and expectedSha3Digest are required for plan integrity verification.' },
                400,
              );
            }
            try {
              const report = await runGousiyaPlanCyberAudit({
                planId: typeof body?.planId === 'string' ? body.planId : `plan-${Date.now()}`,
                planName,
                projectType: typeof body?.projectType === 'string' ? body.projectType : undefined,
                location: typeof body?.location === 'string' ? body.location : undefined,
                floorsCount: typeof body?.floorsCount === 'number' ? body.floorsCount : undefined,
                totalBuiltUpAreaSqFt:
                  typeof body?.totalBuiltUpAreaSqFt === 'number' ? body.totalBuiltUpAreaSqFt : undefined,
                milestoneCount: typeof body?.milestoneCount === 'number' ? body.milestoneCount : undefined,
                cadFileName: typeof body?.cadFileName === 'string' ? body.cadFileName : undefined,
                contingencyPercent:
                  typeof body?.contingencyPercent === 'number' ? body.contingencyPercent : undefined,
                planNotes: typeof body?.planNotes === 'string' ? body.planNotes : undefined,
                expectedSha3Digest,
              });
              return sendJson(res, report);
            } catch (err: any) {
              return sendJson(res, { error: err?.message || 'Gousiya Plan Verification failed.' }, 400);
            }
          }

          if (url === '/api/materials/live-prices') {
            let params: any = {};
            if (req.method === 'POST') {
              params = await getRequestBody(req);
            } else {
              const parsedUrl = new URL(req.url, 'http://localhost:3000');
              params = {
                location: parsedUrl.searchParams.get('location') || 'Bangalore / South India',
                category: parsedUrl.searchParams.get('category') || 'all',
                customQuery: parsedUrl.searchParams.get('query') || '',
              };
            }
            const data = await fetchLiveMaterialPricesWithGoogle(params);
            return sendJson(res, data);
          }

          if (url === '/api/companies/ai-generate' && req.method === 'POST') {
            const body = await getRequestBody(req);
            const company = await generateCompanyWithAi({
              prompt: body.prompt || 'Modern Architecture Studio',
              category: body.category || 'architect',
              location: body.location || 'Bangalore, India',
            });
            return sendJson(res, company);
          }

          // Fallback for unhandled /api/ routes
          return sendJson(res, { error: 'Endpoint not found', url }, 404);
        } catch (err: any) {
          console.error('API middleware error:', err);
          return sendJson(res, { error: err.message || 'Internal Server Error' }, 500);
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [
    tailwindcss(),
    react(),
    apiMiddlewarePlugin(),
  ],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
});
