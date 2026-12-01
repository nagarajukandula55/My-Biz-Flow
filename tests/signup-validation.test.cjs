const test = require('node:test');
const assert = require('node:assert/strict');
const load = require('./loadModule.cjs');

test('invalid signup submissions return form guidance without provisioning an account', async () => {
  let provisioned = 0;
  const type = { id: 'service-centre', status: 'Active', planIds: ['basic'], customSignupFields: [
    { key: 'region', label: 'Region', required: true, type: 'select', options: ['South'] },
  ] };
  const action = load('src/app/signup/actions.ts', {
    'next/headers': { cookies: () => ({ set() {} }) },
    'next/navigation': { redirect: path => { throw Error(`REDIRECT ${path}`); } },
    '@/lib/signupProvisioning': { provisionSignup: async () => { provisioned++; return { id: 'SC0001' }; } },
    '@/lib/plansData': { getPlan: async () => null },
    '@/lib/partnerData': {},
    '@/lib/designer/partnerTypesData': { getPartnerType: async () => type },
    '@/lib/referrals': {}, '@/lib/email': {}, '@/lib/partnerSession': {},
    '@/lib/platformSettings': {}, '@/lib/telegramTemplates': {},
    '@/lib/dealerPortal': {}, '@/lib/wholesaleReferrals': {}, '@/lib/wholesaleData': {},
  }, { URLSearchParams });
  const form = new FormData();
  form.set('partnerTypeId', 'service-centre');
  await assert.rejects(action.registerBusiness(form), /REDIRECT \/signup\/service-centre\?error=missing_required/);

  for (const key of ['businessName', 'city', 'state', 'pincode', 'businessEmail', 'businessContact', 'loginContact']) form.set(key, 'Valid');
  form.set('selectedPlanId', 'unknown');
  await assert.rejects(action.registerBusiness(form), /REDIRECT \/signup\/service-centre\?error=invalid_plan/);
  form.delete('selectedPlanId');
  await assert.rejects(action.registerBusiness(form), /REDIRECT \/signup\/service-centre\?error=missing_required/);
  form.set('custom_region', 'Unknown');
  await assert.rejects(action.registerBusiness(form), /REDIRECT \/signup\/service-centre\?error=invalid_choice/);
  assert.equal(provisioned, 0);
});
