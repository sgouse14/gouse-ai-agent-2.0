import test from 'node:test';
import assert from 'node:assert/strict';
import { runSuperAgentOrchestration } from './superAgentService.ts';

test('Alvi Group Super Agent auto-orchestrates missing IS 1200 trades, verification checks, and auto-eligible actions', async () => {
  const result = await runSuperAgentOrchestration({
    objective: 'Automatically audit BOQ completeness and calibrate structural & MEP packages.',
    mode: 'auto_orchestrate',
    executionPolicy: 'autonomous',
    triggerReason: 'auto_startup',
    useLiveMarketData: false,
    projectData: {
      id: 'proj-villa-01',
      name: 'Skyline Villa',
      projectType: 'Residential Villa',
      location: 'Bangalore, Karnataka',
      builtUpAreaSqFt: 3000,
      contingencyPercent: 10,
    },
    boqItems: [],
  });

  assert.equal(result.mode, 'auto_orchestrate');
  assert.equal(result.agentReports.length, 8);
  assert.equal(result.autonomousSummary.executionPolicy, 'autonomous');
  assert.equal(result.autonomousSummary.triggerReason, 'auto_startup');
  assert.ok(result.autonomousSummary.verificationChecks.length >= 4);
  assert.ok(result.autonomousSummary.boqHealthMetrics.completenessScore < 50);
  assert.ok(result.executableActions.length >= 6);
  assert.ok(result.autonomousSummary.autoEligibleActionIds.length >= 6);
  assert.ok(result.executableActions.every((a) => a.autoApplySafe === true));
});

test('Alvi Group Super Agent detects full BOQ coverage without proposing duplicate trades', async () => {
  const completeBoq = [
    { id: '1', name: 'Foundation Excavation & PCC', category: 'Substructure', unit: 'm3', quantity: 140, rate: 980, amount: 137200 },
    { id: '2', name: 'Fe550D TMT Reinforcement Steel', category: 'Concrete Works', unit: 'MT', quantity: 12.6, rate: 64500, amount: 812700 },
    { id: '3', name: 'OPC 53 Cement Bags', category: 'Concrete Works', unit: 'bags', quantity: 1260, rate: 375, amount: 472500 },
    { id: '4', name: 'M25 Ready-Mix Concrete', category: 'Concrete Works', unit: 'm3', quantity: 114, rate: 5400, amount: 615600 },
    { id: '5', name: '200mm AAC Block Masonry', category: 'Masonry', unit: 'sq.ft', quantity: 3300, rate: 165, amount: 544500 },
    { id: '6', name: 'Concealed Electrical & CPVC Plumbing', category: 'MEP & Electrical', unit: 'sq.ft', quantity: 3000, rate: 285, amount: 855000 },
    { id: '7', name: 'Crystalline Terrace Waterproofing', category: 'Finishes', unit: 'sq.m', quantity: 125, rate: 540, amount: 67500 },
    { id: '8', name: '6 kW Rooftop Solar PV & Rainwater Harvesting', category: 'MEP & Electrical', unit: 'lump sum', quantity: 1, rate: 333000, amount: 333000 },
  ];

  const result = await runSuperAgentOrchestration({
    objective: 'Verify BOQ completeness and compliance checks.',
    mode: 'auto_orchestrate',
    executionPolicy: 'supervised',
    triggerReason: 'boq_change',
    useLiveMarketData: false,
    projectData: {
      id: 'proj-villa-02',
      name: 'Complete Residence',
      location: 'Bangalore, Karnataka',
      builtUpAreaSqFt: 3000,
      contingencyPercent: 7.5,
    },
    boqItems: completeBoq,
  });

  assert.equal(result.autonomousSummary.executionPolicy, 'supervised');
  assert.equal(result.autonomousSummary.triggerReason, 'boq_change');
  assert.equal(result.autonomousSummary.boqHealthMetrics.completenessScore, 100);
  assert.equal(result.autonomousSummary.boqHealthMetrics.missingDivisions.length, 0);
  assert.equal(result.executableActions.length, 0);
  assert.ok(result.autonomousSummary.verificationChecks.every((c) => c.passed));
});
