import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VoiceSessionManager,
  SUPPORTED_VOICE_LANGUAGES,
  buildGouseVoiceSystemPrompt,
  extractEnquiryDetailsFromUtterance,
  normalizeVoiceLanguage,
} from './voiceSessionManager.ts';
import { processNaturalVoiceChat } from './apiService.ts';

test('VoiceSessionManager manages real-time call lifecycle, agent identity, language switch, and summary', () => {
  let clock = 1_700_000_000_000;
  const manager = new VoiceSessionManager({ now: () => clock });

  const started = manager.startSession({
    sessionId: 'call-101',
    projectId: 'proj-villa-01',
    agentId: 'ghousia',
    language: 'hi-IN',
    includeGreeting: true,
  });

  assert.equal(started.session.sessionId, 'call-101');
  assert.equal(started.session.agentId, 'ghousia');
  assert.equal(started.session.voiceName, 'Kore');
  assert.equal(started.session.language, 'Hindi');
  assert.equal(started.session.status, 'CONNECTED');
  assert.match(started.greeting, /Ghousia/);
  assert.equal(started.summary.turn_count, 1);

  clock += 5_000;
  manager.setStatus('call-101', 'LISTENING');
  manager.addTurn(
    'call-101',
    'user',
    'We are building a 3200 sq.ft villa in Mysuru and need 500 bags cement in 2 months with a budget of ₹12 lakhs.',
    { detectedLanguage: 'kn-IN' }
  );

  const midSummary = manager.getSummaryContext('call-101');
  assert.ok(midSummary);
  assert.equal(midSummary.language, 'Kannada');
  assert.deepEqual(midSummary.languageHistory, ['Hindi', 'Kannada']);
  assert.equal(midSummary.enquiry.projectType, 'villa');
  assert.equal(midSummary.enquiry.area, '3200 sq.ft');
  assert.equal(midSummary.enquiry.location, 'Mysuru');
  assert.equal(midSummary.enquiry.quantity, '500 bags');
  assert.equal(midSummary.enquiry.material, 'cement');
  assert.equal(midSummary.enquiry.timeline, '2 months');
  assert.equal(midSummary.enquiry.budget, '₹12 lakhs');

  clock += 4_000;
  manager.recordInterruption('call-101');
  assert.equal(manager.getSummaryContext('call-101')?.interruptionCount, 1);
  assert.equal(manager.getSummaryContext('call-101')?.status, 'LISTENING');

  clock += 6_000;
  const ended = manager.endSession('call-101');
  assert.ok(ended);
  assert.equal(ended.status, 'ENDED');
  assert.equal(ended.durationSeconds, 15);
  assert.ok(ended.ended_at);
});

test('buildGouseVoiceSystemPrompt and language normalization enforce Alvi Group rules', () => {
  const promptGouse = buildGouseVoiceSystemPrompt('gouse');
  const promptGhousia = buildGouseVoiceSystemPrompt('ghousia');

  assert.match(promptGouse, /Alvi Group \(male voice\)/);
  assert.match(promptGouse, /Do not invent prices, availability, quotations/);
  assert.match(promptGhousia, /Ghousia \(female voice\)/);

  assert.deepEqual(SUPPORTED_VOICE_LANGUAGES, ['English', 'Hindi', 'Kannada']);
  assert.equal(normalizeVoiceLanguage('kn-IN'), 'Kannada');
  assert.equal(normalizeVoiceLanguage('hi-IN'), 'Hindi');
  assert.equal(normalizeVoiceLanguage('English'), 'English');
  assert.equal(normalizeVoiceLanguage('auto'), 'auto');

  const enquiry = extractEnquiryDetailsFromUtterance('Looking for Fe550D steel 12 tons for commercial office');
  assert.equal(enquiry.material, 'steel');
  assert.equal(enquiry.quantity, '12 tons');
  assert.equal(enquiry.projectType, 'commercial');
});

test('VoiceSessionManager prunes expired idle sessions safely', () => {
  let clock = 1_700_000_000_000;
  const manager = new VoiceSessionManager({ now: () => clock, idleTtlMs: 10_000 });
  manager.startSession({ sessionId: 'old-call' });
  clock += 6_000;
  manager.startSession({ sessionId: 'fresh-call' });
  clock += 6_000;

  const removed = manager.pruneExpired();
  assert.equal(removed, 1);
  assert.equal(manager.getSession('old-call'), undefined);
  assert.ok(manager.getSession('fresh-call'));
});

test('processNaturalVoiceChat records turn and returns sessionSummary when sessionId is passed', async () => {
  const prevKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = '';
  try {
    const result = await processNaturalVoiceChat({
      sessionId: 'vsess-integration-1',
      agentId: 'ghousia',
      text: 'Can you check BOQ estimate for our 4500 sq.ft duplex in Bengaluru?',
      activeProject: {
        id: 'proj-int-1',
        name: 'Jayanagar Duplex',
        builtUpAreaSqFt: 4500,
        location: 'Bengaluru',
      },
      boqSummary: { lineItemsCount: 12, subtotal: 8500000, grandTotal: 9350000 },
      currency: 'INR',
      contingencyPercent: 10,
      language: 'en-IN',
    });

    assert.ok(result.sessionSummary);
    assert.equal(result.sessionSummary.sessionId, 'vsess-integration-1');
    assert.equal(result.sessionSummary.agentId, 'ghousia');
    assert.equal(result.sessionSummary.turnCount, 2);
    assert.equal(result.sessionSummary.enquiry.area, '4500 sq.ft');
    assert.equal(result.sessionSummary.enquiry.projectType, 'duplex');
    assert.equal(result.sessionSummary.enquiry.location, 'Bengaluru');

    const hiRes = await processNaturalVoiceChat({
      text: 'हमारा बजट कितना है?',
      activeProject: { id: 'proj-hi', name: 'Whitefield Villa', builtUpAreaSqFt: 2400 },
      language: 'auto',
    });
    assert.equal(hiRes.detectedLanguage, 'hi-IN');
    assert.match(hiRes.spokenReply, /BOQ|बजट|Whitefield Villa/);

    const knRes = await processNaturalVoiceChat({
      text: 'ನಮ್ಮ ಪ್ರಾಜೆಕ್ಟ್ BOQ ವೆಚ್ಚ ಎಷ್ಟು?',
      activeProject: { id: 'proj-kn', name: 'Mysuru Home', builtUpAreaSqFt: 2400 },
      language: 'auto',
    });
    assert.equal(knRes.detectedLanguage, 'kn-IN');
    assert.match(knRes.spokenReply, /BOQ|ವೆಚ್ಚ|Mysuru Home/);
  } finally {
    process.env.GEMINI_API_KEY = prevKey;
  }
});
