import test from 'node:test';
import assert from 'node:assert/strict';
import { adjustMaskBackspace, applyMask } from '../utils/mask.ts';

test('mask formats raw digits with literals', () => {
  const card = applyMask('4242424242424242', '#### #### #### ####');
  assert.equal(card.value, '4242 4242 4242 4242');
  assert.equal(card.chars, '4242424242424242');

  const phone = applyMask('13800138000', '(###) ###-####');
  assert.equal(phone.value, '(138) 001-3800');
});

test('mask is idempotent on already formatted values', () => {
  assert.equal(applyMask('4242 4242', '#### #### #### ####').value, '4242 4242 ');
  assert.equal(applyMask('4242 4242 4242 4242', '#### #### #### ####').value, '4242 4242 4242 4242');
  assert.equal(applyMask('(138) 001-3800', '(###) ###-####').value, '(138) 001-3800');
  assert.equal(applyMask('', '##/##').value, '');
});

test('mask eagerly appends the following literal', () => {
  assert.equal(applyMask('1', '##/##').value, '1');
  assert.equal(applyMask('12', '##/##').value, '12/');
  assert.equal(applyMask('123', '##/##').value, '12/3');
});

test('mask drops characters that do not match the token', () => {
  assert.equal(applyMask('12ab3', '##/##').value, '12/3');
  assert.equal(applyMask('12/34', '##/##').value, '12/34');
});

test('mask maps caret by accepted characters and skips literals', () => {
  const result = applyMask('192', '##/##', 2);
  assert.equal(result.value, '19/2');
  assert.equal(result.caret, 3);
  assert.equal(applyMask('12', '##/##', 0).caret, 0);
});

test('mask supports escaped literals and optional tokens', () => {
  assert.equal(applyMask('1000', '##\\-##').value, '10-00');
  assert.equal(applyMask('ab', 'A?#N').value, 'ab');
  assert.equal(applyMask('a', 'A?#b').value, 'a');
});

test('array masks pick the shortest pattern that fits', () => {
  assert.equal(applyMask('123', ['###', '###-####']).value, '123');
  assert.equal(applyMask('1234', ['###', '###-####']).value, '123-4');
});

test('backspace on a literal removes the previous accepted character', () => {
  const prev = applyMask('123', '(###) ###-####');
  assert.equal(prev.value, '(123) ');
  const adjusted = adjustMaskBackspace(prev.value, '(123)', '(###) ###-####', prev.literalFlags);
  assert.deepEqual(adjusted, { input: '(12)', caret: 5 });
  assert.equal(applyMask(adjusted!.input, '(###) ###-####', adjusted!.caret).value, '(12');
});

test('backspace on a normal character and wide deletions are untouched', () => {
  const prev = applyMask('12', '##/##');
  assert.equal(prev.value, '12/');
  assert.equal(adjustMaskBackspace(prev.value, '1/', '##/##', prev.literalFlags), null);
  assert.equal(adjustMaskBackspace('12/34', '', '##/##', prev.literalFlags), null);
});