const test = require('node:test');
const assert = require('node:assert/strict');
const loadModule = require('./loadModule.cjs');

test('partner alert defaults render as compact HTML fields', () => {
  const { TELEGRAM_TEMPLATE_DEFS: templates } = loadModule(require.resolve('../src/lib/telegramTemplateDefs.ts'));
  const { compactTelegramTemplate } = loadModule(require.resolve('../src/lib/compactTelegramTemplate.ts'));
  const payment = templates.find(t => t.key === 'payment_received');
  assert.match(compactTelegramTemplate(payment.defaultBody), /<b>Amount<\/b> · {{amount}}/);
  for (const template of templates) {
    assert.ok(!compactTelegramTemplate(template.defaultBody).includes('<pre>'), template.key);
    for (const [, token] of template.defaultBody.matchAll(/{{(\w+)}}/g)) {
      assert.ok(template.variables.includes(token), `${template.key}: ${token}`);
    }
  }
});

test('legacy template overrides keep their content in compact fields', () => {
  const { compactTelegramTemplate } = loadModule(require.resolve('../src/lib/compactTelegramTemplate.ts'));
  assert.equal(compactTelegramTemplate('<pre>\nAmount    {{amount}}\nRef       {{reference}}\n</pre>'),
    '<b>Amount</b> · {{amount}}\n<b>Ref</b> · {{reference}}');
  assert.equal(compactTelegramTemplate('<pre>\n{{code}}\n</pre>'), '<code>{{code}}</code>');
});

test('referral wallet credit uses the central action and paise units', async () => {
  let request;
  const wallet = loadModule(require.resolve('../src/lib/walletClient.ts'), {
    '@/lib/anyPayCheckoutUrl': loadModule(require.resolve('../src/lib/anyPayCheckoutUrl.ts')),
    '@/lib/env': {
      env: {
        centralApiWalletCreditUrl: () => 'https://admin.example/api/external/wallet',
        centralApiKey: () => 'secret',
      },
    },
    '@/lib/centralApi': {
      postWithRetry: async (_url, _key, body) => {
        request = body;
        return true;
      },
    },
  });

  const ok = await wallet.creditReferralCommission({
    referrer: { type: 'PARTNER', id: 'partner-1' },
    referredPartnerId: 'partner-2',
    razorpayPaymentId: 'pay_123',
    amount: 1200,
    planName: 'Pro',
  });

  assert.equal(ok, true);
  assert.equal(request.action, 'credit');
  assert.equal(request.ownerType, 'PARTNER');
  assert.equal(request.amount, 12000);
  assert.equal(request.idempotencyKey, 'my-biz-flow:referral-commission:pay_123');
});
